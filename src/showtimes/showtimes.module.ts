import { Module } from '@nestjs/common';
import { ShowtimesService } from './showtimes.service.js';
import { ShowtimesController } from './showtimes.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],
  controllers: [ShowtimesController],
  providers: [ShowtimesService],
  exports: [ShowtimesService],
})
export class ShowtimesModule {}
