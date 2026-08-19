import { Module } from '@nestjs/common';
import { AdminAnalyticsService } from './admin-analytics.service.js';
import { AdminAnalyticsController } from './admin-analytics.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],
  controllers: [AdminAnalyticsController],
  providers: [AdminAnalyticsService],
  exports: [AdminAnalyticsService],
})
export class AdminAnalyticsModule {}
