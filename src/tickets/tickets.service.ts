import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import * as QRCode from 'qrcode';
import * as crypto from 'crypto';
import { TicketStatus } from '@prisma/client';

@Injectable()
export class TicketsService {
  private readonly secretKey = process.env.JWT_SECRET || 'movie-secret-signature-key';

  constructor(private prisma: PrismaService) {}

  generateVerificationHash(ticketCode: string, bookingId: string, seatLabel: string): string {
    return crypto
      .createHmac('sha256', this.secretKey)
      .update(`${ticketCode}:${bookingId}:${seatLabel}`)
      .digest('hex');
  }

  async generateQrCodeDataUrl(payload: object): Promise<string> {
    try {
      return await QRCode.toDataURL(JSON.stringify(payload), {
        errorCorrectionLevel: 'M',
        margin: 2,
        width: 300,
        color: {
          dark: '#0f172a',
          light: '#ffffff',
        },
      });
    } catch (err) {
      return '';
    }
  }

  async getTicketById(id: string) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id },
      include: {
        booking: {
          include: {
            user: { select: { name: true, email: true, phone: true } },
            showtime: {
              include: {
                movie: true,
                screen: { include: { cinema: true } },
              },
            },
          },
        },
      },
    });

    if (!ticket) {
      throw new NotFoundException(`Ticket with ID "${id}" not found`);
    }

    return ticket;
  }

  async verifyAndCheckInTicket(ticketCodeOrHash: string, staffName: string) {
    const ticket = await this.prisma.ticket.findFirst({
      where: {
        OR: [
          { ticketCode: ticketCodeOrHash },
          { verificationHash: ticketCodeOrHash },
        ],
      },
      include: {
        booking: {
          include: {
            user: { select: { name: true, email: true } },
            showtime: {
              include: {
                movie: true,
                screen: { include: { cinema: true } },
              },
            },
          },
        },
      },
    });

    if (!ticket) {
      throw new NotFoundException('Invalid Ticket: No matching ticket found in system.');
    }

    if (ticket.status === TicketStatus.CANCELLED) {
      throw new BadRequestException('This ticket was cancelled and is invalid for entry.');
    }

    if (ticket.status === TicketStatus.USED) {
      return {
        success: false,
        alreadyUsed: true,
        message: `Ticket was already checked in on ${ticket.checkedInAt?.toLocaleString()} by ${ticket.checkedInBy || 'Staff'}`,
        ticket,
      };
    }

    const updated = await this.prisma.ticket.update({
      where: { id: ticket.id },
      data: {
        status: TicketStatus.USED,
        checkedInAt: new Date(),
        checkedInBy: staffName || 'Gate Staff',
      },
      include: {
        booking: {
          include: {
            user: true,
            showtime: {
              include: {
                movie: true,
                screen: { include: { cinema: true } },
              },
            },
          },
        },
      },
    });

    return {
      success: true,
      alreadyUsed: false,
      message: 'Ticket verified and checked in successfully! Enjoy the show.',
      ticket: updated,
    };
  }
}
