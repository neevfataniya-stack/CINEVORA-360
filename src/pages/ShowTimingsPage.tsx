import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Calendar, Clock, MapPin } from 'lucide-react';
import { useCinevora } from '../context/CinevoraContext';
import { apiRequest, formatDuration, formatInr, formatShortDate } from '../lib/api';
import type { CityName, Movie, ScheduledShow } from '../core/types';
import { PosterArt } from '../components/PosterArt';

interface ShowTimingsPageProps {
  movieSlug: string;
}

export const ShowTimingsPage: React.FC<ShowTimingsPageProps> = ({ movieSlug }) => {
  const {
    movies,
    cities,
    selectedCity,
    setSelectedCity,
    advanceDates,
    today,
    navigate,
    clearDraftAndReleaseLock,
  } = useCinevora();

  const movie = useMemo(
    () => movies.find((m) => m.slug === movieSlug || m.id === movieSlug),
    [movies, movieSlug],
  );

  const [selectedDate, setSelectedDate] = useState(today);
  const [selectedLanguage, setSelectedLanguage] = useState<string>('All');
  const [selectedFormat, setSelectedFormat] = useState<string>('All');
  const [shows, setShows] = useState<ScheduledShow[]>([]);
  const [loading, setLoading] = useState(true);
  const [lockedReason, setLockedReason] = useState<string | null>(null);

  useEffect(() => {
    clearDraftAndReleaseLock();
  }, [movieSlug, selectedCity, selectedDate]);

  useEffect(() => {
    if (!movie) return;
    let active = true;
    setLoading(true);
    apiRequest<{ movie: Movie; shows: ScheduledShow[]; bookingLockedReason?: string }>(
      `/api/schedules/movie/${movie.id}?city=${encodeURIComponent(selectedCity)}&date=${selectedDate}`,
    )
      .then((res) => {
        if (!active) return;
        setShows(res.shows);
        setLockedReason(res.bookingLockedReason || null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [movie, selectedCity, selectedDate]);

  if (!movie) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-white">Movie Not Found</h1>
        <button
          type="button"
          onClick={() => navigate('/movies')}
          className="mt-4 rounded-lg bg-[#E50914] px-5 py-2.5 text-xs font-semibold text-white cursor-pointer"
        >
          Back to Catalogue
        </button>
      </div>
    );
  }

  const filteredShows = shows.filter((sh) => {
    if (selectedLanguage !== 'All' && sh.language !== selectedLanguage) return false;
    if (selectedFormat !== 'All' && sh.format !== selectedFormat) return false;
    return true;
  });

  // Group shows by theatre
  const groupedByTheatre = useMemo(() => {
    const map = new Map<string, { theatreName: string; theatreId: string; shows: ScheduledShow[] }>();
    for (const sh of filteredShows) {
      const entry = map.get(sh.theatreId) ?? {
        theatreName: sh.theatreName,
        theatreId: sh.theatreId,
        shows: [],
      };
      entry.shows.push(sh);
      map.set(sh.theatreId, entry);
    }
    return Array.from(map.values());
  }, [filteredShows]);

  return (
    <div className="mx-auto max-w-[1380px] px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Top Movie Banner Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/8 pb-6">
        <div className="flex items-center gap-4">
          <PosterArt movie={movie} className="h-24 w-16 shrink-0 rounded-lg" />
          <div>
            <button
              type="button"
              onClick={() => navigate(`/movie/${movie.slug}`)}
              className="mb-1 inline-flex items-center gap-1 text-xs text-white/60 hover:text-white cursor-pointer"
            >
              <ArrowLeft className="h-3 w-3" />
              <span>Movie Details</span>
            </button>
            <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
              {movie.title}
            </h1>
            <p className="mt-0.5 text-xs text-white/60">
              {movie.category} · {movie.ageRating} · {formatDuration(movie.durationMins)} ·{' '}
              {movie.formats.join(' / ')}
            </p>
          </div>
        </div>

        {/* City Selector */}
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-[#E50914]" />
          <label htmlFor="showtime-city" className="sr-only">
            Select City
          </label>
          <select
            id="showtime-city"
            value={selectedCity}
            onChange={(e) => setSelectedCity(e.target.value as CityName)}
            className="h-10 rounded-lg border border-white/15 bg-[#18181F] px-3 text-sm font-medium text-white"
          >
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 7-Day Date Strip + Language/Format Filters */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {advanceDates.map((dateIso, idx) => {
            const { dayName, dayNum, monthName } = formatShortDate(dateIso);
            const active = selectedDate === dateIso;
            return (
              <button
                key={dateIso}
                type="button"
                onClick={() => setSelectedDate(dateIso)}
                className={`flex min-w-[78px] flex-col items-center rounded-xl border px-3.5 py-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#E50914] bg-[#E50914] text-white'
                    : 'border-white/10 bg-[#18181F] text-white/75 hover:border-white/25'
                }`}
              >
                <span className="text-[11px]">{idx === 0 ? 'Today' : dayName}</span>
                <span className="font-display text-base font-bold tabular-nums">{dayNum}</span>
                <span className="text-[11px] opacity-80">{monthName}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by language"
            value={selectedLanguage}
            onChange={(e) => setSelectedLanguage(e.target.value)}
            className="h-9 rounded-lg border border-white/12 bg-[#18181F] px-3 text-xs text-white"
          >
            <option value="All">All Languages</option>
            {movie.languages.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by format"
            value={selectedFormat}
            onChange={(e) => setSelectedFormat(e.target.value)}
            className="h-9 rounded-lg border border-white/12 bg-[#18181F] px-3 text-xs text-white"
          >
            <option value="All">All Formats</option>
            {movie.formats.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Theatre Showtimes List */}
      {lockedReason ? (
        <div className="rounded-2xl border border-[#F5C518]/30 bg-[#18181F] p-10 text-center">
          <Calendar className="mx-auto h-8 w-8 text-[#F5C518]" />
          <h2 className="mt-3 font-display text-xl font-bold text-white">Booking Not Open Yet</h2>
          <p className="mt-1.5 text-sm text-white/65">{lockedReason}</p>
          <button
            type="button"
            onClick={() => navigate(`/movie/${movie.slug}`)}
            className="mt-5 rounded-lg bg-[#E50914] px-5 py-2.5 text-xs font-semibold text-white cursor-pointer"
          >
            Return to Movie Details
          </button>
        </div>
      ) : loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-32 animate-pulse rounded-2xl bg-[#18181F]" />
          ))}
        </div>
      ) : groupedByTheatre.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#18181F] p-10 text-center">
          <Clock className="mx-auto h-8 w-8 text-white/40" />
          <h2 className="mt-3 font-display text-lg font-bold text-white">No Matching Shows</h2>
          <p className="mt-1 text-sm text-white/60">
            Try resetting the language or format filter, or choosing another date.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedByTheatre.map((group) => (
            <div
              key={group.theatreId}
              className="rounded-2xl border border-white/10 bg-[#18181F] p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 pb-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-white">{group.theatreName}</h2>
                  <p className="mt-0.5 text-xs text-white/55">
                    {selectedCity} · {group.shows[0].screenName} ·{' '}
                    <span className="font-mono tabular-nums">
                      {formatInr(group.shows[0].priceMin)} – {formatInr(group.shows[0].priceMax)}
                    </span>
                  </p>
                </div>
                <span className="text-xs text-white/55">Instant QR Ticket · M-Ticket Ready</span>
              </div>

              <div className="mt-4 flex flex-wrap gap-3">
                {group.shows.map((sh) => {
                  const disabled = sh.status !== 'scheduled';
                  return (
                    <button
                      key={sh.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => navigate(`/seats/${encodeURIComponent(sh.id)}`)}
                      className={`flex min-w-[126px] flex-col items-center rounded-xl border px-4 py-3 transition-colors ${
                        disabled
                          ? 'border-white/10 bg-[#101014] opacity-40 cursor-not-allowed'
                          : 'border-[#22C55E]/45 bg-[#101014] hover:border-[#22C55E] hover:bg-[#22C55E]/10 cursor-pointer'
                      }`}
                    >
                      <span className="font-mono text-sm font-bold text-white tabular-nums">
                        {sh.startTime}
                      </span>
                      <span className="mt-0.5 text-[11px] text-white/60">
                        Screen {sh.screenNumber} · {sh.format}
                      </span>
                      <span
                        className={`mt-1 text-[11px] font-medium tabular-nums ${
                          disabled ? 'text-white/45' : 'text-[#22C55E]'
                        }`}
                      >
                        {disabled ? sh.status : `${sh.availableSeats} available`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
