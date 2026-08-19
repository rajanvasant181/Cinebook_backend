import { Module } from '@nestjs/common';
import { SeatEngineService } from './seat-engine.service.js';
import { SeatEngineController } from './seat-engine.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],
  controllers: [SeatEngineController],
  providers: [SeatEngineService],
  exports: [SeatEngineService],
})
export class SeatEngineModule {}
