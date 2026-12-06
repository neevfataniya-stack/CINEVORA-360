import type {
  DailyTheatreSchedule,
  Movie,
  RotationConfig,
  ScheduledShow,
  Theatre,
} from './types';

export const DEFAULT_ROTATION_CONFIG: RotationConfig = {
  enabled: true,
  timezone: 'Asia/Kolkata',
  moviesPerTheatrePerDay: 3,
  dailyReplacements: 1,
  rotationFrequencyDays: 1,
  defaultShowTimes: ['10:00 AM', '02:00 PM', '06:00 PM', '10:00 PM'],
  cleaningIntervalMins: 30,
  advanceDays: 7,
};

/**
 * Returns today's date string (YYYY-MM-DD) in Asia/Kolkata timezone.
 */
export function getTodayKolkataDate(referenceDate: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(referenceDate);
}

/**
 * Adds N days to an ISO YYYY-MM-DD date string deterministically.
 */
export function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

/**
 * Returns the next N advance booking dates starting from today in Asia/Kolkata.
 */
export function getAdvanceDates(
  daysCount: number = 7,
  referenceDate: Date = new Date(),
): string[] {
  const today = getTodayKolkataDate(referenceDate);
  const dates: string[] = [];
  for (let i = 0; i < daysCount; i++) {
    dates.push(addDaysIso(today, i));
  }
  return dates;
}

/**
 * Computes a deterministic integer day number from an ISO YYYY-MM-DD string.
 */
export function isoDateToDayNumber(isoDate: string): number {
  const [y, m, d] = isoDate.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}

/**
 * Parses a time string like "10:00 AM" or "02:00 PM" into minutes from midnight.
 */
