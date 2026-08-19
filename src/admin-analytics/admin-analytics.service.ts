import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { BookingStatus, SeatStatus } from '@prisma/client';

@Injectable()
export class AdminAnalyticsService {
  constructor(private prisma: PrismaService) {}

  async getDashboardOverview() {
    const [
      totalRevenueResult,
      totalTicketsSold,
      totalMovies,
      totalCinemas,
      totalScreens,
      recentBookings,
      totalSeats,
      bookedSeats,
    ] = await Promise.all([
      // Total confirmed revenue
      this.prisma.booking.aggregate({
        where: { status: BookingStatus.CONFIRMED },
        _sum: { totalAmount: true },
      }),
      // Total tickets issued
      this.prisma.ticket.count({
        where: { status: { in: ['ACTIVE', 'USED'] } },
      }),
      // Movies count
      this.prisma.movie.count({ where: { status: 'NOW_SHOWING' } }),
      // Cinemas count
      this.prisma.cinema.count(),
      // Screens count
      this.prisma.screen.count(),
      // 10 most recent bookings
      this.prisma.booking.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { name: true, email: true } },
          showtime: {
            include: {
              movie: { select: { title: true } },
              screen: { include: { cinema: { select: { name: true, city: true } } } },
            },
          },
          payment: true,
        },
      }),
      // Total active showtime seats
      this.prisma.showtimeSeat.count(),
      // Booked showtime seats
      this.prisma.showtimeSeat.count({ where: { status: SeatStatus.BOOKED } }),
    ]);

    const occupancyRate =
      totalSeats > 0 ? Math.round((bookedSeats / totalSeats) * 1000) / 10 : 0;

    // Revenue by movie
    const movies = await this.prisma.movie.findMany({
      where: { status: 'NOW_SHOWING' },
      select: {
        id: true,
        title: true,
        posterUrl: true,
        showtimes: {
          select: {
            bookings: {
              where: { status: BookingStatus.CONFIRMED },
              select: { totalAmount: true, totalSeats: true },
            },
          },
        },
      },
    });

    const moviePerformance = movies.map((m) => {
      let revenue = 0;
      let tickets = 0;
      m.showtimes.forEach((st) => {
        st.bookings.forEach((b) => {
          revenue += b.totalAmount;
          tickets += b.totalSeats;
        });
      });
      return {
        id: m.id,
        title: m.title,
        posterUrl: m.posterUrl,
        revenue,
        tickets,
      };
    }).sort((a, b) => b.revenue - a.revenue);

    return {
      overview: {
        totalRevenue: totalRevenueResult._sum.totalAmount || 0,
        totalTicketsSold,
        activeMovies: totalMovies,
        totalCinemas,
        totalScreens,
        occupancyRatePercent: occupancyRate,
      },
      recentBookings,
      topMovies: moviePerformance,
    };
  }
}
