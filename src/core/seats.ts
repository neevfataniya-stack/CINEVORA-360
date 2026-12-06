import type {
  Coupon,
  FoodCartItem,
  PriceBreakdown,
  ScreenConfig,
  SeatDefinition,
  SeatLockRecord,
  SeatTier,
  ShowSeatState,
} from './types';

export const DEFAULT_SEAT_LOCK_MS = 5 * 60 * 1000; // 5 minutes

export const DEFAULT_AUDITORIUM_ROWS: Array<{ row: string; tier: SeatTier; seatsPerRow: number }> = [
  // Rows A-E: Silver (50 seats)
  { row: 'A', tier: 'Silver', seatsPerRow: 10 },
  { row: 'B', tier: 'Silver', seatsPerRow: 10 },
  { row: 'C', tier: 'Silver', seatsPerRow: 10 },
  { row: 'D', tier: 'Silver', seatsPerRow: 10 },
  { row: 'E', tier: 'Silver', seatsPerRow: 10 },
  // Rows F-J: Gold (50 seats)
  { row: 'F', tier: 'Gold', seatsPerRow: 10 },
  { row: 'G', tier: 'Gold', seatsPerRow: 10 },
  { row: 'H', tier: 'Gold', seatsPerRow: 10 },
  { row: 'I', tier: 'Gold', seatsPerRow: 10 },
  { row: 'J', tier: 'Gold', seatsPerRow: 10 },
  // Rows K-M: Platinum (30 seats)
  { row: 'K', tier: 'Platinum', seatsPerRow: 10 },
  { row: 'L', tier: 'Platinum', seatsPerRow: 10 },
  { row: 'M', tier: 'Platinum', seatsPerRow: 10 },
  // Rows N-O: VIP Recliner (20 seats)
  { row: 'N', tier: 'VIP Recliner', seatsPerRow: 10 },
  { row: 'O', tier: 'VIP Recliner', seatsPerRow: 10 },
];

export const DEFAULT_PRICING: Record<SeatTier, number> = {
  Silver: 150,
  Gold: 250,
  Platinum: 350,
  'VIP Recliner': 450,
};

/**
 * Generates the seat layout for a given screen configuration.
 * Default standard_150 produces exactly 150 seats (Rows A-O × 10 seats).
 */
export function generateAuditoriumSeats(
  pricing: Record<SeatTier, number> = DEFAULT_PRICING,
  layoutType: ScreenConfig['layoutType'] = 'standard_150',
): SeatDefinition[] {
  let rows = DEFAULT_AUDITORIUM_ROWS;

  if (layoutType === 'boutique_120') {
    rows = DEFAULT_AUDITORIUM_ROWS.slice(0, 12).map((r, idx) => ({
      ...r,
      tier: idx < 4 ? 'Silver' : idx < 8 ? 'Gold' : idx < 10 ? 'Platinum' : 'VIP Recliner',
    }));
  } else if (layoutType === 'imax_180') {
    rows = DEFAULT_AUDITORIUM_ROWS.map((r) => ({ ...r, seatsPerRow: 12 }));
  }

  const seats: SeatDefinition[] = [];
  for (const r of rows) {
    for (let num = 1; num <= r.seatsPerRow; num++) {
      seats.push({
        code: `${r.row}${num}`,
        row: r.row,
        number: num,
        tier: r.tier,
        priceInr: pricing[r.tier],
        isVip: r.tier === 'VIP Recliner',
      });
    }
  }
  return seats;
}

/**
 * Deterministic initial demo booked seats per showId so every auditorium looks realistic
 * and stays identical across page reloads.
 */
