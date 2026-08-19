import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateShowtimeDto } from './dto/create-showtime.dto.js';
import { UpdateShowtimeDto } from './dto/update-showtime.dto.js';
import { SeatStatus, SeatType } from '@prisma/client';

@Injectable()
export class ShowtimesService {
  constructor(private prisma: PrismaService) {}

  async findByMovieAndDate(movieId?: string, dateStr?: string, city?: string, cinemaId?: string) {
    const where: any = {};

    if (movieId) {
      where.movieId = movieId;
    }

    if (dateStr) {
      where.startTime = {
        gte: new Date(`${dateStr}T00:00:00.000Z`),
        lte: new Date(`${dateStr}T23:59:59.999Z`),
      };
    } else {
      where.startTime = {
        gte: new Date(),
      };
    }

    if (cinemaId) {
      where.screen = {
        cinemaId: cinemaId,
      };
    } else if (city) {
      where.screen = {
        cinema: {
          city: { equals: city },
        },
      };
    }

    return this.prisma.showtime.findMany({
      where,
      include: {
        movie: {
          select: {
            id: true,
            title: true,
            slug: true,
            durationMins: true,
            ageRating: true,
            language: true,
            posterUrl: true,
            backdropUrl: true,
            genres: true,
            rating: true,
          },
        },
        screen: {
          include: {
            cinema: true,
          },
        },
        _count: {
          select: {
            showtimeSeats: {
              where: { status: SeatStatus.AVAILABLE },
            },
          },
        },
      },
      orderBy: { startTime: 'asc' },
    });
  }

  async findOneWithSeats(id: string) {
    const showtime = await this.prisma.showtime.findUnique({
      where: { id },
      include: {
        movie: true,
        screen: {
          include: {
            cinema: true,
          },
        },
        showtimeSeats: {
          include: {
            seat: true,
          },
          orderBy: [
            { seat: { rowIndex: 'asc' } },
            { seat: { colIndex: 'asc' } },
          ],
        },
      },
    });

    if (!showtime) {
      throw new NotFoundException(`Showtime with ID "${id}" not found`);
    }

    // Auto-release any expired holds on read
    const now = new Date();
    const expiredSeats = showtime.showtimeSeats.filter(
      (s) => s.status === SeatStatus.HELD && s.heldUntil && s.heldUntil < now,
    );

    if (expiredSeats.length > 0) {
      await this.prisma.showtimeSeat.updateMany({
        where: {
          id: { in: expiredSeats.map((s) => s.id) },
          status: SeatStatus.HELD,
        },
        data: {
          status: SeatStatus.AVAILABLE,
          heldByUserId: null,
          heldUntil: null,
        },
      });

      // Mutate in-memory array for fresh response
      expiredSeats.forEach((s) => {
        s.status = SeatStatus.AVAILABLE;
        s.heldByUserId = null;
        s.heldUntil = null;
      });
    }

    return showtime;
  }

  async create(dto: CreateShowtimeDto) {
    const movie = await this.prisma.movie.findUnique({
      where: { id: dto.movieId },
    });
    if (!movie) {
      throw new NotFoundException(`Movie with ID "${dto.movieId}" not found`);
    }

    const screen = await this.prisma.screen.findUnique({
      where: { id: dto.screenId },
      include: { seats: { where: { isActive: true } } },
    });
    if (!screen) {
      throw new NotFoundException(`Screen with ID "${dto.screenId}" not found`);
    }

    const start = new Date(dto.startTime);
    let end = dto.endTime
      ? new Date(dto.endTime)
      : new Date(start.getTime() + (movie.durationMins + 20) * 60 * 1000); // duration + 20 min interval/cleaning buffer

    if (end <= start) {
      throw new BadRequestException('End time must be after start time');
    }

    // Check conflict
    const conflict = await this.prisma.showtime.findFirst({
      where: {
        screenId: dto.screenId,
        OR: [
          {
            startTime: { lte: start },
            endTime: { gt: start },
          },
          {
            startTime: { lt: end },
            endTime: { gte: end },
          },
          {
            startTime: { gte: start },
            endTime: { lte: end },
          },
        ],
      },
    });

    if (conflict) {
      throw new BadRequestException(
        `Screen is already booked for another showtime during this window (${conflict.startTime.toISOString()} - ${conflict.endTime.toISOString()})`,
      );
    }

    const regPrice = dto.regularPrice ?? 150.0;
    const premPrice = dto.premiumPrice ?? 250.0;
    const vipPrice = dto.vipPrice ?? 400.0;
    const reclPrice = dto.reclinerPrice ?? 550.0;

    // Transaction to create Showtime and all corresponding ShowtimeSeats
    return this.prisma.$transaction(async (tx) => {
      const showtime = await tx.showtime.create({
        data: {
          movieId: dto.movieId,
          screenId: dto.screenId,
          startTime: start,
          endTime: end,
          regularPrice: regPrice,
          premiumPrice: premPrice,
          vipPrice: vipPrice,
          reclinerPrice: reclPrice,
        },
      });

      const showtimeSeatsData = screen.seats.map((seat) => {
        let price = regPrice;
        if (seat.seatType === SeatType.RECLINER) price = reclPrice;
        else if (seat.seatType === SeatType.VIP) price = vipPrice;
        else if (seat.seatType === SeatType.PREMIUM) price = premPrice;

        return {
          showtimeId: showtime.id,
          seatId: seat.id,
          price,
          status: SeatStatus.AVAILABLE,
        };
      });

      await tx.showtimeSeat.createMany({
        data: showtimeSeatsData,
      });

      return tx.showtime.findUnique({
        where: { id: showtime.id },
        include: {
          movie: true,
          screen: { include: { cinema: true } },
          _count: { select: { showtimeSeats: true } },
        },
      });
    });
  }

