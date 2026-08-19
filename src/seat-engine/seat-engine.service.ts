import { Injectable, ConflictException, NotFoundException, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service.js';
import { HoldSeatsDto } from './dto/hold-seats.dto.js';
import { SeatStatus } from '@prisma/client';

@Injectable()
export class SeatEngineService {
  private readonly logger = new Logger(SeatEngineService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Atomic temporary reservation of seats (10-minute hold)
   */
  async holdSeats(userId: string, dto: HoldSeatsDto) {
    const holdDurationMinutes = 10;
    const now = new Date();
    const heldUntil = new Date(now.getTime() + holdDurationMinutes * 60 * 1000);

    return this.prisma.$transaction(async (tx) => {
      // 1. Release any previously held seats by THIS user on other showtimes to prevent hoarding
      await tx.showtimeSeat.updateMany({
        where: {
          heldByUserId: userId,
          status: SeatStatus.HELD,
          showtimeId: { not: dto.showtimeId },
        },
        data: {
          status: SeatStatus.AVAILABLE,
          heldByUserId: null,
          heldUntil: null,
        },
      });

      // 2. Query target seats to check availability
      const targetSeats = await tx.showtimeSeat.findMany({
        where: {
          id: { in: dto.seatIds },
          showtimeId: dto.showtimeId,
        },
        include: {
          seat: true,
        },
      });

      if (targetSeats.length !== dto.seatIds.length) {
        throw new NotFoundException('One or more requested seats could not be found');
      }

      // Check if any seat is already booked or held by another user
      const unavailable = targetSeats.filter((seat) => {
        if (seat.status === SeatStatus.BOOKED || seat.status === SeatStatus.BLOCKED) {
          return true;
        }
        if (
          seat.status === SeatStatus.HELD &&
          seat.heldByUserId !== userId &&
          seat.heldUntil &&
          seat.heldUntil > now
        ) {
          return true;
        }
        return false;
      });

      if (unavailable.length > 0) {
        const labels = unavailable.map((s) => s.seat.seatLabel).join(', ');
        throw new ConflictException(
          `Seats [${labels}] are no longer available or currently in checkout by another user.`,
        );
      }

      // 3. Atomically lock the seats
      await tx.showtimeSeat.updateMany({
        where: {
          id: { in: dto.seatIds },
          showtimeId: dto.showtimeId,
        },
        data: {
          status: SeatStatus.HELD,
          heldByUserId: userId,
          heldUntil: heldUntil,
          version: { increment: 1 },
        },
      });

      // Return held seats with details and countdown
      const updatedSeats = await tx.showtimeSeat.findMany({
        where: { id: { in: dto.seatIds } },
        include: { seat: true },
      });

      const totalAmount = updatedSeats.reduce((sum, s) => sum + s.price, 0);

      return {
        message: 'Seats reserved successfully for 10 minutes',
        showtimeId: dto.showtimeId,
        heldUntil,
        expiresInSeconds: holdDurationMinutes * 60,
        seats: updatedSeats.map((s) => ({
          showtimeSeatId: s.id,
          seatId: s.seatId,
          label: s.seat.seatLabel,
          type: s.seat.seatType,
          price: s.price,
        })),
        totalBaseAmount: totalAmount,
      };
    });
  }

  /**
   * Release seats held by user
   */
  async releaseSeats(userId: string, showtimeSeatIds: string[]) {
    const result = await this.prisma.showtimeSeat.updateMany({
      where: {
        id: { in: showtimeSeatIds },
        heldByUserId: userId,
        status: SeatStatus.HELD,
      },
      data: {
        status: SeatStatus.AVAILABLE,
        heldByUserId: null,
        heldUntil: null,
      },
    });

    return {
      message: 'Seats released',
      releasedCount: result.count,
    };
  }

  /**
   * Scheduled cron job running every minute to auto-release expired held seats
   */
  @Cron(CronExpression.EVERY_MINUTE)
  async handleExpiredHoldsCleanup() {
    const now = new Date();
    const result = await this.prisma.showtimeSeat.updateMany({
      where: {
        status: SeatStatus.HELD,
        heldUntil: { lte: now },
      },
      data: {
        status: SeatStatus.AVAILABLE,
        heldByUserId: null,
        heldUntil: null,
      },
    });

    if (result.count > 0) {
      this.logger.log(`Auto-released ${result.count} expired seat hold(s)`);
    }
  }
}