export function getDeterministicSeedBookedSeats(
  showId: string,
  allSeats: SeatDefinition[],
): Set<string> {
  let hash = 2166136261;
  for (let i = 0; i < showId.length; i++) {
    hash ^= showId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const booked = new Set<string>();
  const targetCount = 16 + (Math.abs(hash) % 18); // 16-33 seats pre-booked out of 150

  for (let i = 0; i < targetCount; i++) {
    hash = Math.imul(hash ^ (i + 17), 16777619);
    const seatIdx = Math.abs(hash) % allSeats.length;
    booked.add(allSeats[seatIdx].code);
  }
  return booked;
}

/**
 * Pure server-side Seat Lock & Double-Booking Engine.
 * Can be used directly in Express routes and unit-tested deterministically.
 */
export class SeatInventoryEngine {
  private bookedByShow = new Map<string, Set<string>>();
  private locksById = new Map<string, SeatLockRecord>();

  /** Removes expired locks as of `nowMs`. */
  purgeExpiredLocks(nowMs: number = Date.now()): number {
    let removed = 0;
    for (const [lockId, lock] of this.locksById.entries()) {
      if (lock.expiresAt <= nowMs) {
        this.locksById.delete(lockId);
        removed++;
      }
    }
    return removed;
  }

  /** Gets all booked seat codes for a show (seed + confirmed bookings). */
  getBookedSet(showId: string, seatDefs: SeatDefinition[]): Set<string> {
    if (!this.bookedByShow.has(showId)) {
      this.bookedByShow.set(showId, getDeterministicSeedBookedSeats(showId, seatDefs));
    }
    return this.bookedByShow.get(showId)!;
  }

  /** Returns live seat state list for a show. */
  getShowSeatStates(
    showId: string,
    seatDefs: SeatDefinition[],
    currentSessionKey?: string,
    nowMs: number = Date.now(),
  ): ShowSeatState[] {
    this.purgeExpiredLocks(nowMs);
    const bookedSet = this.getBookedSet(showId, seatDefs);
    const lockedMap = new Map<string, SeatLockRecord>();

    for (const lock of this.locksById.values()) {
      if (lock.showId === showId && lock.expiresAt > nowMs) {
        for (const code of lock.seatCodes) {
          lockedMap.set(code, lock);
        }
      }
    }

    return seatDefs.map((def) => {
      if (bookedSet.has(def.code)) {
        return { ...def, status: 'booked' };
      }
      const lock = lockedMap.get(def.code);
      if (lock) {
        return {
          ...def,
          status: 'locked',
          lockedByCurrentSession: Boolean(currentSessionKey && lock.sessionKey === currentSessionKey),
          lockExpiresAt: lock.expiresAt,
        };
      }
      return { ...def, status: 'available' };
    });
  }

  /**
   * Atomically locks requested seats for 5 minutes (or configured duration).
   * Releases any prior lock owned by the same sessionKey on the same show first.
   * Rejects if any requested seat is booked or locked by another session.
   */
  lockSeats(params: {
    showId: string;
    seatCodes: string[];
    seatDefs: SeatDefinition[];
    sessionKey: string;
    userId?: string;
    lockId: string;
    nowMs?: number;
    durationMs?: number;
  }): { ok: true; lock: SeatLockRecord } | { ok: false; error: string; conflictSeats?: string[] } {
    const nowMs = params.nowMs ?? Date.now();
    const durationMs = params.durationMs ?? DEFAULT_SEAT_LOCK_MS;
    this.purgeExpiredLocks(nowMs);

    const uniqueCodes = Array.from(new Set(params.seatCodes));
    if (uniqueCodes.length === 0) {
      return { ok: false, error: 'Please select at least one seat.' };
    }
    if (uniqueCodes.length > 10) {
      return { ok: false, error: 'You can book up to 10 seats per transaction.' };
    }

    const validCodes = new Set(params.seatDefs.map((s) => s.code));
    for (const code of uniqueCodes) {
      if (!validCodes.has(code)) {
        return { ok: false, error: `Invalid seat code: ${code}` };
      }
    }

    const bookedSet = this.getBookedSet(params.showId, params.seatDefs);
    const conflictSeats: string[] = [];

    for (const code of uniqueCodes) {
      if (bookedSet.has(code)) {
        conflictSeats.push(code);
      }
    }

    for (const lock of this.locksById.values()) {
      if (lock.showId === params.showId && lock.sessionKey !== params.sessionKey && lock.expiresAt > nowMs) {
        for (const code of uniqueCodes) {
          if (lock.seatCodes.includes(code) && !conflictSeats.includes(code)) {
            conflictSeats.push(code);
          }
        }
      }
    }

    if (conflictSeats.length > 0) {
      return {
        ok: false,
        error: `Seat(s) ${conflictSeats.join(', ')} are no longer available.`,
        conflictSeats,
      };
    }

    // Release previous lock from this session for this show
    for (const [existingId, existing] of this.locksById.entries()) {
      if (existing.showId === params.showId && existing.sessionKey === params.sessionKey) {
        this.locksById.delete(existingId);
      }
    }

    const record: SeatLockRecord = {
      lockId: params.lockId,
      showId: params.showId,
      seatCodes: uniqueCodes,
      sessionKey: params.sessionKey,
      userId: params.userId,
      createdAt: nowMs,
      expiresAt: nowMs + durationMs,
    };

    this.locksById.set(record.lockId, record);
    return { ok: true, lock: record };
  }

  releaseLock(lockId: string, sessionKey?: string): boolean {
    const lock = this.locksById.get(lockId);
    if (!lock) return false;
    if (sessionKey && lock.sessionKey !== sessionKey) return false;
    this.locksById.delete(lockId);
    return true;
  }

  getLock(lockId: string, nowMs: number = Date.now()): SeatLockRecord | undefined {
    this.purgeExpiredLocks(nowMs);
    return this.locksById.get(lockId);
  }

  /**
   * Atomically converts a valid non-expired lock into confirmed booked seats.
   * Guards against delayed payment confirmations arriving after expiry if another user booked the seat.
   */
  confirmLockToBooked(
    lockId: string,
    sessionKey: string,
    seatDefs: SeatDefinition[],
    nowMs: number = Date.now(),
  ): { ok: true; seatCodes: string[]; showId: string } | { ok: false; error: string } {
    this.purgeExpiredLocks(nowMs);
    const lock = this.locksById.get(lockId);
    if (!lock) {
      return { ok: false, error: 'Seat reservation expired. Please re-select your seats.' };
    }
    if (lock.sessionKey !== sessionKey) {
      return { ok: false, error: 'Unauthorized reservation owner.' };
    }

    const bookedSet = this.getBookedSet(lock.showId, seatDefs);
    for (const code of lock.seatCodes) {
      if (bookedSet.has(code)) {
        this.locksById.delete(lockId);
        return { ok: false, error: `Seat ${code} was already confirmed by another booking.` };
      }
    }

    for (const code of lock.seatCodes) {
      bookedSet.add(code);
    }
    this.locksById.delete(lockId);
    return { ok: true, seatCodes: lock.seatCodes, showId: lock.showId };
  }

  /** Releases booked seats when a confirmed booking is cancelled. */
  releaseBookedSeats(showId: string, seatCodes: string[]): void {
    const bookedSet = this.bookedByShow.get(showId);
    if (!bookedSet) return;
    for (const code of seatCodes) {
      bookedSet.delete(code);
    }
  }

  getAvailableSeatCount(showId: string, seatDefs: SeatDefinition[], nowMs: number = Date.now()): number {
    const states = this.getShowSeatStates(showId, seatDefs, undefined, nowMs);
    return states.filter((s) => s.status === 'available').length;
  }
}

/**
 * Pure server-side coupon validation & discount calculation.
 */
export function validateCouponForAmount(
  coupon: Coupon | undefined,
  subtotalInr: number,
  todayIso: string,
): { valid: true; discountInr: number; coupon: Coupon } | { valid: false; error: string } {
  if (!coupon) {
    return { valid: false, error: 'Invalid coupon code.' };
  }
  if (!coupon.isActive) {
    return { valid: false, error: 'This coupon is currently inactive.' };
  }
  if (coupon.expiresAt < todayIso) {
    return { valid: false, error: 'This coupon has expired.' };
  }
  if (coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, error: 'This coupon has reached its redemption limit.' };
  }
  if (subtotalInr < coupon.minBookingInr) {
    return {
      valid: false,
      error: `Minimum booking value of ₹${coupon.minBookingInr} required for ${coupon.code}.`,
    };
  }

  let discountInr = 0;
  if (coupon.discountType === 'flat') {
    discountInr = Math.min(coupon.discountValue, coupon.maxDiscountInr, subtotalInr);
  } else {
    discountInr = Math.min(
      Math.round((subtotalInr * coupon.discountValue) / 100),
      coupon.maxDiscountInr,
      subtotalInr,
    );
  }

  return { valid: true, discountInr, coupon };
}

