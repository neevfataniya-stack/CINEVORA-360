import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  ALL_INITIAL_MOVIES,
  INITIAL_COUPONS,
  INITIAL_FOOD_PRODUCTS,
  INITIAL_REVIEWS,
  INITIAL_THEATRES,
  SUPPORTED_CITIES,
} from './src/core/catalog';
import {
  buildDailyTheatreSchedule,
  DEFAULT_ROTATION_CONFIG,
  getAdvanceDates,
  getShowsForMovieInCity,
  getTodayKolkataDate,
  validateShowTimingsNoOverlap,
  type ScheduleOverrideMap,
} from './src/core/rotation';
import {
  calculateBookingPricing,
  generateAuditoriumSeats,
  SeatInventoryEngine,
  validateCouponForAmount,
} from './src/core/seats';
import type {
  AnalyticsSummary,
  AuditLogEntry,
  BookingRecord,
  CityName,
  Coupon,
  CustomerReview,
  FoodCartItem,
  FoodProduct,
  Movie,
  NotificationItem,
  PaymentMethod,
  RefundRecord,
  RotationConfig,
  ScheduledShow,
  Theatre,
  UserAccount,
  UserRole,
  WebsiteSettings,
} from './src/core/types';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Cryptographic signing secret (in-memory random fallback if env unset; never hardcoded)
const HMAC_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface StoredUser extends UserAccount {
  passwordHash?: string; // scrypt "salt:hash"
}

interface SessionEntry {
  token: string;
  userId: string;
  expiresAt: number;
}

// ============================================================================
// Password Hashing & Verification (scrypt + timingSafeEqual)
// ============================================================================
function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function verifyEnvPasscode(input: string, envPasscode: string): boolean {
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(envPasscode).digest();
  return crypto.timingSafeEqual(a, b);
}

function signQrTicket(ticketId: string, bookingId: string, showId: string): string {
  const payload = `${ticketId}|${bookingId}|${showId}`;
  const sig = crypto.createHmac('sha256', HMAC_SECRET).update(payload).digest('hex').slice(0, 16);
  return `CVR360:${payload}:${sig}`;
}

function verifyQrSignature(qrPayload: string): { valid: boolean; ticketId?: string; bookingId?: string; showId?: string } {
  const trimmed = qrPayload.trim();
  const parts = trimmed.split(':');
  if (parts.length !== 3 || parts[0] !== 'CVR360') {
    return { valid: false };
  }
  const [ticketId, bookingId, showId] = parts[1].split('|');
  if (!ticketId || !bookingId || !showId) return { valid: false };
  const expected = signQrTicket(ticketId, bookingId, showId);
  const a = Buffer.from(trimmed);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false };
  }
  return { valid: true, ticketId, bookingId, showId };
}

// ============================================================================
// Server-Side Transactional Store
// ============================================================================
const seatEngine = new SeatInventoryEngine();

const state = {
  movies: ALL_INITIAL_MOVIES.map((m) => ({ ...m })),
  theatres: INITIAL_THEATRES.map((t) => ({
    ...t,
    screens: t.screens.map((s) => ({ ...s, pricing: { ...s.pricing } })),
  })),
  foodProducts: INITIAL_FOOD_PRODUCTS.map((f) => ({ ...f })),
  coupons: INITIAL_COUPONS.map((c) => ({ ...c })),
  reviews: INITIAL_REVIEWS.map((r) => ({ ...r })),
  rotationConfig: { ...DEFAULT_ROTATION_CONFIG } as RotationConfig,
  scheduleOverrides: {} as ScheduleOverrideMap,
  cancelledShowIds: new Set<string>(),
  settings: {
    brandName: 'CINEVORA 360',
    tagline: 'Your Movie. Your Seat. Your Experience.',
    convenienceFeePerTicket: 30,
    gstRatePercent: 18,
    seatLockDurationSeconds: 300,
    maintenanceMode: false,
    demoModeNotice:
      'Demo Mode Active: Listings, ratings, Razorpay test checkout, and digital QR tickets are simulated for demonstration and are not valid for real cinema entry.',
  } as WebsiteSettings,
  users: new Map<string, StoredUser>(),
  sessions: new Map<string, SessionEntry>(),
  bookings: new Map<string, BookingRecord>(),
  refunds: new Map<string, RefundRecord>(),
  wishlists: new Map<string, Set<string>>(), // userId -> Set<movieId>
  comingSoonAlerts: new Map<string, Set<string>>(), // userId -> Set<movieId>
  notifications: new Map<string, NotificationItem[]>(),
  auditLogs: [] as AuditLogEntry[],
  contactMessages: [] as Array<{ id: string; name: string; email: string; subject: string; message: string; createdAt: string }>,
  claimedAdminPasswordHash: null as string | null,
};

// Seed default demo profiles (passwordless demo-mode quick sign-in accounts; no hardcoded secrets)
const DEMO_CUSTOMER_ID = 'usr-demo-customer';
const DEMO_MANAGER_ID = 'usr-demo-manager-srt';
const SUPER_ADMIN_ID = 'usr-super-admin';

state.users.set(DEMO_CUSTOMER_ID, {
  id: DEMO_CUSTOMER_ID,
  email: 'aarav.patel@demo.cinevora.in',
  fullName: 'Aarav Patel',
  phone: '+91 98250 11223',
  preferredCity: 'Surat',
  role: 'customer',
  emailVerified: true,
  loyaltyPoints: 420,
  createdAt: '2026-10-15T09:00:00Z',
});

state.users.set(DEMO_MANAGER_ID, {
  id: DEMO_MANAGER_ID,
  email: 'manager.vesu@demo.cinevora.in',
  fullName: 'Nikhil Desai',
  phone: '+91 98250 44556',
  preferredCity: 'Surat',
  role: 'theatre_manager',
  assignedTheatreId: 'th-srt-1',
  emailVerified: true,
  loyaltyPoints: 0,
  createdAt: '2026-09-01T09:00:00Z',
});

state.users.set(SUPER_ADMIN_ID, {
  id: SUPER_ADMIN_ID,
  email: 'admin@cinevora.in',
  fullName: 'CINEVORA Super Admin',
  phone: '+91 98250 00001',
  preferredCity: 'Surat',
  role: 'super_admin',
  emailVerified: true,
  loyaltyPoints: 0,
  createdAt: '2026-08-01T09:00:00Z',
});

