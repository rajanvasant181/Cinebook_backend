import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateMovieDto } from './dto/create-movie.dto.js';
import { UpdateMovieDto } from './dto/update-movie.dto.js';
import { MovieQueryDto } from './dto/movie-query.dto.js';

@Injectable()
export class MoviesService {
  constructor(private prisma: PrismaService) {}

  async findAll(query: MovieQueryDto) {
    const where: any = {};

    if (query.status) {
      where.status = query.status;
    }

    if (query.language) {
      where.language = { contains: query.language };
    }

    if (query.search) {
      where.OR = [
        { title: { contains: query.search } },
        { synopsis: { contains: query.search } },
        { director: { contains: query.search } },
      ];
    }

    if (query.city) {
      where.showtimes = {
        some: {
          screen: {
            cinema: {
              city: { equals: query.city },
            },
          },
          startTime: {
            gte: new Date(),
          },
        },
      };
    }

    return this.prisma.movie.findMany({
      where,
      orderBy: { releaseDate: 'desc' },
      include: {
        _count: {
          select: { showtimes: true },
        },
      },
    });
  }

  async findOne(idOrSlug: string, date?: string) {
    const movie = await this.prisma.movie.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      include: {
        showtimes: {
          where: date
            ? {
                startTime: {
                  gte: new Date(`${date}T00:00:00.000Z`),
                  lte: new Date(`${date}T23:59:59.999Z`),
                },
              }
            : {
                startTime: {
                  gte: new Date(),
                },
              },
          include: {
            screen: {
              include: {
                cinema: true,
              },
            },
            _count: {
              select: {
                showtimeSeats: {
                  where: { status: 'AVAILABLE' },
                },
              },
            },
          },
          orderBy: { startTime: 'asc' },
        },
      },
    });

    if (!movie) {
      throw new NotFoundException(`Movie with ID/Slug "${idOrSlug}" not found`);
    }

    return movie;
  }

  async create(dto: CreateMovieDto) {
    const slug = dto.title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') + `-${Date.now().toString().slice(-4)}`;

    return this.prisma.movie.create({
      data: {
        title: dto.title,
        slug,
        synopsis: dto.synopsis,
        durationMins: dto.durationMins,
        ageRating: dto.ageRating || 'UA',
        language: dto.language || 'English',
        releaseDate: new Date(dto.releaseDate),
        posterUrl: dto.posterUrl,
        backdropUrl: dto.backdropUrl,
        trailerUrl: dto.trailerUrl,
        genres: dto.genres,
        cast: dto.cast,
        director: dto.director,
        status: dto.status || 'NOW_SHOWING',
        rating: dto.rating || 8.5,
      },
    });
  }

  async update(id: string, dto: UpdateMovieDto) {
    const movie = await this.prisma.movie.findUnique({ where: { id } });
    if (!movie) {
      throw new NotFoundException(`Movie with ID "${id}" not found`);
    }

    return this.prisma.movie.update({
      where: { id },
      data: {
        ...dto,
        releaseDate: dto.releaseDate ? new Date(dto.releaseDate) : undefined,
      },
    });
  }

  async remove(id: string) {
    const movie = await this.prisma.movie.findUnique({ where: { id } });
    if (!movie) {
      throw new NotFoundException(`Movie with ID "${id}" not found`);
    }

    return this.prisma.movie.delete({
      where: { id },
    });
  }
}
