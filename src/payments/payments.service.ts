import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { TicketsService } from '../tickets/tickets.service.js';
import { ProcessPaymentDto } from './dto/process-payment.dto.js';
import { BookingStatus, PaymentMethod, PaymentStatus, SeatStatus, TicketStatus } from '@prisma/client';

@Injectable()
export class PaymentsService {
  constructor(
    private prisma: PrismaService,
    private ticketsService: TicketsService,
  ) {}

  async processPayment(userId: string, dto: ProcessPaymentDto) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: dto.bookingId },
      include: {
        showtimeSeats: {
          include: { seat: true },
        },
        showtime: {
          include: {
            movie: true,
            screen: { include: { cinema: true } },
          },
        },
        user: true,
        payment: true,
      },
    });

    if (!booking) {
      throw new NotFoundException(`Booking with ID "${dto.bookingId}" not found`);
    }

    if (booking.userId !== userId) {
      throw new BadRequestException('You are not authorized to pay for this booking');
    }

    if (booking.status === BookingStatus.CONFIRMED) {
      throw new BadRequestException('Booking is already confirmed and paid for.');
    }

    if (booking.status === BookingStatus.CANCELLED) {
      throw new BadRequestException('This booking was cancelled and cannot be paid for.');
    }

    const isSuccess = dto.simulateOutcome !== 'FAILURE';
    const transactionId = `TXN-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;

    if (!isSuccess) {
      // Simulate failed payment
      await this.prisma.$transaction(async (tx) => {
        // Upsert payment record as FAILED
        await tx.payment.upsert({
          where: { bookingId: booking.id },
          create: {
            bookingId: booking.id,
            provider: 'MOCK_SIMULATOR',
            transactionId,
            amount: booking.totalAmount,
            currency: 'INR',
            status: PaymentStatus.FAILED,
            paymentMethod: dto.paymentMethod || PaymentMethod.MOCK_TEST,
            rawResponse: { error: 'Simulated payment rejection / card decline' },
          },
          update: {
            status: PaymentStatus.FAILED,
            transactionId,
            rawResponse: { error: 'Simulated payment rejection / card decline' },
          },
        });

        // Release the seats
        await tx.showtimeSeat.updateMany({
          where: { bookingId: booking.id },
          data: {
            status: SeatStatus.AVAILABLE,
            heldByUserId: null,
            heldUntil: null,
            bookingId: null,
          },
        });

        // Mark booking as CANCELLED
        await tx.booking.update({
          where: { id: booking.id },
          data: { status: BookingStatus.CANCELLED },
        });
      });

      return {
        success: false,
        status: 'FAILED',
        message: 'Payment simulation failed. Your seats have been released.',
        transactionId,
      };
    }

    // Success flow: complete transaction, mark seats BOOKED, generate tickets
    return this.prisma.$transaction(async (tx) => {
      // 1. Create / Update Payment as SUCCESS
      const payment = await tx.payment.upsert({
        where: { bookingId: booking.id },
        create: {
          bookingId: booking.id,
          provider: 'MOCK_SIMULATOR',
          transactionId,
          amount: booking.totalAmount,
          currency: 'INR',
          status: PaymentStatus.SUCCESS,
          paymentMethod: dto.paymentMethod || PaymentMethod.MOCK_TEST,
          rawResponse: { status: 'captured', authCode: 'AUTH_TEST_OK' },
        },
        update: {
          status: PaymentStatus.SUCCESS,
          transactionId,
          rawResponse: { status: 'captured', authCode: 'AUTH_TEST_OK' },
        },
      });

      // 2. Mark showtime seats as permanently BOOKED
      await tx.showtimeSeat.updateMany({
        where: { bookingId: booking.id },
        data: {
          status: SeatStatus.BOOKED,
          heldUntil: null,
        },
      });

      // 3. Mark booking as CONFIRMED
      const confirmedBooking = await tx.booking.update({
        where: { id: booking.id },
        data: { status: BookingStatus.CONFIRMED },
      });

      // 4. Generate individual Tickets with signed QR Codes
      for (const stSeat of booking.showtimeSeats) {
        const ticketCode = `TCK-${stSeat.seat.seatLabel}-${booking.bookingCode}`;
        const verificationHash = this.ticketsService.generateVerificationHash(
          ticketCode,
          booking.id,
          stSeat.seat.seatLabel,
        );

        const qrPayload = {
          ticketCode,
          bookingCode: booking.bookingCode,
          movie: booking.showtime.movie.title,
          cinema: booking.showtime.screen.cinema.name,
          screen: booking.showtime.screen.name,
          showtime: booking.showtime.startTime,
          seat: stSeat.seat.seatLabel,
          verify: verificationHash,
        };

        const qrCodeData = await this.ticketsService.generateQrCodeDataUrl(qrPayload);

        await tx.ticket.create({
          data: {
            ticketCode,
            bookingId: booking.id,
            seatLabel: stSeat.seat.seatLabel,
            seatType: stSeat.seat.seatType,
            price: stSeat.price,
            qrCodeData,
            verificationHash,
            status: TicketStatus.ACTIVE,
          },
        });
      }

      return {
        success: true,
        status: 'SUCCESS',
        message: 'Payment verified and booking confirmed successfully!',
        transactionId,
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
      };
    });
  }
}
