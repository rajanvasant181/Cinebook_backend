import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateCinemaDto } from './dto/create-cinema.dto.js';
import { UpdateCinemaDto } from './dto/update-cinema.dto.js';

@Injectable()
export class CinemasService {
  constructor(private prisma: PrismaService) {}

  async findAll(city?: string) {
    const where: any = {};
    if (city) {
      where.city = { equals: city };
    }

    return this.prisma.cinema.findMany({
      where,
      include: {
        screens: {
          select: {
            id: true,
            name: true,
            format: true,
            totalSeats: true,
          },
        },
        _count: {
          select: { screens: true },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  async getCities() {
    const cinemas = await this.prisma.cinema.findMany({
      select: { city: true },
      distinct: ['city'],
    });
    return cinemas.map((c) => c.city);
  }

  async findOne(id: string) {
    const cinema = await this.prisma.cinema.findUnique({
      where: { id },
      include: {
        screens: {
          include: {
            _count: { select: { seats: true } },
          },
        },
      },
    });

    if (!cinema) {
      throw new NotFoundException(`Cinema with ID "${id}" not found`);
    }

    return cinema;
  }

  async create(dto: CreateCinemaDto) {
    const slug = dto.name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') + `-${dto.city.toLowerCase().replace(/[^a-z0-9]+/g, '')}-${Date.now().toString().slice(-4)}`;

    return this.prisma.cinema.create({
      data: {
        name: dto.name,
        slug,
        city: dto.city,
        address: dto.address,
        latitude: dto.latitude,
        longitude: dto.longitude,
        amenities: dto.amenities || ['Parking', 'Food Court', 'Dolby 7.1'],
        images: dto.images || [],
      },
    });
  }

  async update(id: string, dto: UpdateCinemaDto) {
    const cinema = await this.prisma.cinema.findUnique({ where: { id } });
    if (!cinema) {
      throw new NotFoundException(`Cinema with ID "${id}" not found`);
    }

    return this.prisma.cinema.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string) {
    const cinema = await this.prisma.cinema.findUnique({ where: { id } });
    if (!cinema) {
      throw new NotFoundException(`Cinema with ID "${id}" not found`);
    }

    return this.prisma.cinema.delete({
      where: { id },
    });
  }
}
