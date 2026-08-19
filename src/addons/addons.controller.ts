import { Controller, Get, Post, Body, Param, Delete, UseGuards } from '@nestjs/common';
import { AddonsService } from './addons.service.js';
import { CreateAddonDto } from './dto/create-addon.dto.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { UserRole } from '@prisma/client';

@Controller('addons')
export class AddonsController {
  constructor(private readonly addonsService: AddonsService) {}

  @Get()
  async findAll() {
    return this.addonsService.findAll();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.CINEMA_MANAGER)
  @Post()
  async create(@Body() dto: CreateAddonDto) {
    return this.addonsService.create(dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.addonsService.remove(id);
  }
}
