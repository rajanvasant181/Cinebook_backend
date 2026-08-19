import { Module } from '@nestjs/common';
import { ScreensService } from './screens.service.js';
import { ScreensController } from './screens.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],
  controllers: [ScreensController],
  providers: [ScreensService],
  exports: [ScreensService],
})
export class ScreensModule {}
