export type CityName = 'Surat' | 'Ahmedabad' | 'Vadodara' | 'Rajkot';

export type MovieCategory =
  | 'Action'
  | 'Comedy'
  | 'Adventure'
  | 'Science Fiction'
  | 'Horror'
  | 'Thriller & Mystery'
  | 'Animation'
  | 'Romance'
  | 'Family & Drama'
  | 'Gujarati Cinema';

export type MovieLanguage = 'Hindi' | 'English' | 'Gujarati' | 'Tamil' | 'Telugu';

export type CinemaFormat = '2D' | '3D' | 'IMAX' | '4DX';

export type SeatTier = 'Silver' | 'Gold' | 'Platinum' | 'VIP Recliner';

export type UserRole = 'customer' | 'theatre_manager' | 'super_admin';

export interface CastMember {
  name: string;
  role: string;
}

export interface Movie {
  id: string;
  slug: string;
  title: string;
  category: MovieCategory;
  status: 'now_showing' | 'coming_soon';
  description: string;
  director: string;
  producer: string;
  cast: CastMember[];
  language: MovieLanguage;
  languages: MovieLanguage[];
  durationMins: number;
  ageRating: 'U' | 'UA 7+' | 'UA 13+' | 'UA 16+' | 'A';
  rating: number;
  votes: number;
  releaseDate: string; // YYYY-MM-DD
  formats: CinemaFormat[];
  basePriceInr: number;
  trending?: boolean;
  recommended?: boolean;
  featuredHero?: boolean;
  posterImage?: string;
  bannerImage?: string;
  posterSeed: number;
  hasTrailer: boolean;
  trailerTagline: string;
  isDemo: true;
}

export interface ScreenConfig {
  id: string;
  theatreId: string;
  screenNumber: number;
  name: string;
  format: CinemaFormat;
  soundSystem: string;
  layoutType: 'standard_150' | 'boutique_120' | 'imax_180';
  totalSeats: number;
  pricing: Record<SeatTier, number>;
}

export interface Theatre {
  id: string;
  slug: string;
  name: string;
  city: CityName;
  address: string;
  area: string;
  soundSystem: string;
  formats: CinemaFormat[];
  facilities: string[];
  parkingAvailable: boolean;
  accessibleSeating: boolean;
  rating: number;
  screens: ScreenConfig[];
  imageUrl: string;
  isDemo: true;
}

export interface SeatDefinition {
  code: string; // e.g., A1..O10
  row: string;
  number: number;
  tier: SeatTier;
  priceInr: number;
  isVip: boolean;
}

export type SeatStatus = 'available' | 'selected' | 'booked' | 'locked';

export interface ShowSeatState extends SeatDefinition {
  status: 'available' | 'booked' | 'locked';
  lockedByCurrentSession?: boolean;
  lockExpiresAt?: number;
}

export interface ScheduledShow {
  id: string;
  theatreId: string;
  theatreName: string;
  city: CityName;
  screenId: string;
  screenNumber: number;
  screenName: string;
  movieId: string;
  movieTitle: string;
  date: string; // YYYY-MM-DD (Asia/Kolkata)
  startTime: string; // e.g., 10:00 AM
  language: MovieLanguage;
  format: CinemaFormat;
  priceMin: number;
  priceMax: number;
  totalSeats: number;
  availableSeats: number;
  status: 'scheduled' | 'sold_out' | 'cancelled';
  isManualOverride?: boolean;
}

export interface DailyTheatreSchedule {
  theatreId: string;
  date: string;
  movieIds: [string, string, string];
  shows: ScheduledShow[];
  isManualOverride: boolean;
}

export interface RotationConfig {
  enabled: boolean;
  timezone: 'Asia/Kolkata';
  moviesPerTheatrePerDay: 3;
  dailyReplacements: 1;
  rotationFrequencyDays: number;
  defaultShowTimes: string[];
  cleaningIntervalMins: number;
  advanceDays: 7;
}

export type FoodCategory =
  | 'Popcorn'
  | 'Beverages'
  | 'Nachos'
  | 'Burgers'
  | 'Sandwiches'
  | 'French Fries'
  | 'Pizza'
  | 'Snacks'
  | 'Combo Meals'
  | 'Desserts';

export interface FoodProduct {
  id: string;
  name: string;
  category: FoodCategory;
  priceInr: number;
  description: string;
  isVeg: boolean;
  inStock: boolean;
  calories: string;
  imageUrl?: string;
  accentTone: string;
}

export interface FoodCartItem {
  productId: string;
  name: string;
  priceInr: number;
  quantity: number;
}

