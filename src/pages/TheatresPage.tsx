import React, { useEffect, useMemo, useState } from 'react';
import {
  Accessibility,
  ArrowLeft,
  Calendar,
  Car,
  Clock,
  MapPin,
  Star,
  Volume2,
} from 'lucide-react';
import { useCinevora } from '../context/CinevoraContext';
import { apiRequest, formatDuration, formatInr, formatShortDate } from '../lib/api';
import type { DailyTheatreSchedule, Movie, Theatre } from '../core/types';
import { PosterArt } from '../components/PosterArt';

interface TheatresPageProps {
  theatreSlug?: string;
}

export const TheatresPage: React.FC<TheatresPageProps> = ({ theatreSlug }) => {
  const { theatres, cities, selectedCity, setSelectedCity, advanceDates, today, navigate } =
    useCinevora();

  const selectedTheatre = useMemo(
    () => (theatreSlug ? theatres.find((t) => t.slug === theatreSlug || t.id === theatreSlug) : undefined),
    [theatres, theatreSlug],
  );

  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [scheduleData, setScheduleData] = useState<{
    schedule: DailyTheatreSchedule;
    movies: Movie[];
    theatre: Theatre;
  } | null>(null);
  const [loadingSchedule, setLoadingSchedule] = useState(false);

  useEffect(() => {
    if (advanceDates.length > 0 && !advanceDates.includes(selectedDate)) {
      setSelectedDate(advanceDates[0]);
    }
  }, [advanceDates, selectedDate]);

  useEffect(() => {
    if (!selectedTheatre) return;
    let active = true;
    setLoadingSchedule(true);
    apiRequest<{ schedule: DailyTheatreSchedule; movies: Movie[]; theatre: Theatre }>(
      `/api/schedules/theatre/${selectedTheatre.id}?date=${selectedDate}`,
    )
      .then((res) => {
        if (active) setScheduleData(res);
      })
      .finally(() => {
        if (active) setLoadingSchedule(false);
      });
    return () => {
      active = false;
    };
  }, [selectedTheatre, selectedDate]);

  // VIEW B: Theatre Details + Daily 3-Movie Rotated Schedule
  if (selectedTheatre) {
    return (
      <div className="mx-auto max-w-[1380px] px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        <button
          type="button"
          onClick={() => navigate('/theatres')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-white/70 hover:text-white cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>All Theatres</span>
        </button>

        {/* Theatre Hero Summary */}
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#18181F] grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 min-h-[240px]">
            <img
              src={selectedTheatre.imageUrl}
              alt={selectedTheatre.name}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-5">
            <div>
              <p className="text-xs font-medium text-[#F5C518]">
                {selectedTheatre.city} · {selectedTheatre.area} · Demo Theatre
              </p>
              <h1 className="mt-1 font-display text-3xl font-extrabold text-white">
                {selectedTheatre.name}
              </h1>
              <p className="mt-2 flex items-start gap-2 text-sm text-white/65">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#E50914]" />
                <span>{selectedTheatre.address}</span>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
              <div className="rounded-xl border border-white/8 bg-[#101014] p-3">
                <Volume2 className="h-4 w-4 text-[#F5C518]" />
                <p className="mt-1.5 font-semibold text-white">Audio</p>
                <p className="text-white/60 truncate">{selectedTheatre.soundSystem}</p>
              </div>
              <div className="rounded-xl border border-white/8 bg-[#101014] p-3">
                <Car className="h-4 w-4 text-[#22C55E]" />
                <p className="mt-1.5 font-semibold text-white">Parking</p>
                <p className="text-white/60">{selectedTheatre.parkingAvailable ? 'Available On-Site' : 'Street'}</p>
              </div>
              <div className="rounded-xl border border-white/8 bg-[#101014] p-3">
                <Accessibility className="h-4 w-4 text-[#22C55E]" />
                <p className="mt-1.5 font-semibold text-white">Accessibility</p>
                <p className="text-white/60">Wheelchair Seating</p>
              </div>
              <div className="rounded-xl border border-white/8 bg-[#101014] p-3">
                <Star className="h-4 w-4 fill-[#F5C518] text-[#F5C518]" />
                <p className="mt-1.5 font-semibold text-white">Rating</p>
                <p className="font-mono text-white/80 tabular-nums">{selectedTheatre.rating.toFixed(1)} / 5.0</p>
              </div>
            </div>

            <div className="text-xs text-white/65">
              <span className="text-white/45">Facilities:</span> {selectedTheatre.facilities.join(' · ')}
            </div>
          </div>
        </div>

        {/* 7-Day Date Selector (Asia/Kolkata Automatic Rotation) */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#F5C518]">
                Automatic Daily Movie Rotation (Asia/Kolkata) · 3 Scheduled Movies Per Day
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">
                Select Date & Show Timing
              </h2>
            </div>
            <p className="text-xs text-white/55">
              Each new day sequentially rotates 1 movie across Screens 1–3 without affecting confirmed bookings.
            </p>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-2">
            {advanceDates.map((dateIso, idx) => {
              const { dayName, dayNum, monthName } = formatShortDate(dateIso);
              const active = selectedDate === dateIso;
              return (
                <button
                  key={dateIso}
                  type="button"
                  onClick={() => setSelectedDate(dateIso)}
                  className={`flex min-w-[82px] flex-col items-center rounded-xl border px-4 py-2.5 transition-colors cursor-pointer ${
                    active
                      ? 'border-[#E50914] bg-[#E50914] text-white'
                      : 'border-white/10 bg-[#18181F] text-white/75 hover:border-white/25'
                  }`}
                >
                  <span className="text-[11px] font-medium">{idx === 0 ? 'Today' : dayName}</span>
                  <span className="font-display text-lg font-bold tabular-nums">{dayNum}</span>
                  <span className="text-[11px] opacity-80">{monthName}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Exactly 3 Scheduled Movies for Selected Date */}
        {loadingSchedule || !scheduleData ? (
          <div className="grid grid-cols-1 gap-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-44 animate-pulse rounded-2xl bg-[#18181F]" />
            ))}
          </div>
        ) : (
          <div className="space-y-5">
            {scheduleData.movies.map((movie, idx) => {
              const movieShows = scheduleData.schedule.shows.filter((s) => s.movieId === movie.id);
              const screen = selectedTheatre.screens[idx] ?? selectedTheatre.screens[0];
              return (
                <div
                  key={movie.id}
                  className="grid grid-cols-1 gap-5 rounded-2xl border border-white/10 bg-[#18181F] p-5 md:grid-cols-12"
                >
                  <div className="flex gap-4 md:col-span-5">
                    <button
                      type="button"
                      onClick={() => navigate(`/movie/${movie.slug}`)}
                      className="shrink-0 cursor-pointer"
                    >
                      <PosterArt movie={movie} className="h-32 w-24 rounded-lg" />
                    </button>
                    <div className="space-y-1.5">
                      <p className="font-mono text-[11px] text-[#F5C518]">
                        Screen {screen.screenNumber} · {screen.format}
                      </p>
                      <button
                        type="button"
                        onClick={() => navigate(`/movie/${movie.slug}`)}
                        className="text-left font-display text-xl font-bold text-white hover:text-[#E50914] cursor-pointer"
                      >
                        {movie.title}
                      </button>
                      <p className="text-xs text-white/60">
                        {movie.category} · {movie.language} · {formatDuration(movie.durationMins)}
                      </p>
                      <p className="font-mono text-xs text-white/55 tabular-nums">
                        {formatInr(screen.pricing.Silver)} – {formatInr(screen.pricing['VIP Recliner'])}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col justify-center md:col-span-7">
                    <p className="mb-2.5 flex items-center gap-1.5 text-xs text-white/55">
                      <Clock className="h-3.5 w-3.5 text-[#E50914]" />
                      <span>Click a showtime to open the 150-seat interactive auditorium</span>
                    </p>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {movieShows.map((sh) => {
                        const disabled = sh.status !== 'scheduled';
                        const fillingFast = sh.availableSeats < 40;
                        return (
                          <button
                            key={sh.id}
                            type="button"
                            disabled={disabled}
                            onClick={() => navigate(`/seats/${encodeURIComponent(sh.id)}`)}
                            className={`flex flex-col items-center rounded-xl border px-3 py-3 transition-colors ${
                              disabled
                                ? 'border-white/10 bg-[#101014] opacity-45 cursor-not-allowed'
                                : 'border-[#22C55E]/40 bg-[#101014] hover:border-[#22C55E] hover:bg-[#22C55E]/10 cursor-pointer'
                            }`}
                          >
                            <span className="font-mono text-sm font-bold text-white tabular-nums">
                              {sh.startTime}
                            </span>
                            <span
                              className={`mt-1 text-[11px] font-medium tabular-nums ${
                                disabled
                                  ? 'text-white/45'
                                  : fillingFast
                                    ? 'text-[#F5C518]'
                                    : 'text-[#22C55E]'
                              }`}
                            >
                              {disabled ? sh.status : `${sh.availableSeats} seats left`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // VIEW A: Theatres Directory across all 4 cities (20 Demo Theatres)
  const cityTheatres = theatres.filter((t) => t.city === selectedCity);

  return (
    <div className="mx-auto max-w-[1380px] px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/8 pb-6">
        <div>
          <p className="text-xs font-medium text-[#F5C518]">
            20 Demo Multiplexes Across 4 Gujarat Cities · 3–5 Screens Each
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-white sm:text-4xl">
            Theatres in {selectedCity}
          </h1>
        </div>

        {/* City Segmented Switcher */}
        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-[#18181F] p-1">
          {cities.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setSelectedCity(c)}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                selectedCity === c ? 'bg-[#E50914] text-white' : 'text-white/70 hover:text-white'
              }`}
            >
              {c} ({theatres.filter((t) => t.city === c).length})
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {cityTheatres.map((th) => {
          const minPrice = Math.min(...th.screens.map((s) => s.pricing.Silver));
          const maxPrice = Math.max(...th.screens.map((s) => s.pricing['VIP Recliner']));
          return (
            <article
              key={th.id}
              className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#18181F] p-6 hover:border-white/25 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#F5C518]">{th.area} · {th.city}</p>
                    <button
                      type="button"
                      onClick={() => navigate(`/theatre/${th.slug}`)}
                      className="mt-0.5 text-left font-display text-xl font-bold text-white hover:text-[#E50914] transition-colors cursor-pointer"
                    >
                      {th.name}
                    </button>
                  </div>
                  <span className="flex items-center gap-1 font-mono text-xs font-semibold text-[#F5C518] tabular-nums">
                    <Star className="h-3.5 w-3.5 fill-[#F5C518]" />
                    {th.rating.toFixed(1)}
                  </span>
                </div>

                <p className="mt-2 flex items-start gap-1.5 text-xs text-white/60">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E50914]" />
                  <span>{th.address}</span>
                </p>

                <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg border border-white/8 bg-[#101014] p-3">
                    <p className="text-white/50">Screens & Formats</p>
                    <p className="mt-0.5 font-semibold text-white">
                      {th.screens.length} Screens · {th.formats.join(' / ')}
                    </p>
                  </div>
                  <div className="rounded-lg border border-white/8 bg-[#101014] p-3">
                    <p className="text-white/50">Ticket Range</p>
                    <p className="mt-0.5 font-mono font-semibold text-white tabular-nums">
                      {formatInr(minPrice)} – {formatInr(maxPrice)}
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-xs text-white/60">
                  Sound: {th.soundSystem} · {th.facilities.slice(0, 3).join(' · ')}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-white/8 pt-4">
                <span className="text-xs font-medium text-[#22C55E]">
                  3 Rotated Movies · 7-Day Advance Booking
                </span>
                <button
                  type="button"
                  onClick={() => navigate(`/theatre/${th.slug}`)}
                  className="flex items-center gap-1.5 rounded-lg bg-[#E50914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C80812] cursor-pointer"
                >
                  <Calendar className="h-3.5 w-3.5" />
                  <span>See Shows & Book</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
