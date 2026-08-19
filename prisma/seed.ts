import 'dotenv/config';
import { PrismaClient, UserRole, ScreenFormat, SeatType, MovieStatus, AgeRating } from '@prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import * as bcrypt from 'bcrypt';

function parseConnectionUrl(url: string) {
  const parsed = new URL(url);
  return {
    host: parsed.hostname,
    port: parseInt(parsed.port || '3306', 10),
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database: parsed.pathname.replace('/', ''),
    connectionLimit: 10,
  };
}

const connectionOpts = parseConnectionUrl(
  process.env.DATABASE_URL || 'mysql://root:password@localhost:3306/movie_ticket_db'
);
const adapter = new PrismaMariaDb(connectionOpts);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 Starting database seed for Movie Ticket Booking Platform...');

  // 1. Clean existing records (optional cascade)
  await prisma.ticket.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.bookingAddon.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.showtimeSeat.deleteMany();
  await prisma.showtime.deleteMany();
  await prisma.seat.deleteMany();
  await prisma.screen.deleteMany();
  await prisma.cinema.deleteMany();
  await prisma.movie.deleteMany();
  await prisma.addon.deleteMany();
  await prisma.user.deleteMany();

  // 2. Users (Admin, VIP Patron & Customer)
  const adminPasswordHash = await bcrypt.hash('admin123', 10);
  const vipPasswordHash = await bcrypt.hash('vip123', 10);
  const userPasswordHash = await bcrypt.hash('user123', 10);

  const admin = await prisma.user.create({
    data: {
      email: 'admin@cinebook.com',
      passwordHash: adminPasswordHash,
      name: 'Cinema Admin',
      phone: '+91 9876543210',
      role: UserRole.ADMIN,
    },
  });

  const vipUser = await prisma.user.create({
    data: {
      email: 'vip@cinebook.com',
      passwordHash: vipPasswordHash,
      name: 'Alexander Vance',
      phone: '+91 9123456780',
      role: UserRole.CUSTOMER,
    },
  });

  const demoUser = await prisma.user.create({
    data: {
      email: 'alex@example.com',
      passwordHash: userPasswordHash,
      name: 'Alex Johnson',
      phone: '+91 9876543211',
      role: UserRole.CUSTOMER,
    },
  });

  console.log('👤 Created Admin, VIP Patron & Demo Customer accounts');

  // 3. Concessions & Addons
  const addons = await Promise.all([
    prisma.addon.create({
      data: {
        name: 'Caramel Popcorn (Large)',
        description: 'Warm, crispy gourmet popcorn tossed in sweet buttery caramel.',
        category: 'POPCORN',
        price: 260,
        imageUrl: 'https://images.unsplash.com/photo-1585647347483-22b66260dfff?w=500&q=80',
      },
    }),
    prisma.addon.create({
      data: {
        name: 'Salted Butter Popcorn (Regular)',
        description: 'Classic cinema popcorn with melted golden butter.',
        category: 'POPCORN',
        price: 200,
        imageUrl: 'https://images.unsplash.com/photo-1578849278619-e73505e9610f?w=500&q=80',
      },
    }),
    prisma.addon.create({
      data: {
        name: 'Crispy Cheese Nachos with Jalapeños',
        description: 'Tortilla chips served with warm melted cheddar dip and spicy sliced jalapeños.',
        category: 'SNACKS',
        price: 220,
        imageUrl: 'https://images.unsplash.com/photo-1513456852971-30c0b8199d4d?w=500&q=80',
      },
    }),
    prisma.addon.create({
      data: {
        name: 'Chilled Pepsi Zero (600ml)',
        description: 'Ice-cold refreshing carbonated soft drink.',
        category: 'BEVERAGES',
        price: 140,
        imageUrl: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=500&q=80',
      },
    }),
    prisma.addon.create({
      data: {
        name: 'Blockbuster Couple Combo',
        description: '1 Large Tub Caramel Popcorn + 2 Large Sodas + Nachos with Dip.',
        category: 'COMBOS',
        price: 580,
        imageUrl: 'https://images.unsplash.com/photo-1505686994434-e3cc5abf1330?w=500&q=80',
      },
    }),
  ]);

  console.log(`🍿 Created ${addons.length} Food & Beverage items`);

  // 4. Movies
  const movies = await Promise.all([
    prisma.movie.create({
      data: {
        title: 'Dune: Part Two',
        slug: 'dune-part-two',
        synopsis:
          'Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators who destroyed his family. Facing a choice between the love of his life and the fate of the universe, he endeavors to prevent a terrible future.',
        durationMins: 166,
        ageRating: AgeRating.UA,
        language: 'English',
        releaseDate: new Date('2026-03-01'),
        posterUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=800&q=80',
        backdropUrl: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=1600&q=80',
        trailerUrl: 'https://www.youtube.com/watch?v=Way9Dexny3w',
        genres: ['Sci-Fi', 'Adventure', 'Action'],
        director: 'Denis Villeneuve',
        rating: 8.9,
        status: MovieStatus.NOW_SHOWING,
        cast: [
          { name: 'Timothée Chalamet', role: 'Paul Atreides' },
          { name: 'Zendaya', role: 'Chani' },
          { name: 'Rebecca Ferguson', role: 'Lady Jessica' },
          { name: 'Austin Butler', role: 'Feyd-Rautha' },
        ],
      },
    }),
    prisma.movie.create({
      data: {
        title: 'Oppenheimer',
        slug: 'oppenheimer',
        synopsis:
          'The story of American scientist J. Robert Oppenheimer and his role in the development of the atomic bomb during World War II, exploring the moral and scientific dilemmas of the Manhattan Project.',
        durationMins: 180,
        ageRating: AgeRating.A,
        language: 'English',
        releaseDate: new Date('2026-07-21'),
        posterUrl: 'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=800&q=80',
        backdropUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=1600&q=80',
        trailerUrl: 'https://www.youtube.com/watch?v=uYPbbksJxIg',
        genres: ['Biography', 'Drama', 'History'],
        director: 'Christopher Nolan',
        rating: 8.9,
        status: MovieStatus.NOW_SHOWING,
        cast: [
          { name: 'Cillian Murphy', role: 'J. Robert Oppenheimer' },
          { name: 'Emily Blunt', role: 'Katherine Oppenheimer' },
          { name: 'Robert Downey Jr.', role: 'Lewis Strauss' },
        ],
      },
    }),
    prisma.movie.create({
      data: {
        title: 'Cyber City 2099',
        slug: 'cyber-city-2099',
        synopsis:
          'In a neon-drenched metropolis controlled by rogue artificial intelligence, a veteran synthetic detective uncovers a conspiracy that threatens the boundary between human consciousness and silicon.',
        durationMins: 142,
        ageRating: AgeRating.UA,
        language: 'English',
        releaseDate: new Date('2026-08-15'),
        posterUrl: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&q=80',
        backdropUrl: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=1600&q=80',
        trailerUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        genres: ['Action', 'Cyberpunk', 'Thriller'],
        director: 'Alex Garland',
        rating: 8.4,
        status: MovieStatus.NOW_SHOWING,
        cast: [
          { name: 'Keanu Reeves', role: 'Detective Vance' },
          { name: 'Ana de Armas', role: 'Aria-7' },
        ],
      },
    }),
    prisma.movie.create({
      data: {
        title: 'Avatar: Fire and Ash',
        slug: 'avatar-fire-and-ash',
        synopsis:
          'Jake Sully and Neytiri journey to unexplored volcanic biomes of Pandora, confronting an aggressive Na\'vi Ash tribe while the RDA prepares its final planetary invasion armada.',
        durationMins: 190,
        ageRating: AgeRating.UA,
        language: 'English',
        releaseDate: new Date('2026-12-18'),
        posterUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&q=80',
        backdropUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=1600&q=80',
        genres: ['Sci-Fi', 'Fantasy', 'Action'],
        director: 'James Cameron',
        rating: 9.1,
        status: MovieStatus.COMING_SOON,
      },
    }),
  ]);

  console.log(`🎬 Created ${movies.length} Movies`);

  // 5. Cinemas & Screens
  const cinema1 = await prisma.cinema.create({
    data: {
      name: 'Cinebook IMAX Grand Multiplex',
      slug: 'cinebook-imax-mumbai',
      city: 'Mumbai',
      address: 'Phoenix Palladium Mall, Lower Parel, Mumbai, Maharashtra 400013',
      latitude: 18.9934,
      longitude: 72.8256,
      amenities: ['IMAX Laser', 'Dolby Atmos 64-Channel', 'VIP Lounge', 'Gourmet Dining', 'Valet Parking'],
    },
  });

  const cinema2 = await prisma.cinema.create({
    data: {
      name: 'Cinebook Director\'s Cut',
      slug: 'cinebook-directors-cut-delhi',
      city: 'Delhi',
      address: 'Ambience Mall, Vasant Kunj, New Delhi, Delhi 110070',
      latitude: 28.5412,
      longitude: 77.1558,
      amenities: ['Full Recliner Seating', 'In-Seat Butler Service', 'Dolby Atmos', 'Cafe & Bar'],
    },
  });

  const cinema3 = await prisma.cinema.create({
    data: {
      name: 'Cinebook Sapphire',
      slug: 'cinebook-sapphire-ahmedabad',
      city: 'Ahmedabad',
      address: 'Alpha One Mall, Vastrapur, Ahmedabad, Gujarat 380015',
      latitude: 23.0396,
      longitude: 72.5306,
      amenities: ['Dolby Atmos', 'Premium Recliners', 'Cafeteria'],
    },
  });

  const cinema4 = await prisma.cinema.create({
    data: {
      name: 'Cinebook Crystal',
      slug: 'cinebook-crystal-rajkot',
      city: 'Rajkot',
      address: 'Crystal Mall, Kalawad Road, Rajkot, Gujarat 360005',
      latitude: 22.2871,
      longitude: 70.7686,
      amenities: ['Dolby 7.1', 'Food Court', 'Wheelchair Access'],
    },
  });

  console.log('🏛️ Created Multiplex Cinemas in Mumbai, Delhi, Ahmedabad & Rajkot');

  // 6. Screens & Seat Layouts
  const alphabet = 'ABCDEFGHIJ'; // 10 rows (A-J)
  const cols = 14; // 14 seats per row

  async function createScreenWithSeats(
    cinemaId: string,
    name: string,
    format: ScreenFormat,
    vipRows: string[],
    premRows: string[],
    reclRows: string[],
  ) {
    const screen = await prisma.screen.create({
      data: {
        cinemaId,
        name,
        format,
        totalRows: 10,
        totalCols: cols,
        totalSeats: 10 * cols,
      },
    });

    const seatData: any[] = [];
    for (let r = 0; r < 10; r++) {
      const rowName = alphabet[r];
      let type: SeatType = SeatType.REGULAR;

      if (reclRows.includes(rowName)) type = SeatType.RECLINER;
      else if (vipRows.includes(rowName)) type = SeatType.VIP;
      else if (premRows.includes(rowName)) type = SeatType.PREMIUM;

      for (let c = 1; c <= cols; c++) {
        seatData.push({
          screenId: screen.id,
          rowName,
          seatNumber: c,
          seatLabel: `${rowName}${c}`,
          seatType: type,
          rowIndex: r,
          colIndex: c - 1,
          isAisle: c === 4 || c === 11,
          isActive: true,
        });
      }
    }

    await prisma.seat.createMany({ data: seatData });
    return screen;
  }

  const screen1 = await createScreenWithSeats(
    cinema1.id,
    'Audi 1 - IMAX Laser 3D',
    ScreenFormat.IMAX_3D,
    ['I', 'J'],
    ['E', 'F', 'G', 'H'],
    ['A', 'B'],
  );

  const screen2 = await createScreenWithSeats(
    cinema1.id,
    'Audi 2 - Dolby Atmos',
    ScreenFormat.DOLBY_ATMOS,
    ['H', 'I'],
    ['D', 'E', 'F', 'G'],
    ['A'],
  );

  const screen3 = await createScreenWithSeats(
    cinema2.id,
    'Screen 1 - Royal Luxe',
    ScreenFormat.STANDARD_2D,
    ['G', 'H'],
    ['C', 'D', 'E', 'F'],
    ['A', 'B'],
  );

  const screen4 = await createScreenWithSeats(
    cinema3.id,
    'Screen 1 - Signature',
    ScreenFormat.STANDARD_2D,
    ['I', 'J'],
    ['E', 'F', 'G', 'H'],
    ['A', 'B'],
  );

  const screen5 = await createScreenWithSeats(
    cinema4.id,
    'Audi A - Gold',
    ScreenFormat.DOLBY_ATMOS,
    ['H', 'I', 'J'],
    ['E', 'F', 'G'],
    ['A'],
  );

  console.log('📺 Created Screens with physical tiered seats & aisle configurations');

  // 7. Showtimes & Showtime Seats
  const today = new Date();
  const showTimesConfig = [
    { hours: 10, mins: 30, screen: screen1, movie: movies[0], reg: 250, prem: 400, vip: 600, recl: 850 },
    { hours: 14, mins: 45, screen: screen1, movie: movies[0], reg: 280, prem: 450, vip: 650, recl: 900 },
    { hours: 19, mins: 15, screen: screen1, movie: movies[0], reg: 320, prem: 500, vip: 750, recl: 1000 },
    { hours: 11, mins: 0, screen: screen2, movie: movies[1], reg: 200, prem: 320, vip: 480, recl: 700 },
    { hours: 16, mins: 30, screen: screen2, movie: movies[1], reg: 220, prem: 350, vip: 520, recl: 750 },
    { hours: 20, mins: 45, screen: screen2, movie: movies[2], reg: 200, prem: 300, vip: 450, recl: 650 },
    { hours: 15, mins: 0, screen: screen3, movie: movies[0], reg: 260, prem: 400, vip: 580, recl: 800 },
    { hours: 19, mins: 30, screen: screen3, movie: movies[2], reg: 240, prem: 380, vip: 550, recl: 750 },
    { hours: 13, mins: 15, screen: screen4, movie: movies[1], reg: 210, prem: 330, vip: 490, recl: 710 },
    { hours: 18, mins: 45, screen: screen4, movie: movies[0], reg: 250, prem: 390, vip: 560, recl: 790 },
    { hours: 12, mins: 30, screen: screen5, movie: movies[3], reg: 180, prem: 280, vip: 420, recl: 620 },
    { hours: 17, mins: 0, screen: screen5, movie: movies[2], reg: 190, prem: 290, vip: 440, recl: 640 },
  ];

  for (const conf of showTimesConfig) {
    const start = new Date(today);
    start.setHours(conf.hours, conf.mins, 0, 0);

    const end = new Date(start.getTime() + (conf.movie.durationMins + 25) * 60 * 1000);

    const showtime = await prisma.showtime.create({
      data: {
        movieId: conf.movie.id,
        screenId: conf.screen.id,
        startTime: start,
        endTime: end,
        regularPrice: conf.reg,
        premiumPrice: conf.prem,
        vipPrice: conf.vip,
        reclinerPrice: conf.recl,
      },
    });

    // Populate all seats for this showtime
    const allScreenSeats = await prisma.seat.findMany({
      where: { screenId: conf.screen.id },
    });

    const showtimeSeats = allScreenSeats.map((seat) => {
      let price = conf.reg;
      if (seat.seatType === SeatType.RECLINER) price = conf.recl;
      else if (seat.seatType === SeatType.VIP) price = conf.vip;
      else if (seat.seatType === SeatType.PREMIUM) price = conf.prem;

      return {
        showtimeId: showtime.id,
        seatId: seat.id,
        price,
        status: 'AVAILABLE' as const,
      };
    });

    await prisma.showtimeSeat.createMany({ data: showtimeSeats });
  }

  console.log(`🕒 Generated ${showTimesConfig.length} Showtimes with live seat booking matrix`);
  console.log('✅ Database seeded successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
