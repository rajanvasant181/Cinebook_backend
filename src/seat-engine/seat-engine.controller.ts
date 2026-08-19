import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { SeatEngineService } from './seat-engine.service.js';
import { HoldSeatsDto } from './dto/hold-seats.dto.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';

@Controller('seat-engine')
export class SeatEngineController {
  constructor(private readonly seatEngineService: SeatEngineService) {}

  @UseGuards(JwtAuthGuard)
  @Post('hold')
  async holdSeats(
    @CurrentUser('id') userId: string,
    @Body() dto: HoldSeatsDto,
  ) {
    return this.seatEngineService.holdSeats(userId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Post('release')
  async releaseSeats(
    @CurrentUser('id') userId: string,
    @Body('seatIds') seatIds: string[],
  ) {
    return this.seatEngineService.releaseSeats(userId, seatIds);
  }
}
