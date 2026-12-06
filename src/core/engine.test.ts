import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COMING_SOON_MOVIES,
  INITIAL_COUPONS,
  INITIAL_FOOD_PRODUCTS,
  INITIAL_THEATRES,
  NOW_SHOWING_MOVIES,
} from './catalog';
import {
  buildDailyTheatreSchedule,
  DEFAULT_ROTATION_CONFIG,
  getAdvanceDates,
  getScheduledMovieIdsForTheatreDate,
  validateShowTimingsNoOverlap,
} from './rotation';
import {
  calculateBookingPricing,
  generateAuditoriumSeats,
  SeatInventoryEngine,
  validateCouponForAmount,
} from './seats';

test('catalog satisfies exact movie, theatre, city, and food counts', () => {
  assert.equal(NOW_SHOWING_MOVIES.length, 100);
  assert.equal(COMING_SOON_MOVIES.length, 10);
  assert.equal(INITIAL_THEATRES.length, 20);
  assert.equal(INITIAL_FOOD_PRODUCTS.length, 20);

  for (const city of ['Surat', 'Ahmedabad', 'Vadodara', 'Rajkot'] as const) {
    assert.equal(
      INITIAL_THEATRES.filter((t) => t.city === city).length,
      5,
      `Expected 5 theatres in ${city}`,
    );
  }
});

test('daily movie rotation assigns exactly 3 Now Showing movies and rotates 1 per day deterministically', () => {
  const allMovies = [...NOW_SHOWING_MOVIES, ...COMING_SOON_MOVIES];
  const comingSoonIds = new Set(COMING_SOON_MOVIES.map((m) => m.id));
  const theatre = INITIAL_THEATRES[0];

  const day1A = getScheduledMovieIdsForTheatreDate(0, theatre.id, '2026-12-06', allMovies);
  const day1B = getScheduledMovieIdsForTheatreDate(0, theatre.id, '2026-12-06', allMovies);
  assert.deepEqual(day1A.movieIds, day1B.movieIds, 'Must not change across reloads');
  assert.equal(day1A.movieIds.length, 3);
  assert.equal(new Set(day1A.movieIds).size, 3);

  for (const id of day1A.movieIds) {
    assert.equal(comingSoonIds.has(id), false, 'Coming Soon movies must be excluded');
  }

  const day2 = getScheduledMovieIdsForTheatreDate(0, theatre.id, '2026-12-07', allMovies);
  const overlap = day1A.movieIds.filter((id) => day2.movieIds.includes(id));
  assert.equal(overlap.length, 2, 'Next day must keep 2 movies and replace exactly 1 movie');

  const schedule = buildDailyTheatreSchedule(theatre, 0, '2026-12-06', allMovies);
  assert.equal(schedule.shows.length, 12, '3 movies × 4 default shows = 12 shows');
  assert.equal(getAdvanceDates(7).length, 7);
});

test('show timing validator detects overlaps including cleaning interval', () => {
  const valid = validateShowTimingsNoOverlap(DEFAULT_ROTATION_CONFIG.defaultShowTimes, 150, 30);
  assert.equal(valid.valid, true);

  const overlap = validateShowTimingsNoOverlap(['10:00 AM', '12:00 PM'], 135, 30);
  assert.equal(overlap.valid, false);
});

test('default auditorium generates 150 seats with exact tier counts and prices', () => {
  const seats = generateAuditoriumSeats();
  assert.equal(seats.length, 150);
  assert.equal(seats.filter((s) => s.tier === 'Silver' && s.priceInr === 150).length, 50);
  assert.equal(seats.filter((s) => s.tier === 'Gold' && s.priceInr === 250).length, 50);
  assert.equal(seats.filter((s) => s.tier === 'Platinum' && s.priceInr === 350).length, 30);
  assert.equal(seats.filter((s) => s.tier === 'VIP Recliner' && s.priceInr === 450).length, 20);
});

test('seat lock engine prevents double booking, expires stale locks, and confirms atomically', () => {
  const engine = new SeatInventoryEngine();
  const seats = generateAuditoriumSeats();
  const showId = 'SH-test-show-1';
  const initialStates = engine.getShowSeatStates(showId, seats, 'sess-A', 1000);
  const freeSeats = initialStates.filter((s) => s.status === 'available').slice(0, 2);
  const codes = freeSeats.map((s) => s.code);

  const lockA = engine.lockSeats({
    showId,
    seatCodes: codes,
    seatDefs: seats,
    sessionKey: 'sess-A',
    lockId: 'lock-A',
    nowMs: 1000,
    durationMs: 300_000,
  });
  assert.equal(lockA.ok, true);

  // User B tries to lock same seat while User A's lock is active
  const lockB = engine.lockSeats({
    showId,
    seatCodes: [codes[0]],
    seatDefs: seats,
    sessionKey: 'sess-B',
    lockId: 'lock-B',
    nowMs: 2000,
  });
  assert.equal(lockB.ok, false);

  // After 5-minute expiration, User B CAN lock the seat
  const lockBAfterExpiry = engine.lockSeats({
    showId,
    seatCodes: [codes[0]],
    seatDefs: seats,
    sessionKey: 'sess-B',
    lockId: 'lock-B2',
    nowMs: 301_500,
  });
  assert.equal(lockBAfterExpiry.ok, true);

  // Confirm User B's booking
  const confirmed = engine.confirmLockToBooked('lock-B2', 'sess-B', seats, 302_000);
  assert.equal(confirmed.ok, true);

  // Now nobody can lock that confirmed seat
  const lockCAfterConfirm = engine.lockSeats({
    showId,
    seatCodes: [codes[0]],
    seatDefs: seats,
    sessionKey: 'sess-C',
    lockId: 'lock-C',
    nowMs: 303_000,
  });
  assert.equal(lockCAfterConfirm.ok, false);
});

test('coupon validation and checkout pricing math are accurate', () => {
  const first100 = INITIAL_COUPONS.find((c) => c.code === 'FIRST100');
  const failMin = validateCouponForAmount(first100, 200, '2026-12-06');
  assert.equal(failMin.valid, false);

  const okFlat = validateCouponForAmount(first100, 500, '2026-12-06');
  assert.equal(okFlat.valid, true);
  if (okFlat.valid) {
    assert.equal(okFlat.discountInr, 100);
  }

  const pricing = calculateBookingPricing({
    seats: [{ priceInr: 250 }, { priceInr: 250 }],
    foodItems: [{ productId: 'fd-01', name: 'Classic Popcorn', priceInr: 150, quantity: 2 }],
    convenienceFeePerTicket: 30,
    gstRatePercent: 18,
    couponDiscountInr: 100,
  });

  // tickets=500, food=300, fee=60, gst=round(60*0.18 + 300*0.05)=round(10.8+15)=26, gross=886, total=786
  assert.equal(pricing.ticketSubtotal, 500);
  assert.equal(pricing.foodSubtotal, 300);
  assert.equal(pricing.convenienceFee, 60);
  assert.equal(pricing.gstAmount, 26);
  assert.equal(pricing.couponDiscount, 100);
  assert.equal(pricing.totalPayable, 786);
});