export interface Coupon {
  id: string;
  code: string;
  title: string;
  description: string;
  category:
    | 'First Booking Discount'
    | 'Weekend Offers'
    | 'Student Offers'
    | 'Food Combo Offers'
    | 'Festival Offers'
    | 'Loyalty Rewards';
  discountType: 'flat' | 'percent';
  discountValue: number;
  maxDiscountInr: number;
  minBookingInr: number;
  usageLimit: number;
  usedCount: number;
  expiresAt: string; // YYYY-MM-DD
  isActive: boolean;
}

export interface PriceBreakdown {
  ticketSubtotal: number;
  foodSubtotal: number;
  convenienceFee: number;
  gstAmount: number;
  couponDiscount: number;
  totalPayable: number;
}

export interface SeatLockRecord {
  lockId: string;
  showId: string;
  seatCodes: string[];
  sessionKey: string;
  userId?: string;
  createdAt: number;
  expiresAt: number;
}

export type PaymentMethod =
  | 'UPI'
  | 'Debit Card'
  | 'Credit Card'
  | 'Net Banking'
  | 'Digital Wallet';

export interface BookingRecord {
  id: string; // e.g., CVR-2026-84219
  ticketId: string; // e.g., TKT-84219-A
  userId: string;
  customerName: string;
  customerEmail: string;
  showId: string;
  movieId: string;
  movieTitle: string;
  movieSlug: string;
  theatreId: string;
  theatreName: string;
  city: CityName;
  screenNumber: number;
  screenName: string;
  showDate: string;
  showTime: string;
  format: CinemaFormat;
  language: MovieLanguage;
  seats: Array<{ code: string; tier: SeatTier; priceInr: number }>;
  foodItems: FoodCartItem[];
  pricing: PriceBreakdown;
  couponCode?: string;
  paymentMethod: PaymentMethod;
  transactionId: string;
  status: 'confirmed' | 'cancelled' | 'failed';
  bookingDate: string;
  qrPayload: string;
  checkedIn: boolean;
  checkedInAt?: string;
  checkedInBy?: string;
  isDemo: true;
}

export interface RefundRecord {
  id: string;
  bookingId: string;
  transactionId: string;
  userId: string;
  customerName: string;
  amountInr: number;
  reason: string;
  status: 'pending' | 'approved' | 'processed' | 'rejected';
  createdAt: string;
  processedAt?: string;
}

export interface UserAccount {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  preferredCity: CityName;
  role: UserRole;
  assignedTheatreId?: string;
  emailVerified: boolean;
  loyaltyPoints: number;
  createdAt: string;
}

export interface CustomerReview {
  id: string;
  movieId: string;
  movieTitle: string;
  authorName: string;
  authorCity: CityName;
  rating: number;
  comment: string;
  createdAt: string;
  isDemo: boolean;
}

export interface NotificationItem {
  id: string;
  userId: string;
  type: 'booking' | 'payment' | 'reminder' | 'cancellation' | 'refund' | 'release' | 'offer';
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAt: string;
}

export interface WebsiteSettings {
  brandName: string;
  tagline: string;
  convenienceFeePerTicket: number;
  gstRatePercent: number;
  seatLockDurationSeconds: number;
  maintenanceMode: boolean;
  demoModeNotice: string;
}

export interface AnalyticsSummary {
  kpis: {
    totalCustomers: number;
    totalMovies: number;
    totalTheatres: number;
    totalScreens: number;
    activeShows: number;
    totalBookings: number;
    totalRevenueInr: number;
    pendingRefunds: number;
    seatOccupancyRate: number;
    foodSalesRevenueInr: number;
    cancellationRate: number;
    repeatCustomerRate: number;
    paymentSuccessRate: number;
  };
  dailyTicketSales: Array<{ day: string; tickets: number; revenue: number }>;
  weeklyTicketSales: Array<{ week: string; tickets: number; revenue: number }>;
  monthlyRevenue: Array<{ month: string; ticketsRevenue: number; foodRevenue: number }>;
  topPerformingMovies: Array<{ title: string; tickets: number; revenue: number; rating: number }>;
  popularCategories: Array<{ category: string; share: number; tickets: number }>;
  cityWiseSales: Array<{ city: CityName; tickets: number; revenue: number }>;
  theatreWiseRevenue: Array<{ theatre: string; city: CityName; revenue: number; occupancy: number }>;
  popularShowTimes: Array<{ time: string; occupancy: number; bookings: number }>;
  customerGrowth: Array<{ month: string; customers: number }>;
}
