import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateAddonDto } from './dto/create-addon.dto.js';

@Injectable()
export class AddonsService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.addon.findMany({
      where: { isAvailable: true },
      orderBy: { price: 'asc' },
    });
  }

  async create(dto: CreateAddonDto) {
    return this.prisma.addon.create({
      data: {
        name: dto.name,
        description: dto.description,
        category: dto.category || 'SNACKS',
        price: dto.price,
        imageUrl: dto.imageUrl,
        isAvailable: dto.isAvailable !== undefined ? dto.isAvailable : true,
      },
    });
  }

  async remove(id: string) {
    const addon = await this.prisma.addon.findUnique({ where: { id } });
    if (!addon) {
      throw new NotFoundException(`Addon with ID "${id}" not found`);
    }

    return this.prisma.addon.delete({ where: { id } });
  }
}
