import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { BookingStatus, SeatStatus } from '@prisma/client';

@Injectable()
export class BookingsService {
  constructor(private prisma: PrismaService) {}

  async createBooking(userId: string, dto: CreateBookingDto) {
    const showtime = await this.prisma.showtime.findUnique({
      where: { id: dto.showtimeId },
      include: {
        movie: true,
        screen: { include: { cinema: true } },
      },
    });

    if (!showtime) {
      throw new NotFoundException(`Showtime with ID "${dto.showtimeId}" not found`);
    }

    const now = new Date();

    return this.prisma.$transaction(async (tx) => {
      // 1. Verify that all requested seats are held by this user and not expired
      const heldSeats = await tx.showtimeSeat.findMany({
        where: {
          id: { in: dto.seatIds },
          showtimeId: dto.showtimeId,
          heldByUserId: userId,
          status: SeatStatus.HELD,
          heldUntil: { gt: now },
        },
        include: { seat: true },
      });

      if (heldSeats.length !== dto.seatIds.length) {
        throw new BadRequestException(
          'One or more seats have expired or are not locked by your account. Please re-select your seats.',
        );
      }

      // 2. Calculate seat subtotal
      const seatTotal = heldSeats.reduce((sum, s) => sum + s.price, 0);

      // 3. Calculate addons total
      let addonTotal = 0;
      const addonsToCreate: any[] = [];

      if (dto.addons && dto.addons.length > 0) {
        const addonIds = dto.addons.map((a) => a.addonId);
        const dbAddons = await tx.addon.findMany({
          where: { id: { in: addonIds }, isAvailable: true },
        });

        for (const reqAddon of dto.addons) {
          const item = dbAddons.find((a) => a.id === reqAddon.addonId);
          if (item) {
            const lineTotal = item.price * reqAddon.quantity;
            addonTotal += lineTotal;
            addonsToCreate.push({
              addonId: item.id,
              quantity: reqAddon.quantity,
              unitPrice: item.price,
              totalPrice: lineTotal,
            });
          }
        }
      }

      // 4. Calculate fees and final total
      const baseAmount = seatTotal + addonTotal;
      const convenienceFee = Math.round(heldSeats.length * 25.0 * 100) / 100;
      const taxAmount = Math.round((baseAmount + convenienceFee) * 0.18 * 100) / 100; // 18% GST/VAT
      const totalAmount = Math.round((baseAmount + convenienceFee + taxAmount) * 100) / 100;

      const bookingCode = `BKG-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

      // 5. Create Booking record
      const booking = await tx.booking.create({
        data: {
          bookingCode,
          userId,
          showtimeId: dto.showtimeId,
          totalSeats: heldSeats.length,
          baseAmount,
          convenienceFee,
          taxAmount,
          totalAmount,
          status: BookingStatus.PENDING,
          bookingAddons: {
            create: addonsToCreate,
          },
        },
      });

      // 6. Link showtime seats to this booking
      await tx.showtimeSeat.updateMany({
        where: { id: { in: dto.seatIds } },
        data: {
          bookingId: booking.id,
        },
      });

      return tx.booking.findUnique({
        where: { id: booking.id },
        include: {
          showtime: {
            include: {
              movie: true,
              screen: { include: { cinema: true } },
            },
          },
          showtimeSeats: {
            include: { seat: true },
          },
          bookingAddons: {
            include: { addon: true },
          },
        },
      });
    });
  }

  async getUserBookings(userId: string) {
    return this.prisma.booking.findMany({
      where: { userId },
      include: {
        showtime: {
          include: {
            movie: true,
            screen: { include: { cinema: true } },
          },
        },
        tickets: true,
        payment: true,
        showtimeSeats: {
          include: { seat: true },
        },
        bookingAddons: {
          include: { addon: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getBookingById(idOrCode: string, userId?: string) {
    const booking = await this.prisma.booking.findFirst({
      where: {
        OR: [{ id: idOrCode }, { bookingCode: idOrCode }],
      },
      include: {
        user: {
          select: { id: true, name: true, email: true, phone: true },
        },
        showtime: {
          include: {
            movie: true,
            screen: { include: { cinema: true } },
          },
        },
        tickets: true,
        payment: true,
        showtimeSeats: {
          include: { seat: true },
        },
        bookingAddons: {
          include: { addon: true },
        },
      },
    });

    if (!booking) {
      throw new NotFoundException(`Booking with ID "${idOrCode}" not found`);
    }

    if (userId && booking.userId !== userId) {
      // allow if user is viewing their own booking or admin check
    }

    return booking;
  }

  async cancelBooking(bookingId: string, userId: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        showtime: true,
        payment: true,
      },
    });

    if (!booking) {
      throw new NotFoundException(`Booking "${bookingId}" not found`);
    }

    if (booking.userId !== userId) {
      throw new BadRequestException('You do not own this booking');
    }

    // Cancellation policy: at least 2 hours before showtime
    const now = new Date();
    const showtime = booking.showtime.startTime;
    const diffHours = (showtime.getTime() - now.getTime()) / (1000 * 60 * 60);

    if (diffHours < 2) {
      throw new BadRequestException('Bookings can only be cancelled at least 2 hours before showtime.');
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.showtimeSeat.updateMany({
        where: { bookingId: booking.id },
        data: {
          status: SeatStatus.AVAILABLE,
          heldByUserId: null,
          heldUntil: null,
          bookingId: null,
        },
      });

      await tx.ticket.updateMany({
        where: { bookingId: booking.id },
        data: { status: 'CANCELLED' },
      });

      if (booking.payment) {
        await tx.payment.update({
          where: { bookingId: booking.id },
          data: { status: 'REFUNDED' },
        });
      }

      return tx.booking.update({
        where: { id: booking.id },
        data: { status: BookingStatus.CANCELLED },
      });
    });
  }
}