/**
 * Pure checkout price calculator with convenience fee, GST, and optional discount.
 */
export function calculateBookingPricing(params: {
  seats: Array<{ priceInr: number }>;
  foodItems: FoodCartItem[];
  convenienceFeePerTicket?: number;
  gstRatePercent?: number;
  couponDiscountInr?: number;
}): PriceBreakdown {
  const convenienceFeePerTicket = params.convenienceFeePerTicket ?? 30;
  const gstRatePercent = params.gstRatePercent ?? 18;

  const ticketSubtotal = params.seats.reduce((sum, s) => sum + s.priceInr, 0);
  const foodSubtotal = params.foodItems.reduce((sum, f) => sum + f.priceInr * f.quantity, 0);
  const convenienceFee = params.seats.length * convenienceFeePerTicket;
  // GST: 18% on convenience fee + 5% on cinema food & beverages
  const gstAmount = Math.round((convenienceFee * gstRatePercent) / 100 + foodSubtotal * 0.05);
  const gross = ticketSubtotal + foodSubtotal + convenienceFee + gstAmount;
  const couponDiscount = Math.min(params.couponDiscountInr ?? 0, gross);
  const totalPayable = Math.max(0, gross - couponDiscount);

  return {
    ticketSubtotal,
    foodSubtotal,
    convenienceFee,
    gstAmount,
    couponDiscount,
    totalPayable,
  };
}