  async update(id: string, dto: UpdateShowtimeDto) {
    const existing = await this.prisma.showtime.findUnique({
      where: { id },
      include: {
        movie: true,
        showtimeSeats: {
          include: { seat: true },
        },
      },
    });

    if (!existing) {
      throw new NotFoundException(`Showtime with ID "${id}" not found`);
    }

    let start = existing.startTime;
    let end = existing.endTime;

    if (dto.startTime) {
      start = new Date(dto.startTime);
      end = dto.endTime
        ? new Date(dto.endTime)
        : new Date(start.getTime() + (existing.movie.durationMins + 20) * 60 * 1000);

      if (end <= start) {
        throw new BadRequestException('End time must be after start time');
      }

      // Check conflict excluding current showtime
      const conflict = await this.prisma.showtime.findFirst({
        where: {
          id: { not: id },
          screenId: existing.screenId,
          OR: [
            {
              startTime: { lte: start },
              endTime: { gt: start },
            },
            {
              startTime: { lt: end },
              endTime: { gte: end },
            },
            {
              startTime: { gte: start },
              endTime: { lte: end },
            },
          ],
        },
      });

      if (conflict) {
        throw new BadRequestException(
          `Screen conflict: Another showtime is scheduled between ${conflict.startTime.toISOString()} - ${conflict.endTime.toISOString()}`,
        );
      }
    } else if (dto.endTime) {
      end = new Date(dto.endTime);
      if (end <= start) {
        throw new BadRequestException('End time must be after start time');
      }
    }

    const regPrice = dto.regularPrice ?? existing.regularPrice;
    const premPrice = dto.premiumPrice ?? existing.premiumPrice;
    const vipPrice = dto.vipPrice ?? existing.vipPrice;
    const reclPrice = dto.reclinerPrice ?? existing.reclinerPrice;

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.showtime.update({
        where: { id },
        data: {
          startTime: start,
          endTime: end,
          regularPrice: regPrice,
          premiumPrice: premPrice,
          vipPrice: vipPrice,
          reclinerPrice: reclPrice,
        },
      });

      // Update seat prices for AVAILABLE seats if price tier changed
      if (
        dto.regularPrice !== undefined ||
        dto.premiumPrice !== undefined ||
        dto.vipPrice !== undefined ||
        dto.reclinerPrice !== undefined
      ) {
        for (const stSeat of existing.showtimeSeats) {
          if (stSeat.status === SeatStatus.AVAILABLE) {
            let newPrice = regPrice;
            if (stSeat.seat.seatType === SeatType.RECLINER) newPrice = reclPrice;
            else if (stSeat.seat.seatType === SeatType.VIP) newPrice = vipPrice;
            else if (stSeat.seat.seatType === SeatType.PREMIUM) newPrice = premPrice;

            await tx.showtimeSeat.update({
              where: { id: stSeat.id },
              data: { price: newPrice },
            });
          }
        }
      }

      return tx.showtime.findUnique({
        where: { id },
        include: {
          movie: true,
          screen: { include: { cinema: true } },
          _count: { select: { showtimeSeats: true } },
        },
      });
    });
  }

  async remove(id: string) {
    const showtime = await this.prisma.showtime.findUnique({
      where: { id },
      include: {
        bookings: {
          where: { status: 'CONFIRMED' },
        },
      },
    });

    if (!showtime) {
      throw new NotFoundException(`Showtime with ID "${id}" not found`);
    }

    if (showtime.bookings.length > 0) {
      throw new BadRequestException('Cannot delete showtime with confirmed bookings');
    }

    return this.prisma.showtime.delete({
      where: { id },
    });
  }
}
