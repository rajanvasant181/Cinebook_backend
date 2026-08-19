# 🎬 Cinebook Backend - NestJS API & MySQL Engine

Production-grade NestJS REST API server powering the Cinebook Movie Ticket Booking Platform with **MySQL 8.0+** and **Prisma ORM**.

---

## 🏗️ Architecture & Modules

The backend is structured into domain-driven modules inside `src/`:

```
backend/src/
├── common/             # Interceptors, guards (JWT, RBAC Roles), decorators (@CurrentUser, @Roles)
├── prisma/             # Prisma client service connection manager
├── auth/               # User registration, login, JWT token issuance, bcrypt hashing
├── movies/             # Movie catalog CRUD, filtering by city, status, and genres
├── cinemas/            # Multiplex & theater branch management
├── screens/            # Auditorium creator with automated seat matrix generation
├── showtimes/          # Showtime scheduler with conflict detection & tiered pricing
├── seat-engine/        # 10-minute atomic seat locking & automated cleanup cron
├── bookings/           # Order creation, fees calculation (convenience fee + 18% GST), cancellation
├── payments/           # Modular payment processing with test success/failure simulator
├── tickets/            # Cryptographically signed QR code generator (HMAC-SHA256) & gate check-in
├── addons/             # Concessions F&B snacks management (Popcorn, drinks, combos)
└── admin-analytics/    # Box office gross revenue, tickets sold, and occupancy metrics
```

---

## ⚙️ Environment Configuration

Create a `.env` file in the `backend/` directory:

```env
# Database Connection (MySQL)
DATABASE_URL="mysql://root:password@localhost:3306/movie_ticket_db"

# JWT Authentication Secret & Expiration
JWT_SECRET="your-super-secret-jwt-key-here"
JWT_EXPIRES_IN="7d"

# Server Port
PORT=3001
```

---

## 🚀 Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Database Migrations & Prisma Generation
```bash
# Push migrations to MySQL
npx prisma migrate dev --name initial_migrate

# Generate Prisma Client
npx prisma generate
```

### 3. Seed Database
Pre-populate the database with blockbusters, multiplexes, auditoriums, 420+ tiered physical seats, showtimes, and demo accounts:
```bash
npm run seed
```

### 4. Run the Development Server
```bash
npm run start:dev
```
*API endpoints will be live at: `http://localhost:3001/api`*

---

## 🧪 Concurrency & Race-Condition Prevention

To guarantee **zero double-bookings** during high-traffic blockbuster premieres:
1. **Atomic State Transitions**: `SeatEngineService` holds seats conditionally inside transactions:
   ```sql
   UPDATE showtime_seats 
   SET status = 'HELD', held_by_user_id = :userId, held_until = :expiry 
   WHERE id IN (:seatIds) AND (status = 'AVAILABLE' OR (status = 'HELD' AND held_until < NOW()));
   ```
2. **Automated Background Release Cron**: Uses `@Cron(CronExpression.EVERY_MINUTE)` to sweep expired holds back to `AVAILABLE`.
3. **Cryptographic QR Validation**: Tickets encode an HMAC signature (`sha256(ticketCode + secret + seatLabel)`) preventing ticket forgery.

---

## 🔑 Default Seed Accounts

- **Admin**: `admin@cinebook.com` / `admin123`
- **VIP Patron**: `vip@cinebook.com` / `vip123`
- **Customer**: `alex@example.com` / `user123`
