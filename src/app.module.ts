import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { MoviesModule } from './movies/movies.module.js';
import { CinemasModule } from './cinemas/cinemas.module.js';
import { ScreensModule } from './screens/screens.module.js';
import { ShowtimesModule } from './showtimes/showtimes.module.js';
import { SeatEngineModule } from './seat-engine/seat-engine.module.js';
import { BookingsModule } from './bookings/bookings.module.js';
import { PaymentsModule } from './payments/payments.module.js';
import { TicketsModule } from './tickets/tickets.module.js';
import { AddonsModule } from './addons/addons.module.js';
import { AdminAnalyticsModule } from './admin-analytics/admin-analytics.module.js';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    PrismaModule,
    AuthModule,
    MoviesModule,
    CinemasModule,
    ScreensModule,
    ShowtimesModule,
    SeatEngineModule,
    BookingsModule,
    PaymentsModule,
    TicketsModule,
    AddonsModule,
    AdminAnalyticsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