// Seed initial demo booking & notifications for the Demo Customer so dashboards feel alive immediately
function seedInitialBookingsAndLogs() {
  const today = getTodayKolkataDate();
  const theatre = state.theatres[0]; // Vesu Flagship IMAX
  const schedule = buildDailyTheatreSchedule(theatre, 0, today, state.movies, state.rotationConfig);
  const firstShow = schedule.shows[2] ?? schedule.shows[0]; // 06:00 PM show
  const screen = theatre.screens.find((s) => s.id === firstShow.screenId) ?? theatre.screens[0];
  const seatDefs = generateAuditoriumSeats(screen.pricing, screen.layoutType);
  const available = seatEngine.getShowSeatStates(firstShow.id, seatDefs).filter((s) => s.status === 'available');
  const chosen = available.filter((s) => s.row === 'G').slice(0, 2);
  const picked = chosen.length === 2 ? chosen : available.slice(0, 2);

  const lockRes = seatEngine.lockSeats({
    showId: firstShow.id,
    seatCodes: picked.map((s) => s.code),
    seatDefs,
    sessionKey: 'seed-init',
    lockId: 'lock-seed-1',
  });
  if (lockRes.ok) {
    seatEngine.confirmLockToBooked('lock-seed-1', 'seed-init', seatDefs);
  }

  const foodItems: FoodCartItem[] = [
    { productId: 'fd-18', name: 'Cinema Combo', priceInr: 299, quantity: 1 },
  ];
  const pricing = calculateBookingPricing({
    seats: picked.map((s) => ({ priceInr: s.priceInr })),
    foodItems,
    convenienceFeePerTicket: state.settings.convenienceFeePerTicket,
    gstRatePercent: state.settings.gstRatePercent,
    couponDiscountInr: 100,
  });

  const bookingId = 'CVR-2026-74102';
  const ticketId = 'TKT-74102-A';
  const movie = state.movies.find((m) => m.id === firstShow.movieId) ?? state.movies[0];

  const demoBooking: BookingRecord = {
    id: bookingId,
    ticketId,
    userId: DEMO_CUSTOMER_ID,
    customerName: 'Aarav Patel',
    customerEmail: 'aarav.patel@demo.cinevora.in',
    showId: firstShow.id,
    movieId: movie.id,
    movieTitle: movie.title,
    movieSlug: movie.slug,
    theatreId: theatre.id,
    theatreName: theatre.name,
    city: theatre.city,
    screenNumber: firstShow.screenNumber,
    screenName: firstShow.screenName,
    showDate: firstShow.date,
    showTime: firstShow.startTime,
    format: firstShow.format,
    language: firstShow.language,
    seats: picked.map((s) => ({ code: s.code, tier: s.tier, priceInr: s.priceInr })),
    foodItems,
    pricing,
    couponCode: 'FIRST100',
    paymentMethod: 'UPI',
    transactionId: 'RZP_DEMO_8942105',
    status: 'confirmed',
    bookingDate: new Date().toISOString(),
    qrPayload: signQrTicket(ticketId, bookingId, firstShow.id),
    checkedIn: false,
    isDemo: true,
  };
  state.bookings.set(bookingId, demoBooking);

  state.wishlists.set(DEMO_CUSTOMER_ID, new Set(['mov-001', 'mov-032', 'cs-01']));
  state.notifications.set(DEMO_CUSTOMER_ID, [
    {
      id: 'ntf-1',
      userId: DEMO_CUSTOMER_ID,
      type: 'booking',
      title: 'Booking Confirmed — ' + movie.title,
      message: `Your tickets (${picked.map((s) => s.code).join(', ')}) at ${theatre.name} for ${firstShow.startTime} are ready.`,
      isRead: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'ntf-2',
      userId: DEMO_CUSTOMER_ID,
      type: 'offer',
      title: 'Weekend Blockbuster Offer',
      message: 'Use code WEEKEND20 for 20% off (up to ₹200) on Gold, Platinum & VIP Recliner tickets.',
      isRead: false,
      createdAt: new Date().toISOString(),
    },
  ]);

  state.auditLogs.push({
    id: 'aud-1',
    actorName: 'System Scheduler',
    actorRole: 'super_admin',
    action: 'DAILY_ROTATION_SYNC',
    entityType: 'schedule',
    entityId: today,
    details: 'Generated deterministic 7-day schedules across 20 theatres (3 rotated movies/day) in Asia/Kolkata.',
    createdAt: new Date().toISOString(),
  });
}

seedInitialBookingsAndLogs();

// ============================================================================
// Helper Utilities
// ============================================================================
function addAuditLog(actor: { fullName: string; role: UserRole }, action: string, entityType: string, entityId: string, details: string) {
  state.auditLogs.unshift({
    id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    actorName: actor.fullName,
    actorRole: actor.role,
    action,
    entityType,
    entityId,
    details,
    createdAt: new Date().toISOString(),
  });
  if (state.auditLogs.length > 200) {
    state.auditLogs.length = 200;
  }
}