export function parseShowTimeToMinutes(timeStr: string): number {
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return 0;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const period = match[3].toUpperCase();
  if (period === 'PM' && hours !== 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

/**
 * Validates that show timings on a single screen do not overlap given movie duration and cleaning interval.
 */
export function validateShowTimingsNoOverlap(
  showTimes: string[],
  movieDurationMins: number,
  cleaningIntervalMins: number = 30,
): { valid: boolean; conflict?: string } {
  const sorted = [...showTimes]
    .map((t) => ({ label: t, mins: parseShowTimeToMinutes(t) }))
    .sort((a, b) => a.mins - b.mins);

  for (let i = 0; i < sorted.length - 1; i++) {
    const endOfCurrent = sorted[i].mins + movieDurationMins + cleaningIntervalMins;
    if (endOfCurrent > sorted[i + 1].mins) {
      return {
        valid: false,
        conflict: `Show at ${sorted[i].label} (${movieDurationMins}m + ${cleaningIntervalMins}m cleaning) overlaps with ${sorted[i + 1].label}`,
      };
    }
  }
  return { valid: true };
}

export type ScheduleOverrideMap = Record<string, [string, string, string]>; // key: `${theatreId}::${date}`

/**
 * Deterministic daily movie rotation algorithm:
 * - Selects strictly from `now_showing` movies (excludes `coming_soon`).
 * - Assigns exactly 3 movies per theatre per day across Screens 1, 2, 3.
 * - On consecutive days (when rotation is enabled), shifts window by 1 movie sequentially:
 *   Day D has [i, i+1, i+2], Day D+1 has [i+1, i+2, i+3], replacing exactly 1 movie per day.
 * - Never changes randomly on page reload.
 * - Respects saved manual overrides (e.g. from Super Admin for unbooked future dates).
 */
export function getScheduledMovieIdsForTheatreDate(
  theatreIndex: number,
  theatreId: string,
  date: string,
  allMovies: Movie[],
  config: RotationConfig = DEFAULT_ROTATION_CONFIG,
  overrides: ScheduleOverrideMap = {},
): { movieIds: [string, string, string]; isManualOverride: boolean } {
  const overrideKey = `${theatreId}::${date}`;
  const eligible = allMovies.filter((m) => m.status === 'now_showing');
  const eligibleSet = new Set(eligible.map((m) => m.id));

  if (overrides[overrideKey]) {
    const ov = overrides[overrideKey];
    if (ov.length === 3 && ov.every((id) => eligibleSet.has(id))) {
      return { movieIds: ov, isManualOverride: true };
    }
  }

  if (eligible.length < 3) {
    throw new Error('At least 3 Now Showing movies are required for daily theatre scheduling.');
  }

  // Anchor epoch day so indices stay deterministic and small
  const epochOffset = isoDateToDayNumber(date) - isoDateToDayNumber('2026-12-01');
  const rotationSteps = config.enabled
    ? Math.floor(epochOffset / Math.max(1, config.rotationFrequencyDays)) *
      config.dailyReplacements
    : 0;

  // Offset each theatre uniquely so a city's 5 theatres showcase a rich variety across the 100-movie catalogue
  const baseIndex =
    (((theatreIndex * 5 + rotationSteps) % eligible.length) + eligible.length) %
    eligible.length;

  const m1 = eligible[baseIndex % eligible.length].id;
  const m2 = eligible[(baseIndex + 1) % eligible.length].id;
  const m3 = eligible[(baseIndex + 2) % eligible.length].id;

  return { movieIds: [m1, m2, m3], isManualOverride: false };
}

/**
 * Generates deterministic shows for a theatre on a specific date.
 * 3 assigned movies × 4 default showtimes = 12 shows/theatre/day with unique deterministic Show IDs.
 */
export function buildDailyTheatreSchedule(
  theatre: Theatre,
  theatreIndex: number,
  date: string,
  allMovies: Movie[],
  config: RotationConfig = DEFAULT_ROTATION_CONFIG,
  overrides: ScheduleOverrideMap = {},
  seatAvailabilityLookup?: (showId: string, totalSeats: number) => number,
  cancelledShowIds?: Set<string>,
): DailyTheatreSchedule {
  const { movieIds, isManualOverride } = getScheduledMovieIdsForTheatreDate(
    theatreIndex,
    theatre.id,
    date,
    allMovies,
    config,
    overrides,
  );

  const movieMap = new Map(allMovies.map((m) => [m.id, m]));
  const shows: ScheduledShow[] = [];

  movieIds.forEach((movieId, idx) => {
    const movie = movieMap.get(movieId);
    const screen = theatre.screens[idx] ?? theatre.screens[0];
    if (!movie || !screen) return;

    const prices = Object.values(screen.pricing);
    const priceMin = Math.min(...prices);
    const priceMax = Math.max(...prices);

    config.defaultShowTimes.forEach((startTime, slotIndex) => {
      const showId = `SH-${theatre.id}-${date}-S${screen.screenNumber}-T${slotIndex + 1}`;
      const availableSeats = seatAvailabilityLookup
        ? seatAvailabilityLookup(showId, screen.totalSeats)
        : Math.max(12, screen.totalSeats - ((theatreIndex * 7 + slotIndex * 5 + idx * 3) % 32));
      const isCancelled = cancelledShowIds?.has(showId) ?? false;
      const status: ScheduledShow['status'] = isCancelled
        ? 'cancelled'
        : availableSeats <= 0
          ? 'sold_out'
          : 'scheduled';

      shows.push({
        id: showId,
        theatreId: theatre.id,
        theatreName: theatre.name,
        city: theatre.city,
        screenId: screen.id,
        screenNumber: screen.screenNumber,
        screenName: screen.name,
        movieId: movie.id,
        movieTitle: movie.title,
        date,
        startTime,
        language: movie.language,
        format: screen.format,
        priceMin,
        priceMax,
        totalSeats: screen.totalSeats,
        availableSeats,
        status,
        isManualOverride,
      });
    });
  });

  return {
    theatreId: theatre.id,
    date,
    movieIds,
    shows,
    isManualOverride,
  };
}

/**
 * Finds all shows for a specific Now Showing movie in a given city and date.
 * If a movie isn't in the strict 3-movie primary screens of a city's theatres on that date,
 * we also check extra screens (Screens 4 & 5 on larger multiplexes) deterministically so
 * every one of the 100 Now Showing movies is bookable across the 4 cities!
 */
export function getShowsForMovieInCity(
  movie: Movie,
  city: Theatre['city'],
  date: string,
  theatres: Theatre[],
  allMovies: Movie[],
  config: RotationConfig = DEFAULT_ROTATION_CONFIG,
  overrides: ScheduleOverrideMap = {},
  seatAvailabilityLookup?: (showId: string, totalSeats: number) => number,
  cancelledShowIds?: Set<string>,
): ScheduledShow[] {
  if (movie.status !== 'now_showing') return [];

  const cityTheatres = theatres.filter((t) => t.city === city);
  const matchingShows: ScheduledShow[] = [];

  cityTheatres.forEach((theatre) => {
    const globalIdx = theatres.findIndex((t) => t.id === theatre.id);
    const daily = buildDailyTheatreSchedule(
      theatre,
      globalIdx,
      date,
      allMovies,
      config,
      overrides,
      seatAvailabilityLookup,
      cancelledShowIds,
    );
    const primaryMatches = daily.shows.filter((s) => s.movieId === movie.id);
    matchingShows.push(...primaryMatches);
  });

  // If this specific catalogue title isn't on Screens 1-3 in this city today,
  // schedule it deterministically on Flagship/Prime auxiliary Screens 4 & 5 so all 100 Now Showing movies are bookable!
  if (matchingShows.length === 0) {
    const auxTheatres = cityTheatres.filter((t) => t.screens.length >= 4).slice(0, 2);
    const fallbackTheatres = auxTheatres.length > 0 ? auxTheatres : cityTheatres.slice(0, 2);

    fallbackTheatres.forEach((theatre, tIdx) => {
      const screen = theatre.screens[theatre.screens.length - 1];
      const prices = Object.values(screen.pricing);
      const priceMin = Math.min(...prices);
      const priceMax = Math.max(...prices);
      const auxTimes = ['09:00 AM', '12:00 PM', '03:00 PM', '06:00 PM', '09:00 PM'];
      // Pick 3 non-overlapping times cleanly
      const selectedTimes = [auxTimes[0], auxTimes[2], auxTimes[4]];

      selectedTimes.forEach((startTime, slotIdx) => {
        const showId = `SH-${theatre.id}-${date}-AUX-${movie.id}-T${slotIdx + 1}`;
        const availableSeats = seatAvailabilityLookup
          ? seatAvailabilityLookup(showId, screen.totalSeats)
          : Math.max(20, screen.totalSeats - ((movie.posterSeed + tIdx * 9 + slotIdx * 4) % 28));
        const isCancelled = cancelledShowIds?.has(showId) ?? false;

        matchingShows.push({
          id: showId,
          theatreId: theatre.id,
          theatreName: theatre.name,
          city: theatre.city,
          screenId: screen.id,
          screenNumber: screen.screenNumber,
          screenName: screen.name,
          movieId: movie.id,
          movieTitle: movie.title,
          date,
          startTime,
          language: movie.language,
          format: movie.formats.includes(screen.format) ? screen.format : movie.formats[0] ?? '2D',
          priceMin,
          priceMax,
          totalSeats: screen.totalSeats,
          availableSeats,
          status: isCancelled ? 'cancelled' : availableSeats <= 0 ? 'sold_out' : 'scheduled',
          isManualOverride: false,
        });
      });
    });
  }

  return matchingShows;
}
