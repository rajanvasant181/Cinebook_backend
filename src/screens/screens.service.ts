import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateScreenDto } from './dto/create-screen.dto.js';
import { UpdateScreenDto } from './dto/update-screen.dto.js';
import { SeatType } from '@prisma/client';

@Injectable()
export class ScreensService {
  constructor(private prisma: PrismaService) {}

  private generateSeats(
    totalRows: number,
    totalCols: number,
    reclinerRows: string[] = [],
    vipRows: string[] = [],
    premiumRows: string[] = [],
    wheelchairSeats: string[] = [],
    customSeats: any[] = [],
    screenId?: string,
  ) {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const seatsToCreate: any[] = [];

    for (let r = 0; r < totalRows; r++) {
      const rowName = alphabet[r] || `R${r + 1}`;
      let defaultType: SeatType = SeatType.REGULAR;

      if (reclinerRows.includes(rowName)) {
        defaultType = SeatType.RECLINER;
      } else if (vipRows.includes(rowName)) {
        defaultType = SeatType.VIP;
      } else if (premiumRows.includes(rowName)) {
        defaultType = SeatType.PREMIUM;
      }

      for (let c = 1; c <= totalCols; c++) {
        const seatLabel = `${rowName}${c}`;
        const custom = customSeats?.find(
          (s) => (s.rowName === rowName && s.seatNumber === c) || s.seatLabel === seatLabel,
        );

        let finalType: SeatType = custom?.seatType || defaultType;
        if (!custom?.seatType && wheelchairSeats.includes(seatLabel)) {
          finalType = SeatType.WHEELCHAIR;
        }

        const seatRecord: any = {
          rowName,
          seatNumber: c,
          seatLabel,
          seatType: finalType,
          rowIndex: r,
          colIndex: c - 1,
          isAisle: custom?.isAisle || (c === 4 || c === totalCols - 3),
          isActive: custom?.isActive !== undefined ? custom.isActive : true,
        };

        if (screenId) {
          seatRecord.screenId = screenId;
        }

        seatsToCreate.push(seatRecord);
      }
    }
    return seatsToCreate;
  }

  async findByCinema(cinemaId: string) {
    return this.prisma.screen.findMany({
      where: { cinemaId },
      include: {
        _count: { select: { seats: true, showtimes: true } },
      },
    });
  }

  async findOne(id: string) {
    const screen = await this.prisma.screen.findUnique({
      where: { id },
      include: {
        cinema: true,
        seats: {
          orderBy: [{ rowIndex: 'asc' }, { colIndex: 'asc' }],
        },
      },
    });

    if (!screen) {
      throw new NotFoundException(`Screen with ID "${id}" not found`);
    }

    return screen;
  }

  async create(dto: CreateScreenDto) {
    const cinema = await this.prisma.cinema.findUnique({
      where: { id: dto.cinemaId },
    });

    if (!cinema) {
      throw new NotFoundException(`Cinema with ID "${dto.cinemaId}" not found`);
    }

    const totalSeats = dto.totalRows * dto.totalCols;
    const seatsToCreate = this.generateSeats(
      dto.totalRows,
      dto.totalCols,
      dto.reclinerRows || [],
      dto.vipRows || [],
      dto.premiumRows || [],
      [],
      dto.customSeats || [],
    );

    return this.prisma.screen.create({
      data: {
        cinemaId: dto.cinemaId,
        name: dto.name,
        format: dto.format || 'STANDARD_2D',
        totalRows: dto.totalRows,
        totalCols: dto.totalCols,
        totalSeats,
        seats: {
          create: seatsToCreate,
        },
      },
      include: {
        seats: true,
      },
    });
  }

  async update(id: string, dto: UpdateScreenDto) {
    const screen = await this.prisma.screen.findUnique({
      where: { id },
      include: { seats: true },
    });
    if (!screen) {
      throw new NotFoundException(`Screen with ID "${id}" not found`);
    }

    const hasSeatChanges =
      dto.totalRows !== undefined ||
      dto.totalCols !== undefined ||
      dto.vipRows !== undefined ||
      dto.premiumRows !== undefined ||
      dto.reclinerRows !== undefined ||
      dto.wheelchairSeats !== undefined ||
      dto.customSeats !== undefined;

    if (!hasSeatChanges) {
      return this.prisma.screen.update({
        where: { id },
        data: {
          name: dto.name,
          format: dto.format,
        },
        include: {
          seats: true,
        },
      });
    }

    const rows = dto.totalRows ?? screen.totalRows;
    const cols = dto.totalCols ?? screen.totalCols;
    const totalSeats = rows * cols;

    const seatsToCreate = this.generateSeats(
      rows,
      cols,
      dto.reclinerRows || [],
      dto.vipRows || [],
      dto.premiumRows || [],
      dto.wheelchairSeats || [],
      dto.customSeats || [],
      id,
    );

    return this.prisma.$transaction(async (tx) => {
      // Delete existing seats for this screen
      await tx.seat.deleteMany({
        where: { screenId: id },
      });

      // Create new seat records
      await tx.seat.createMany({
        data: seatsToCreate,
      });

      // Update screen properties
      return tx.screen.update({
        where: { id },
        data: {
          name: dto.name,
          format: dto.format,
          totalRows: rows,
          totalCols: cols,
          totalSeats,
        },
        include: {
          seats: {
            orderBy: [{ rowIndex: 'asc' }, { colIndex: 'asc' }],
          },
        },
      });
    });
  }

  async remove(id: string) {
    const screen = await this.prisma.screen.findUnique({ where: { id } });
    if (!screen) {
      throw new NotFoundException(`Screen with ID "${id}" not found`);
    }

    return this.prisma.screen.delete({
      where: { id },
    });
  }
}