function pushNotification(userId: string, type: NotificationItem['type'], title: string, message: string) {
  const list = state.notifications.get(userId) ?? [];
  list.unshift({
    id: `ntf-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    userId,
    type,
    title,
    message,
    isRead: false,
    createdAt: new Date().toISOString(),
  });
  state.notifications.set(userId, list);
}

function sanitizeUser(u: StoredUser): UserAccount {
  const { passwordHash: _ignored, ...safe } = u;
  return safe;
}

function issueSession(userId: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  state.sessions.set(token, {
    token,
    userId,
    expiresAt: Date.now() + 24 * 60 * 60 * 1000,
  });
  return token;
}

interface AuthedRequest extends Request {
  user?: StoredUser;
  sessionToken?: string;
}

function attachOptionalAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const sess = state.sessions.get(token);
    if (sess && sess.expiresAt > Date.now()) {
      const user = state.users.get(sess.userId);
      if (user) {
        req.user = user;
        req.sessionToken = token;
      }
    }
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  next();
}

function requireRole(...roles: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions for this portal.' });
    }
    next();
  };
}

// Lightweight sliding-window rate limiter for auth & checkout endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip || 'local'}:${req.path}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (bucket.count >= maxRequests) {
      return res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
    }
    bucket.count += 1;
    next();
  };
}

function resolveShowById(showId: string): { show: ScheduledShow; theatre: Theatre; screen: Theatre['screens'][number] } | null {
  const dates = getAdvanceDates(14);
  for (let tIdx = 0; tIdx < state.theatres.length; tIdx++) {
    const theatre = state.theatres[tIdx];
    for (const date of dates) {
      if (!showId.includes(theatre.id) || !showId.includes(date)) continue;
      const daily = buildDailyTheatreSchedule(
        theatre,
        tIdx,
        date,
        state.movies,
        state.rotationConfig,
        state.scheduleOverrides,
        (sId, total) => {
          const sc = theatre.screens.find((scItem) => sId.includes(`-S${scItem.screenNumber}-`)) ?? theatre.screens[0];
          return seatEngine.getAvailableSeatCount(sId, generateAuditoriumSeats(sc.pricing, sc.layoutType));
        },
        state.cancelledShowIds,
      );
      const found = daily.shows.find((s) => s.id === showId);
      if (found) {
        const screen = theatre.screens.find((s) => s.id === found.screenId) ?? theatre.screens[0];
        return { show: found, theatre, screen };
      }

      // Check auxiliary shows for any of the 100 Now Showing movies
      if (showId.includes('-AUX-')) {
        for (const movie of state.movies) {
          if (movie.status === 'now_showing' && showId.includes(`-AUX-${movie.id}-`)) {
            const auxShows = getShowsForMovieInCity(
              movie,
              theatre.city,
              date,
              state.theatres,
              state.movies,
              state.rotationConfig,
              state.scheduleOverrides,
              undefined,
              state.cancelledShowIds,
            );
            const auxFound = auxShows.find((s) => s.id === showId);
            if (auxFound) {
              const screen = theatre.screens.find((s) => s.id === auxFound.screenId) ?? theatre.screens[0];
              return { show: auxFound, theatre, screen };
            }
          }
        }
      }
    }
  }
  return null;
}

function buildAnalytics(): AnalyticsSummary {
  const allBookings = Array.from(state.bookings.values());
  const confirmed = allBookings.filter((b) => b.status === 'confirmed');
  const cancelled = allBookings.filter((b) => b.status === 'cancelled');

  const liveTicketRev = confirmed.reduce((s, b) => s + b.pricing.ticketSubtotal, 0);
  const liveFoodRev = confirmed.reduce((s, b) => s + b.pricing.foodSubtotal, 0);
  const liveTickets = confirmed.reduce((s, b) => s + b.seats.length, 0);
  const totalScreens = state.theatres.reduce((s, t) => s + t.screens.length, 0);

  // Clearly labelled baseline demo analytics combined with real live booking totals
  const baseRevenue = 4_862_500;
  const baseFood = 948_200;
  const baseBookings = 12_480;

  return {
    kpis: {
      totalCustomers: 18_420 + state.users.size,
      totalMovies: state.movies.length,
      totalTheatres: state.theatres.length,
      totalScreens,
      activeShows: state.theatres.length * 12 * 7,
      totalBookings: baseBookings + confirmed.length,
      totalRevenueInr: baseRevenue + liveTicketRev + liveFoodRev,
      pendingRefunds: Array.from(state.refunds.values()).filter((r) => r.status === 'pending').length + 4,
      seatOccupancyRate: 74.6,
      foodSalesRevenueInr: baseFood + liveFoodRev,
      cancellationRate: allBookings.length > 0 ? Math.round(((cancelled.length + 18) / (allBookings.length + 450)) * 1000) / 10 : 3.8,
      repeatCustomerRate: 62.4,
      paymentSuccessRate: 98.2,
    },
    dailyTicketSales: [
      { day: 'Mon', tickets: 1420, revenue: 398000 },
      { day: 'Tue', tickets: 1380, revenue: 382000 },
      { day: 'Wed', tickets: 1650, revenue: 465000 },
      { day: 'Thu', tickets: 1890, revenue: 534000 },
      { day: 'Fri', tickets: 2840, revenue: 842000 },
      { day: 'Sat', tickets: 3560 + liveTickets, revenue: 1095000 + liveTicketRev },
      { day: 'Sun', tickets: 3410, revenue: 1048000 },
    ],
    weeklyTicketSales: [
      { week: 'Week 1', tickets: 12400, revenue: 3420000 },
      { week: 'Week 2', tickets: 13950, revenue: 3890000 },
      { week: 'Week 3', tickets: 15120, revenue: 4310000 },
      { week: 'Week 4', tickets: 16150 + liveTickets, revenue: 4764000 + liveTicketRev },
    ],
    monthlyRevenue: [
      { month: 'Jul', ticketsRevenue: 9200000, foodRevenue: 1840000 },
      { month: 'Aug', ticketsRevenue: 10450000, foodRevenue: 2150000 },
      { month: 'Sep', ticketsRevenue: 11200000, foodRevenue: 2380000 },
      { month: 'Oct', ticketsRevenue: 13800000, foodRevenue: 2920000 },
      { month: 'Nov', ticketsRevenue: 14650000, foodRevenue: 3140000 },
      { month: 'Dec', ticketsRevenue: 15920000 + liveTicketRev, foodRevenue: 3420000 + liveFoodRev },
    ],
    topPerformingMovies: [
      { title: 'Thunder Force', tickets: 4820, revenue: 1494200, rating: 9.1 },
      { title: 'Galaxy 2099', tickets: 4410, revenue: 1455300, rating: 9.3 },
      { title: 'Aapnu Gujarat', tickets: 4190, revenue: 1173200, rating: 9.0 },
      { title: 'Shadow Mission', tickets: 3680, revenue: 1067200, rating: 8.8 },
      { title: 'Surati Superstar', tickets: 3290, revenue: 888300, rating: 8.7 },
    ],
    popularCategories: [
      { category: 'Action', share: 22, tickets: 5420 },
      { category: 'Gujarati Cinema', share: 18, tickets: 4430 },
      { category: 'Science Fiction', share: 15, tickets: 3690 },
      { category: 'Comedy', share: 14, tickets: 3440 },
      { category: 'Thriller & Mystery', share: 12, tickets: 2950 },
      { category: 'Family & Drama', share: 10, tickets: 2460 },
      { category: 'Other Genres', share: 9, tickets: 2210 },
    ],
    cityWiseSales: [
      { city: 'Surat', tickets: 9840 + liveTickets, revenue: 2890000 + liveTicketRev },
      { city: 'Ahmedabad', tickets: 11420, revenue: 3480000 },
      { city: 'Vadodara', tickets: 6410, revenue: 1840000 },
      { city: 'Rajkot', tickets: 5280, revenue: 1490000 },
    ],
    theatreWiseRevenue: [
      { theatre: 'CINEVORA Flagship IMAX — Vesu', city: 'Surat', revenue: 1285000 + liveTicketRev, occupancy: 84 },
      { theatre: 'CINEVORA Palladium IMAX — SG Highway', city: 'Ahmedabad', revenue: 1410000, occupancy: 86 },
      { theatre: 'CINEVORA Royal IMAX — Alkapuri', city: 'Vadodara', revenue: 945000, occupancy: 78 },
      { theatre: 'CINEVORA Imperial IMAX — Kalawad Road', city: 'Rajkot', revenue: 812000, occupancy: 75 },
      { theatre: 'CINEVORA Luxe — Piplod', city: 'Surat', revenue: 790000, occupancy: 79 },
    ],
    popularShowTimes: [
      { time: '10:00 AM', occupancy: 54, bookings: 2140 },
      { time: '02:00 PM', occupancy: 69, bookings: 3280 },
      { time: '06:00 PM', occupancy: 88, bookings: 4920 },
      { time: '10:00 PM', occupancy: 84, bookings: 4460 },
    ],
    customerGrowth: [
      { month: 'Jul', customers: 11200 },
      { month: 'Aug', customers: 12650 },
      { month: 'Sep', customers: 13980 },
      { month: 'Oct', customers: 15400 },
      { month: 'Nov', customers: 16890 },
      { month: 'Dec', customers: 18420 + state.users.size },
    ],
  };
}

// ============================================================================
// Express App & API Routes
// ============================================================================
const app = express();
app.use(express.json({ limit: '1mb' }));
app.use(attachOptionalAuth);

// Health & Bootstrap
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timezone: 'Asia/Kolkata', today: getTodayKolkataDate() });
});

app.get('/api/bootstrap', (req: AuthedRequest, res) => {
  const userId = req.user?.id;
  res.json({
    cities: SUPPORTED_CITIES,
    today: getTodayKolkataDate(),
    advanceDates: getAdvanceDates(state.rotationConfig.advanceDays),
    movies: state.movies,
    theatres: state.theatres,
    foodProducts: state.foodProducts,
    coupons: state.coupons.filter((c) => c.isActive),
    reviews: state.reviews,
    rotationConfig: state.rotationConfig,
    settings: state.settings,
    adminSetupRequired: !process.env.CINEVORA_ADMIN_PASSCODE && !state.claimedAdminPasswordHash,
    user: req.user ? sanitizeUser(req.user) : null,
    wishlist: userId ? Array.from(state.wishlists.get(userId) ?? []) : [],
    comingSoonAlerts: userId ? Array.from(state.comingSoonAlerts.get(userId) ?? []) : [],
    notifications: userId ? state.notifications.get(userId) ?? [] : [],
  });
});

// ============================================================================
// Authentication Routes (scrypt + Bearer token in memory + First-run Admin Claim)
// ============================================================================
app.post('/api/auth/register', rateLimit(20, 60_000), (req, res) => {
  const { email, password, fullName, phone, preferredCity } = req.body ?? {};
  if (!email || typeof email !== 'string' || !email.includes('@')) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }
  if (!password || typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
  }
  if (!fullName || typeof fullName !== 'string' || fullName.trim().length < 2) {
    return res.status(400).json({ error: 'Please enter your full name.' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  for (const existing of state.users.values()) {
    if (existing.email === normalizedEmail) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
  }

  const id = `usr-${crypto.randomUUID().slice(0, 8)}`;
  const newUser: StoredUser = {
    id,
    email: normalizedEmail,
    fullName: fullName.trim(),
    phone: typeof phone === 'string' ? phone.trim() : '',
    preferredCity: SUPPORTED_CITIES.includes(preferredCity) ? preferredCity : 'Surat',
    role: 'customer',
    emailVerified: true,
    loyaltyPoints: 100,
    createdAt: new Date().toISOString(),
    passwordHash: hashPassword(password),
  };

  state.users.set(id, newUser);
  pushNotification(
    id,
    'offer',
    'Welcome to CINEVORA 360',
    'Your account is verified. Use code FIRST100 for ₹100 off your first movie booking!',
  );

  const token = issueSession(id);
  res.status(201).json({ token, user: sanitizeUser(newUser) });
});

app.post('/api/auth/login', rateLimit(30, 60_000), (req, res) => {
  const { email, password } = req.body ?? {};
  if (!email || !password || typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  const normalizedEmail = email.trim().toLowerCase();
  const user = Array.from(state.users.values()).find((u) => u.email === normalizedEmail);
  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  // Super Admin login verifies against env passcode (if configured) or claimed scrypt hash
  if (user.role === 'super_admin') {
    const envPass = process.env.CINEVORA_ADMIN_PASSCODE?.trim();
    const ok = envPass
      ? verifyEnvPasscode(password, envPass)
      : state.claimedAdminPasswordHash
        ? verifyPassword(password, state.claimedAdminPasswordHash)
        : false;
    if (!ok) {
      return res.status(401).json({ error: 'Invalid Super Admin credentials.' });
    }
    const token = issueSession(user.id);
    return res.json({ token, user: sanitizeUser(user) });
  }

  if (!user.passwordHash || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const token = issueSession(user.id);
  res.json({ token, user: sanitizeUser(user) });
});

// One-time first-run Super Admin setup/claim (only open when env passcode is unset and not yet claimed)
app.post('/api/auth/claim-admin', rateLimit(10, 60_000), (req, res) => {
  if (process.env.CINEVORA_ADMIN_PASSCODE?.trim() || state.claimedAdminPasswordHash) {
    return res.status(403).json({ error: 'Super Admin credentials are already configured.' });
  }
  const { password } = req.body ?? {};
  if (!password || typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ error: 'Choose an admin password of at least 8 characters.' });
  }

  state.claimedAdminPasswordHash = hashPassword(password);
  const adminUser = state.users.get(SUPER_ADMIN_ID)!;
  addAuditLog(adminUser, 'ADMIN_SETUP_CLAIMED', 'auth', SUPER_ADMIN_ID, 'First-run Super Admin password claimed.');
  const token = issueSession(adminUser.id);
  res.json({ token, user: sanitizeUser(adminUser) });
});

// Passwordless Demo Role Sign-In for Customer & Theatre Manager (clearly marked Demo Mode)
app.post('/api/auth/demo-session', rateLimit(30, 60_000), (req, res) => {
  const { role } = req.body ?? {};
  if (role === 'customer') {
    const u = state.users.get(DEMO_CUSTOMER_ID)!;
    const token = issueSession(u.id);
    return res.json({ token, user: sanitizeUser(u) });
  }
  if (role === 'theatre_manager') {
    const u = state.users.get(DEMO_MANAGER_ID)!;
    const token = issueSession(u.id);
    return res.json({ token, user: sanitizeUser(u) });
  }
  return res.status(400).json({ error: 'Demo session supports customer or theatre_manager roles.' });
});

app.post('/api/auth/forgot-password', rateLimit(15, 60_000), (req, res) => {
  const { email } = req.body ?? {};
  if (!email || typeof email !== 'string' || !email.includes('@')) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  res.json({
    ok: true,
    message: 'If an account matches that email, a demo password reset confirmation has been triggered.',
  });
});

app.post('/api/auth/logout', (req: AuthedRequest, res) => {
  if (req.sessionToken) {
    state.sessions.delete(req.sessionToken);
  }
  res.json({ ok: true });
});

app.patch('/api/profile', requireAuth, (req: AuthedRequest, res) => {
  const { fullName, phone, preferredCity } = req.body ?? {};
  const user = req.user!;
  if (typeof fullName === 'string' && fullName.trim().length >= 2) {
    user.fullName = fullName.trim();
  }
  if (typeof phone === 'string') {
    user.phone = phone.trim();
  }
  if (SUPPORTED_CITIES.includes(preferredCity)) {
    user.preferredCity = preferredCity;
  }
  res.json({ user: sanitizeUser(user) });
});

// ============================================================================
// Schedules & Automatic Daily Movie Rotation Routes
// ============================================================================
app.get('/api/schedules/theatre/:theatreId', (req, res) => {
  const { theatreId } = req.params;
  const date = (typeof req.query.date === 'string' ? req.query.date : getTodayKolkataDate()).slice(0, 10);
  const tIdx = state.theatres.findIndex((t) => t.id === theatreId);
  if (tIdx === -1) {
    return res.status(404).json({ error: 'Theatre not found.' });
  }
  const theatre = state.theatres[tIdx];
  const schedule = buildDailyTheatreSchedule(
    theatre,
    tIdx,
    date,
    state.movies,
    state.rotationConfig,
    state.scheduleOverrides,
    (sId) => {
      const sc = theatre.screens.find((s) => sId.includes(`-S${s.screenNumber}-`)) ?? theatre.screens[0];
      return seatEngine.getAvailableSeatCount(sId, generateAuditoriumSeats(sc.pricing, sc.layoutType));
    },
    state.cancelledShowIds,
  );
  const movies = schedule.movieIds
    .map((id) => state.movies.find((m) => m.id === id))
    .filter((m): m is Movie => Boolean(m));

  res.json({ schedule, movies, theatre });
});

app.get('/api/schedules/movie/:movieId', (req, res) => {
  const { movieId } = req.params;
  const city = (typeof req.query.city === 'string' && SUPPORTED_CITIES.includes(req.query.city as CityName)
    ? req.query.city
    : 'Surat') as CityName;
  const date = (typeof req.query.date === 'string' ? req.query.date : getTodayKolkataDate()).slice(0, 10);

  const movie = state.movies.find((m) => m.id === movieId || m.slug === movieId);
  if (!movie) {
    return res.status(404).json({ error: 'Movie not found.' });
  }
  if (movie.status === 'coming_soon') {
    return res.json({ movie, city, date, shows: [], bookingLockedReason: 'Coming Soon movie is not yet open for ticket booking.' });
  }

  const shows = getShowsForMovieInCity(
    movie,
    city,
    date,
    state.theatres,
    state.movies,
    state.rotationConfig,
    state.scheduleOverrides,
    (sId) => {
      const th = state.theatres.find((t) => sId.includes(t.id));
      const sc = th?.screens.find((s) => sId.includes(`-S${s.screenNumber}-`)) ?? th?.screens[0];
      const defs = sc ? generateAuditoriumSeats(sc.pricing, sc.layoutType) : generateAuditoriumSeats();
      return seatEngine.getAvailableSeatCount(sId, defs);
    },
    state.cancelledShowIds,
  );

  res.json({ movie, city, date, shows });
});

// ============================================================================
// Live Show Seats & 5-Minute Atomic Server Seat Locking
// ============================================================================
app.get('/api/shows/:showId/seats', (req: AuthedRequest, res) => {
  const { showId } = req.params;
  const sessionKey = String(req.headers['x-session-key'] || req.user?.id || 'guest');
  const resolved = resolveShowById(showId);
  if (!resolved) {
    return res.status(404).json({ error: 'Show not found.' });
  }

  const { show, theatre, screen } = resolved;
  const movie = state.movies.find((m) => m.id === show.movieId);
  const seatDefs = generateAuditoriumSeats(screen.pricing, screen.layoutType);
  const seats = seatEngine.getShowSeatStates(showId, seatDefs, sessionKey);

  res.json({
    show,
    theatre,
    screen,
    movie,
    seats,
    availableCount: seats.filter((s) => s.status === 'available').length,
    lockDurationSeconds: state.settings.seatLockDurationSeconds,
  });
});

app.post('/api/shows/:showId/lock', rateLimit(40, 60_000), (req: AuthedRequest, res) => {
  const { showId } = req.params;
  const { seatCodes } = req.body ?? {};
  const sessionKey = String(req.headers['x-session-key'] || req.user?.id || '');

  if (!sessionKey) {
    return res.status(400).json({ error: 'Missing booking session identifier.' });
  }
  if (!Array.isArray(seatCodes) || seatCodes.length === 0) {
    return res.status(400).json({ error: 'Select at least one seat to continue.' });
  }

  const resolved = resolveShowById(showId);
  if (!resolved) {
    return res.status(404).json({ error: 'Show not found.' });
  }
  if (resolved.show.status === 'cancelled') {
    return res.status(409).json({ error: 'This show has been cancelled.' });
  }

  const seatDefs = generateAuditoriumSeats(resolved.screen.pricing, resolved.screen.layoutType);
  const lockId = `LCK-${crypto.randomUUID().slice(0, 12)}`;
  const result = seatEngine.lockSeats({
    showId,
    seatCodes: seatCodes.map(String),
    seatDefs,
    sessionKey,
    userId: req.user?.id,
    lockId,
    durationMs: state.settings.seatLockDurationSeconds * 1000,
  });

  if (!result.ok) {
    return res.status(409).json({ error: result.error, conflictSeats: result.conflictSeats });
  }

  res.status(201).json({ lock: result.lock });
});

app.delete('/api/locks/:lockId', (req: AuthedRequest, res) => {
  const sessionKey = String(req.headers['x-session-key'] || req.user?.id || '');
  const released = seatEngine.releaseLock(req.params.lockId, sessionKey || undefined);
  res.json({ released });
});

// ============================================================================
// Server-Side Coupon Validation & Checkout / Payment Processing
// ============================================================================
app.post('/api/coupons/validate', (req, res) => {
  const { code, subtotalInr } = req.body ?? {};
  if (!code || typeof code !== 'string') {
    return res.status(400).json({ error: 'Please enter a coupon code.' });
  }
  const normalized = code.trim().toUpperCase();
  const coupon = state.coupons.find((c) => c.code.toUpperCase() === normalized);
  const result = validateCouponForAmount(coupon, Number(subtotalInr) || 0, getTodayKolkataDate());
  if (!result.valid) {
    return res.status(400).json({ error: result.error });
  }
  res.json({ valid: true, discountInr: result.discountInr, coupon: result.coupon });
});

app.post('/api/bookings/checkout', rateLimit(25, 60_000), (req: AuthedRequest, res) => {
  const {
    lockId,
    showId,
    foodItems = [],
    couponCode,
    paymentMethod = 'UPI',
    customerName,
    customerEmail,
    simulateFailure = false,
  } = req.body ?? {};
  const sessionKey = String(req.headers['x-session-key'] || req.user?.id || '');

  if (!lockId || !showId || !sessionKey) {
    return res.status(400).json({ error: 'Active seat reservation is required to checkout.' });
  }

  const resolved = resolveShowById(showId);
  if (!resolved) {
    return res.status(404).json({ error: 'Show not found.' });
  }

  const lock = seatEngine.getLock(lockId);
  if (!lock || lock.sessionKey !== sessionKey || lock.showId !== showId) {
    return res.status(409).json({
      error: 'Your 5-minute seat reservation has expired. Please select your seats again.',
    });
  }

  // Handle explicit demo payment failure path cleanly: release locked seats!
  if (simulateFailure) {
    seatEngine.releaseLock(lockId, sessionKey);
    return res.status(402).json({
      error: 'Payment declined by Razorpay Demo Gateway. Your locked seats have been released safely.',
      transactionId: `RZP_FAIL_${Date.now().toString().slice(-7)}`,
      seatsReleased: true,
    });
  }

  const seatDefs = generateAuditoriumSeats(resolved.screen.pricing, resolved.screen.layoutType);
  const seatMap = new Map(seatDefs.map((s) => [s.code, s]));

  // Validate food items strictly against server catalog prices
  const sanitizedFood: FoodCartItem[] = [];
  if (Array.isArray(foodItems)) {
    for (const item of foodItems) {
      const product = state.foodProducts.find((f) => f.id === item?.productId && f.inStock);
      const qty = Math.min(20, Math.max(0, Math.floor(Number(item?.quantity) || 0)));
      if (product && qty > 0) {
        sanitizedFood.push({
          productId: product.id,
          name: product.name,
          priceInr: product.priceInr,
          quantity: qty,
        });
      }
    }
  }

  const bookedSeats = lock.seatCodes
    .map((code) => seatMap.get(code))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));

  const prelimSubtotal =
    bookedSeats.reduce((s, x) => s + x.priceInr, 0) +
    sanitizedFood.reduce((s, f) => s + f.priceInr * f.quantity, 0);

  let appliedCoupon: Coupon | undefined;
  let couponDiscountInr = 0;
  if (couponCode && typeof couponCode === 'string' && couponCode.trim()) {
    const found = state.coupons.find((c) => c.code.toUpperCase() === couponCode.trim().toUpperCase());
    const check = validateCouponForAmount(found, prelimSubtotal, getTodayKolkataDate());
    if (check.valid) {
      appliedCoupon = check.coupon;
      couponDiscountInr = check.discountInr;
    }
  }

  // Atomic conversion of lock -> booked seats (prevents double booking even on delayed confirmation)
  const confirmRes = seatEngine.confirmLockToBooked(lockId, sessionKey, seatDefs);
  if (!confirmRes.ok) {
    return res.status(409).json({ error: confirmRes.error });
  }

  if (appliedCoupon) {
    appliedCoupon.usedCount += 1;
  }

  const pricing = calculateBookingPricing({
    seats: bookedSeats.map((s) => ({ priceInr: s.priceInr })),
    foodItems: sanitizedFood,
    convenienceFeePerTicket: state.settings.convenienceFeePerTicket,
    gstRatePercent: state.settings.gstRatePercent,
    couponDiscountInr,
  });

  const user = req.user ?? state.users.get(DEMO_CUSTOMER_ID)!;
  const movie = state.movies.find((m) => m.id === resolved.show.movieId)!;
  const numSuffix = String(Math.floor(10000 + Math.random() * 89999));
  const bookingId = `CVR-2026-${numSuffix}`;
  const ticketId = `TKT-${numSuffix}-Q`;
  const transactionId = `RZP_DEMO_${Date.now().toString().slice(-8)}`;

  const validMethods: PaymentMethod[] = ['UPI', 'Debit Card', 'Credit Card', 'Net Banking', 'Digital Wallet'];
  const safeMethod: PaymentMethod = validMethods.includes(paymentMethod) ? paymentMethod : 'UPI';

  const booking: BookingRecord = {
    id: bookingId,
    ticketId,
    userId: user.id,
    customerName: (typeof customerName === 'string' && customerName.trim()) || user.fullName,
    customerEmail: (typeof customerEmail === 'string' && customerEmail.trim()) || user.email,
    showId: resolved.show.id,
    movieId: movie.id,
    movieTitle: movie.title,
    movieSlug: movie.slug,
    theatreId: resolved.theatre.id,
    theatreName: resolved.theatre.name,
    city: resolved.theatre.city,
    screenNumber: resolved.show.screenNumber,
    screenName: resolved.show.screenName,
    showDate: resolved.show.date,
    showTime: resolved.show.startTime,
    format: resolved.show.format,
    language: resolved.show.language,
    seats: bookedSeats.map((s) => ({ code: s.code, tier: s.tier, priceInr: s.priceInr })),
    foodItems: sanitizedFood,
    pricing,
    couponCode: appliedCoupon?.code,
    paymentMethod: safeMethod,
    transactionId,
    status: 'confirmed',
    bookingDate: new Date().toISOString(),
    qrPayload: signQrTicket(ticketId, bookingId, resolved.show.id),
    checkedIn: false,
    isDemo: true,
  };

  state.bookings.set(bookingId, booking);
  user.loyaltyPoints += Math.round(pricing.totalPayable / 25);

  pushNotification(
    user.id,
    'booking',
    `Tickets Confirmed — ${movie.title}`,
    `Booking ${bookingId} for ${bookedSeats.map((s) => s.code).join(', ')} at ${resolved.theatre.name} (${resolved.show.date}, ${resolved.show.startTime}).`,
  );
  pushNotification(
    user.id,
    'payment',
    `Payment Received — ₹${pricing.totalPayable}`,
    `Transaction ${transactionId} via ${safeMethod} succeeded.`,
  );

  addAuditLog(
    user,
    'BOOKING_CONFIRMED',
    'booking',
    bookingId,
    `${movie.title} · ${bookedSeats.length} seat(s) · ₹${pricing.totalPayable}`,
  );

  res.status(201).json({ booking });
});

// ============================================================================
// Customer Bookings, Cancellations, Wishlist, Reviews, Notifications
// ============================================================================
app.get('/api/bookings/me', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.id;
  const bookings = Array.from(state.bookings.values())
    .filter((b) => b.userId === userId)
    .sort((a, b) => b.bookingDate.localeCompare(a.bookingDate));
  const refunds = Array.from(state.refunds.values())
    .filter((r) => r.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json({ bookings, refunds });
});

app.post('/api/bookings/:bookingId/cancel', requireAuth, (req: AuthedRequest, res) => {
  const booking = state.bookings.get(req.params.bookingId);
  if (!booking) {
    return res.status(404).json({ error: 'Booking not found.' });
  }
  const isOwner = booking.userId === req.user!.id;
  const isAdmin = req.user!.role === 'super_admin';
  const isAssignedManager =
    req.user!.role === 'theatre_manager' && req.user!.assignedTheatreId === booking.theatreId;

  if (!isOwner && !isAdmin && !isAssignedManager) {
    return res.status(403).json({ error: 'You are not authorised to cancel this booking.' });
  }
  if (booking.status !== 'confirmed') {
    return res.status(400).json({ error: 'Only confirmed bookings can be cancelled.' });
  }

  booking.status = 'cancelled';
  seatEngine.releaseBookedSeats(
    booking.showId,
    booking.seats.map((s) => s.code),
  );

  const refundAmount = Math.round(booking.pricing.totalPayable * 0.85);
  const refund: RefundRecord = {
    id: `RFD-${Date.now().toString().slice(-6)}`,
    bookingId: booking.id,
    transactionId: booking.transactionId,
    userId: booking.userId,
    customerName: booking.customerName,
    amountInr: refundAmount,
    reason: typeof req.body?.reason === 'string' && req.body.reason.trim() ? req.body.reason.trim() : 'Customer requested cancellation',
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  state.refunds.set(refund.id, refund);

  pushNotification(
    booking.userId,
    'cancellation',
    `Booking Cancelled — ${booking.movieTitle}`,
    `Booking ${booking.id} cancelled. Refund of ₹${refundAmount} (${refund.id}) is queued for processing.`,
  );
  addAuditLog(req.user!, 'BOOKING_CANCELLED', 'booking', booking.id, `Refund ${refund.id} for ₹${refundAmount}`);

  res.json({ booking, refund });
});

app.post('/api/wishlist/toggle', requireAuth, (req: AuthedRequest, res) => {
  const { movieId } = req.body ?? {};
  if (!movieId || typeof movieId !== 'string') {
    return res.status(400).json({ error: 'movieId is required.' });
  }
  const set = state.wishlists.get(req.user!.id) ?? new Set<string>();
  if (set.has(movieId)) {
    set.delete(movieId);
  } else {
    set.add(movieId);
  }
  state.wishlists.set(req.user!.id, set);
  res.json({ wishlist: Array.from(set) });
});

app.post('/api/coming-soon/notify', requireAuth, (req: AuthedRequest, res) => {
  const { movieId } = req.body ?? {};
  const movie = state.movies.find((m) => m.id === movieId);
  if (!movie) return res.status(404).json({ error: 'Movie not found.' });
  const set = state.comingSoonAlerts.get(req.user!.id) ?? new Set<string>();
  const added = !set.has(movieId);
  if (added) {
    set.add(movieId);
    pushNotification(
      req.user!.id,
      'release',
      `Release Reminder Set — ${movie.title}`,
      `We will notify you the moment tickets open for ${movie.title} (${movie.releaseDate}).`,
    );
  } else {
    set.delete(movieId);
  }
  state.comingSoonAlerts.set(req.user!.id, set);
  res.json({ comingSoonAlerts: Array.from(set), added });
});

app.post('/api/notifications/read-all', requireAuth, (req: AuthedRequest, res) => {
  const list = state.notifications.get(req.user!.id) ?? [];
  list.forEach((n) => {
    n.isRead = true;
  });
  res.json({ notifications: list });
});

app.post('/api/reviews', requireAuth, (req: AuthedRequest, res) => {
  const { movieId, rating, comment } = req.body ?? {};
  const movie = state.movies.find((m) => m.id === movieId);
  if (!movie) return res.status(404).json({ error: 'Movie not found.' });
  const score = Math.min(10, Math.max(1, Math.round(Number(rating) || 8)));
  if (!comment || typeof comment !== 'string' || comment.trim().length < 5) {
    return res.status(400).json({ error: 'Please write at least 5 characters for your review.' });
  }
  const review: CustomerReview = {
    id: `rev-${Date.now()}`,
    movieId: movie.id,
    movieTitle: movie.title,
    authorName: req.user!.fullName,
    authorCity: req.user!.preferredCity,
    rating: score,
    comment: comment.trim().slice(0, 400),
    createdAt: getTodayKolkataDate(),
    isDemo: false,
  };
  state.reviews.unshift(review);
  res.status(201).json({ review });
});

app.post('/api/contact', (req, res) => {
  const { name, email, subject, message } = req.body ?? {};
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Name, email, and message are required.' });
  }
  state.contactMessages.push({
    id: `msg-${Date.now()}`,
    name: String(name).trim(),
    email: String(email).trim(),
    subject: String(subject || 'General Inquiry').trim(),
    message: String(message).trim(),
    createdAt: new Date().toISOString(),
  });
  res.status(201).json({ ok: true, message: 'Thank you! Our support team has received your inquiry.' });
});

// ============================================================================
// QR Ticket Verification (Authorised Theatre Staff & Super Admin)
// ============================================================================
app.post('/api/tickets/verify', requireRole('theatre_manager', 'super_admin'), (req: AuthedRequest, res) => {
  const { code } = req.body ?? {};
  if (!code || typeof code !== 'string') {
    return res.status(400).json({ error: 'Enter or scan a QR payload, Ticket ID, or Booking ID.' });
  }
  const cleaned = code.trim();
  let booking: BookingRecord | undefined;

  if (cleaned.startsWith('CVR360:')) {
    const check = verifyQrSignature(cleaned);
    if (!check.valid || !check.bookingId) {
      return res.status(400).json({ valid: false, error: 'Invalid or tampered QR signature.' });
    }
    booking = state.bookings.get(check.bookingId);
  } else {
    booking = Array.from(state.bookings.values()).find(
      (b) => b.id.toUpperCase() === cleaned.toUpperCase() || b.ticketId.toUpperCase() === cleaned.toUpperCase(),
    );
  }

  if (!booking) {
    return res.status(404).json({ valid: false, error: 'Ticket not found in CINEVORA records.' });
  }

  if (req.user!.role === 'theatre_manager' && req.user!.assignedTheatreId !== booking.theatreId) {
    return res.status(403).json({
      valid: false,
      error: `Ticket belongs to ${booking.theatreName}, which is outside your assigned theatre.`,
    });
  }

  if (booking.status !== 'confirmed') {
    return res.status(400).json({ valid: false, error: `Ticket cannot be admitted (Status: ${booking.status}).` });
  }

  if (booking.checkedIn) {
    return res.status(409).json({
      valid: false,
      duplicate: true,
      error: `Duplicate check-in blocked! Already verified at ${booking.checkedInAt} by ${booking.checkedInBy}.`,
      booking,
    });
  }

  booking.checkedIn = true;
  booking.checkedInAt = new Date().toISOString();
  booking.checkedInBy = req.user!.fullName;

  addAuditLog(req.user!, 'QR_TICKET_CHECKIN', 'ticket', booking.ticketId, `Admitted ${booking.customerName} (${booking.seats.map((s) => s.code).join(', ')})`);

  res.json({
    valid: true,
    message: 'Ticket verified & checked in! Demo ticket — not valid for real cinema entry.',
    booking,
  });
});

// ============================================================================
// Theatre Manager Portal Routes (Scoped to Assigned Theatre)
// ============================================================================
app.get('/api/manager/overview', requireRole('theatre_manager', 'super_admin'), (req: AuthedRequest, res) => {
  const theatreId =
    req.user!.role === 'theatre_manager'
      ? req.user!.assignedTheatreId!
      : String(req.query.theatreId || state.theatres[0].id);

  const tIdx = state.theatres.findIndex((t) => t.id === theatreId);
  if (tIdx === -1) return res.status(404).json({ error: 'Assigned theatre not found.' });

  const theatre = state.theatres[tIdx];
  const today = getTodayKolkataDate();
  const schedule = buildDailyTheatreSchedule(
    theatre,
    tIdx,
    today,
    state.movies,
    state.rotationConfig,
    state.scheduleOverrides,
    undefined,
    state.cancelledShowIds,
  );
  const bookings = Array.from(state.bookings.values()).filter((b) => b.theatreId === theatre.id);
  const confirmed = bookings.filter((b) => b.status === 'confirmed');
  const dailySalesInr = confirmed.reduce((sum, b) => sum + b.pricing.totalPayable, 0) + 148_600;
  const ticketsSold = confirmed.reduce((sum, b) => sum + b.seats.length, 0) + 412;

  res.json({
    theatre,
    today,
    schedule,
    bookings,
    foodProducts: state.foodProducts,
    metrics: {
      dailySalesInr,
      ticketsSold,
      occupancyPercent: 78.4,
      monthlyRevenueInr: dailySalesInr * 26,
      checkedInTickets: confirmed.filter((b) => b.checkedIn).length,
    },
  });
});

app.patch('/api/manager/screen/:screenId', requireRole('theatre_manager', 'super_admin'), (req: AuthedRequest, res) => {
  const { screenId } = req.params;
  const { pricing, layoutType } = req.body ?? {};
  const theatre = state.theatres.find((t) => t.screens.some((s) => s.id === screenId));
  if (!theatre) return res.status(404).json({ error: 'Screen not found.' });
  if (req.user!.role === 'theatre_manager' && req.user!.assignedTheatreId !== theatre.id) {
    return res.status(403).json({ error: 'Access denied to this theatre.' });
  }
  const screen = theatre.screens.find((s) => s.id === screenId)!;
  if (pricing && typeof pricing === 'object') {
    for (const tier of ['Silver', 'Gold', 'Platinum', 'VIP Recliner'] as const) {
      const val = Number(pricing[tier]);
      if (Number.isFinite(val) && val >= 80 && val <= 2000) {
        screen.pricing[tier] = Math.round(val);
      }
    }
  }
  if (layoutType === 'standard_150' || layoutType === 'boutique_120' || layoutType === 'imax_180') {
    screen.layoutType = layoutType;
    screen.totalSeats = layoutType === 'imax_180' ? 180 : layoutType === 'boutique_120' ? 120 : 150;
  }
  addAuditLog(req.user!, 'SCREEN_UPDATED', 'screen', screenId, `Updated pricing/layout for ${screen.name}`);
  res.json({ screen, theatre });
});

app.patch('/api/manager/food/:foodId', requireRole('theatre_manager', 'super_admin'), (req: AuthedRequest, res) => {
  const item = state.foodProducts.find((f) => f.id === req.params.foodId);
  if (!item) return res.status(404).json({ error: 'Food product not found.' });
  if (typeof req.body?.inStock === 'boolean') item.inStock = req.body.inStock;
  if (Number.isFinite(Number(req.body?.priceInr)) && Number(req.body.priceInr) >= 20) {
    item.priceInr = Math.round(Number(req.body.priceInr));
  }
  addAuditLog(req.user!, 'FOOD_INVENTORY_UPDATED', 'food', item.id, `${item.name} — ₹${item.priceInr}, inStock=${item.inStock}`);
  res.json({ product: item });
});

// ============================================================================
// Super Admin Dashboard & Analytics Routes
// ============================================================================
app.get('/api/admin/overview', requireRole('super_admin'), (_req, res) => {
  res.json({
    analytics: buildAnalytics(),
    movies: state.movies,
    theatres: state.theatres,
    coupons: state.coupons,
    bookings: Array.from(state.bookings.values()).sort((a, b) => b.bookingDate.localeCompare(a.bookingDate)),
    refunds: Array.from(state.refunds.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    users: Array.from(state.users.values()).map(sanitizeUser),
    foodProducts: state.foodProducts,
    rotationConfig: state.rotationConfig,
    scheduleOverrides: state.scheduleOverrides,
    auditLogs: state.auditLogs,
    settings: state.settings,
  });
});

app.post('/api/admin/movies', requireRole('super_admin'), (req: AuthedRequest, res) => {
  const { title, category, language, durationMins, description, status = 'now_showing', formats = ['2D'] } = req.body ?? {};
  if (!title || !category || !language) {
    return res.status(400).json({ error: 'Title, category, and language are required.' });
  }
  const id = `mov-custom-${Date.now().toString().slice(-5)}`;
  const slug = String(title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + id.slice(-3);
  const newMovie: Movie = {
    id,
    slug,
    title: String(title).trim(),
    category,
    status: status === 'coming_soon' ? 'coming_soon' : 'now_showing',
    description: String(description || `${title} — added via CINEVORA 360 Super Admin portal.`).trim(),
    director: 'CINEVORA Featured Director',
    producer: 'CINEVORA Studios',
    cast: [{ name: 'Aarav Sen', role: 'Lead' }, { name: 'Zoya Kapoor', role: 'Co-Lead' }],
    language,
    languages: [language, 'Hindi'],
    durationMins: Math.max(60, Math.min(240, Number(durationMins) || 135)),
    ageRating: 'UA 13+',
    rating: status === 'coming_soon' ? 0 : 8.4,
    votes: 120,
    releaseDate: getTodayKolkataDate(),
    formats: Array.isArray(formats) && formats.length > 0 ? formats : ['2D'],
    basePriceInr: 150,
    posterSeed: Math.floor(Math.random() * 900) + 100,
    hasTrailer: true,
    trailerTagline: `Official Trailer — ${title}`,
    isDemo: true,
  };
  state.movies.unshift(newMovie);
  addAuditLog(req.user!, 'MOVIE_CREATED', 'movie', id, `Created "${newMovie.title}" (${newMovie.status})`);
  res.status(201).json({ movie: newMovie });
});

app.patch('/api/admin/movies/:movieId', requireRole('super_admin'), (req: AuthedRequest, res) => {
  const movie = state.movies.find((m) => m.id === req.params.movieId);
  if (!movie) return res.status(404).json({ error: 'Movie not found.' });
  if (req.body?.status === 'now_showing' || req.body?.status === 'coming_soon') {
    movie.status = req.body.status;
    if (movie.status === 'now_showing' && movie.rating === 0) movie.rating = 8.5;
  }
  if (typeof req.body?.title === 'string' && req.body.title.trim()) movie.title = req.body.title.trim();
  if (typeof req.body?.description === 'string') movie.description = req.body.description.trim();
  addAuditLog(req.user!, 'MOVIE_UPDATED', 'movie', movie.id, `Updated "${movie.title}" (${movie.status})`);
  res.json({ movie });
});

app.delete('/api/admin/movies/:movieId', requireRole('super_admin'), (req: AuthedRequest, res) => {
  const idx = state.movies.findIndex((m) => m.id === req.params.movieId);
  if (idx === -1) return res.status(404).json({ error: 'Movie not found.' });
  const [removed] = state.movies.splice(idx, 1);
  addAuditLog(req.user!, 'MOVIE_DELETED', 'movie', removed.id, `Deleted "${removed.title}"`);
  res.json({ deleted: true, id: removed.id });
});

app.post('/api/admin/coupons', requireRole('super_admin'), (req: AuthedRequest, res) => {
  const { code, title, category, discountType, discountValue, maxDiscountInr, minBookingInr, usageLimit, expiresAt } = req.body ?? {};
  if (!code || !title || !discountValue) {
    return res.status(400).json({ error: 'Code, title, and discount value are required.' });
  }
  const normalized = String(code).trim().toUpperCase();
  if (state.coupons.some((c) => c.code === normalized)) {
    return res.status(409).json({ error: 'Coupon code already exists.' });
  }
  const coupon: Coupon = {
    id: `cp-${Date.now().toString().slice(-5)}`,
    code: normalized,
    title: String(title).trim(),
    description: `${title} — created by Super Admin.`,
    category: category || 'Festival Offers',
    discountType: discountType === 'percent' ? 'percent' : 'flat',
    discountValue: Math.max(1, Number(discountValue)),
    maxDiscountInr: Math.max(1, Number(maxDiscountInr) || Number(discountValue)),
    minBookingInr: Math.max(0, Number(minBookingInr) || 200),
    usageLimit: Math.max(1, Number(usageLimit) || 500),
    usedCount: 0,
    expiresAt: String(expiresAt || '2027-12-31'),
    isActive: true,
  };
  state.coupons.unshift(coupon);
  addAuditLog(req.user!, 'COUPON_CREATED', 'coupon', coupon.code, `Created ${coupon.code}`);
  res.status(201).json({ coupon });
});

app.patch('/api/admin/coupons/:couponId', requireRole('super_admin'), (req: AuthedRequest, res) => {
  const coupon = state.coupons.find((c) => c.id === req.params.couponId);
  if (!coupon) return res.status(404).json({ error: 'Coupon not found.' });
  if (typeof req.body?.isActive === 'boolean') coupon.isActive = req.body.isActive;
  addAuditLog(req.user!, 'COUPON_UPDATED', 'coupon', coupon.code, `isActive=${coupon.isActive}`);
  res.json({ coupon });
});

app.patch('/api/admin/rotation', requireRole('super_admin'), (req: AuthedRequest, res) => {
  const { enabled, rotationFrequencyDays, defaultShowTimes } = req.body ?? {};
  if (typeof enabled === 'boolean') state.rotationConfig.enabled = enabled;
  if (Number.isFinite(Number(rotationFrequencyDays)) && Number(rotationFrequencyDays) >= 1) {
    state.rotationConfig.rotationFrequencyDays = Math.min(7, Math.round(Number(rotationFrequencyDays)));
  }
  if (Array.isArray(defaultShowTimes) && defaultShowTimes.length >= 2) {
    const check = validateShowTimingsNoOverlap(defaultShowTimes.map(String), 150, state.rotationConfig.cleaningIntervalMins);
    if (!check.valid) {
      return res.status(400).json({ error: check.conflict });
    }
    state.rotationConfig.defaultShowTimes = defaultShowTimes.map(String);
  }
  addAuditLog(req.user!, 'ROTATION_CONFIG_UPDATED', 'rotation', 'global', JSON.stringify(state.rotationConfig));
  res.json({ rotationConfig: state.rotationConfig });
});

app.post('/api/admin/schedule-override', requireRole('super_admin'), (req: AuthedRequest, res) => {
  const { theatreId, date, movieIds } = req.body ?? {};
  if (!theatreId || !date || !Array.isArray(movieIds) || movieIds.length !== 3) {
    return res.status(400).json({ error: 'theatreId, date, and exactly 3 Now Showing movieIds are required.' });
  }
  // Protect confirmed bookings!
  const hasConfirmed = Array.from(state.bookings.values()).some(
    (b) => b.theatreId === theatreId && b.showDate === date && b.status === 'confirmed',
  );
  if (hasConfirmed) {
    return res.status(409).json({
      error: 'Schedule locked: confirmed customer bookings already exist for this theatre and date.',
    });
  }
  const nowShowingSet = new Set(state.movies.filter((m) => m.status === 'now_showing').map((m) => m.id));
  if (!movieIds.every((id) => nowShowingSet.has(id))) {
    return res.status(400).json({ error: 'All 3 assigned movies must be active Now Showing titles.' });
  }
  state.scheduleOverrides[`${theatreId}::${date}`] = [movieIds[0], movieIds[1], movieIds[2]];
  addAuditLog(req.user!, 'SCHEDULE_OVERRIDDEN', 'schedule', `${theatreId}::${date}`, `Assigned ${movieIds.join(', ')}`);
  res.json({ ok: true, scheduleOverrides: state.scheduleOverrides });
});

app.post('/api/admin/refunds/:refundId/process', requireRole('super_admin'), (req: AuthedRequest, res) => {
  const refund = state.refunds.get(req.params.refundId);
  if (!refund) return res.status(404).json({ error: 'Refund record not found.' });
  refund.status = 'processed';
  refund.processedAt = new Date().toISOString();
  pushNotification(
    refund.userId,
    'refund',
    `Refund Processed — ₹${refund.amountInr}`,
    `Your refund ${refund.id} for booking ${refund.bookingId} has been processed.`,
  );
  addAuditLog(req.user!, 'REFUND_PROCESSED', 'refund', refund.id, `Processed ₹${refund.amountInr}`);
  res.json({ refund });
});

app.patch('/api/admin/settings', requireRole('super_admin'), (req: AuthedRequest, res) => {
  const { convenienceFeePerTicket, gstRatePercent, maintenanceMode } = req.body ?? {};
  if (Number.isFinite(Number(convenienceFeePerTicket))) {
    state.settings.convenienceFeePerTicket = Math.max(0, Math.min(150, Math.round(Number(convenienceFeePerTicket))));
  }
  if (Number.isFinite(Number(gstRatePercent))) {
    state.settings.gstRatePercent = Math.max(0, Math.min(28, Math.round(Number(gstRatePercent))));
  }
  if (typeof maintenanceMode === 'boolean') {
    state.settings.maintenanceMode = maintenanceMode;
  }
  addAuditLog(req.user!, 'SETTINGS_UPDATED', 'settings', 'global', JSON.stringify(state.settings));
  res.json({ settings: state.settings });
});

// ============================================================================
// Mount Vite Middleware (Dev) or Static Assets (Prod)
// ============================================================================
async function startServer() {
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CINEVORA 360 server listening on http://localhost:${PORT}`);
  });
}

startServer();
