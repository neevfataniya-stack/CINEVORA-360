import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Box,
  Clock,
  DoorOpen,
  Grid,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useCinevora } from '../context/CinevoraContext';
import { apiRequest, formatInr } from '../lib/api';
import type { Movie, ScheduledShow, ScreenConfig, SeatTier, ShowSeatState, Theatre } from '../core/types';
import { Theatre3DPreview } from '../components/Theatre3DPreview';

interface SeatSelectionPageProps {
  showId: string;
}

interface ShowSeatsResponse {
  show: ScheduledShow;
  theatre: Theatre;
  screen: ScreenConfig;
  movie: Movie;
  seats: ShowSeatState[];
  availableCount: number;
  lockDurationSeconds: number;
}

const CinemaChairIcon: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M6 7.5C6 5.843 7.343 4.5 9 4.5h6c1.657 0 3 1.343 3 3V14H6V7.5z"
      stroke="currentColor"
      strokeWidth="1.6"
      fill="currentColor"
      fillOpacity="0.16"
    />
    <path
      d="M4 12.5a1.5 1.5 0 0 1 1.5-1.5H6v5h12v-5h.5a1.5 1.5 0 0 1 1.5 1.5v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-4z"
      stroke="currentColor"
      strokeWidth="1.5"
    />
  </svg>
);

export const SeatSelectionPage: React.FC<SeatSelectionPageProps> = ({ showId }) => {
  const { navigate, authToken, draft, setDraft, showToast } = useCinevora();
  const [data, setData] = useState<ShowSeatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);
  const [locking, setLocking] = useState(false);
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('2d');
  const [zoom, setZoom] = useState(1);

  const decodedShowId = decodeURIComponent(showId);

  const loadSeats = async () => {
    try {
      const res = await apiRequest<ShowSeatsResponse>(
        `/api/shows/${encodeURIComponent(decodedShowId)}/seats`,
        { token: authToken },
      );
      setData(res);
      setError(null);
      // Restore previously locked seats if returning to same show
      if (draft && draft.show.id === decodedShowId && draft.lockExpiresAt > Date.now()) {
        setSelectedCodes(draft.selectedSeats.map((s) => s.code));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load show auditorium.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setSelectedCodes([]);
    setLoading(true);
    loadSeats();
  }, [decodedShowId]);

  const seatsByTier = useMemo(() => {
    if (!data) return [];
    const tiers: SeatTier[] = ['Silver', 'Gold', 'Platinum', 'VIP Recliner'];
    return tiers
      .map((tier) => {
        const tierSeats = data.seats.filter((s) => s.tier === tier);
        const rows = Array.from(new Set(tierSeats.map((s) => s.row))).map((row) => ({
          row,
          seats: tierSeats.filter((s) => s.row === row).sort((a, b) => a.number - b.number),
        }));
        return {
          tier,
          priceInr: tierSeats[0]?.priceInr ?? 150,
          rows,
        };
      })
      .filter((t) => t.rows.length > 0);
  }, [data]);

  const selectedSeatObjects = useMemo(() => {
    if (!data) return [];
    return selectedCodes
      .map((code) => data.seats.find((s) => s.code === code))
      .filter((s): s is ShowSeatState => Boolean(s));
  }, [data, selectedCodes]);

  const ticketTotal = selectedSeatObjects.reduce((sum, s) => sum + s.priceInr, 0);

  const toggleSeat = (seat: ShowSeatState) => {
    const canSelect = seat.status === 'available' || seat.lockedByCurrentSession;
    if (!canSelect) return;

    setSelectedCodes((prev) => {
      if (prev.includes(seat.code)) {
        return prev.filter((c) => c !== seat.code);
      }
      if (prev.length >= 10) {
        showToast('Maximum 10 seats allowed per booking.', 'info');
        return prev;
      }
      return [...prev, seat.code];
    });
  };

  const handleLockAndContinue = async () => {
    if (!data || selectedSeatObjects.length === 0) return;
    setLocking(true);
    try {
      const res = await apiRequest<{
        lock: { lockId: string; expiresAt: number; seatCodes: string[] };
      }>(`/api/shows/${encodeURIComponent(data.show.id)}/lock`, {
        method: 'POST',
        token: authToken,
        body: { seatCodes: selectedSeatObjects.map((s) => s.code) },
      });

      setDraft({
        show: data.show,
        movie: data.movie,
        theatre: data.theatre,
        screen: data.screen,
        selectedSeats: selectedSeatObjects.map((s) => ({
          code: s.code,
          tier: s.tier,
          priceInr: s.priceInr,
        })),
        lockId: res.lock.lockId,
        lockExpiresAt: res.lock.expiresAt,
        foodItems: [],
        couponCode: '',
        couponDiscountInr: 0,
        paymentMethod: 'UPI',
      });

      showToast('Seats locked for 5 minutes! Add snacks or skip to checkout.', 'success');
      navigate('/food');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to lock selected seats.', 'error');
      await loadSeats();
    } finally {
      setLocking(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 space-y-6">
        <div className="h-16 animate-pulse rounded-xl bg-[#18181F]" />
        <div className="h-[460px] animate-pulse rounded-2xl bg-[#18181F]" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-white">Show Unavailable</h1>
        <p className="mt-2 text-sm text-white/65">{error || 'Unable to load auditorium layout.'}</p>
        <button
          type="button"
          onClick={() => navigate('/theatres')}
          className="mt-5 rounded-lg bg-[#E50914] px-5 py-2.5 text-xs font-semibold text-white cursor-pointer"
        >
          Choose Another Show
        </button>
      </div>
    );
  }

  return (
    <div className="pb-28">
      {/* Top Show Header Bar */}
      <div className="border-b border-white/8 bg-[#14141A]">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate(`/book/${data.movie.slug}`)}
              aria-label="Back to show timings"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/12 bg-[#18181F] text-white hover:border-white/30 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <h1 className="font-display text-lg font-bold text-white sm:text-xl">
                {data.movie.title}
                <span className="ml-2 text-xs font-normal text-[#F5C518]">
                  {data.show.format} · {data.show.language}
                </span>
              </h1>
              <p className="text-xs text-white/60">
                {data.theatre.name} · {data.screen.name} · {data.show.date} · {data.show.startTime}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* 2D / 3D Preview Toggle */}
            <div className="flex items-center gap-1 rounded-lg border border-white/12 bg-[#101014] p-1">
              <button
                type="button"
                onClick={() => setViewMode('2d')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  viewMode === '2d' ? 'bg-[#E50914] text-white' : 'text-white/65 hover:text-white'
                }`}
              >
                <Grid className="h-3.5 w-3.5" />
                <span>2D Seat Map</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  viewMode === '3d' ? 'bg-[#E50914] text-white' : 'text-white/65 hover:text-white'
                }`}
              >
                <Box className="h-3.5 w-3.5" />
                <span>3D Preview</span>
              </button>
            </div>

            {/* Mobile/Desktop Zoom Controls */}
            {viewMode === '2d' && (
              <div className="flex items-center gap-1 rounded-lg border border-white/12 bg-[#101014] p-1">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.1).toFixed(2))))}
                  aria-label="Zoom out seat map"
                  className="flex h-7 w-7 items-center justify-center rounded text-white/75 hover:bg-white/10 cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="px-1.5 font-mono text-[11px] text-white/70 tabular-nums">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(1.25, Number((z + 0.1).toFixed(2))))}
                  aria-label="Zoom in seat map"
                  className="flex h-7 w-7 items-center justify-center rounded text-white/75 hover:bg-white/10 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={loadSeats}
              aria-label="Refresh live seat availability"
              className="flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#18181F] px-3 text-xs text-white/80 hover:text-white cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline tabular-nums">{data.availableCount} / {data.screen.totalSeats} Free</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Auditorium Container */}
      <div className="mx-auto max-w-[1140px] px-4 pt-8 sm:px-6 space-y-6">
        {/* Seat Status Legend */}
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 rounded-xl border border-white/8 bg-[#18181F] px-4 py-3 text-xs text-white/80">
          <span className="flex items-center gap-2">
            <span className="h-4 w-4 rounded border-2 border-[#22C55E] bg-transparent" />
            Available
          </span>
          <span className="flex items-center gap-2">
            <span className="h-4 w-4 rounded bg-[#22C55E]" />
            Selected
          </span>
          <span className="flex items-center gap-2">
            <span className="h-4 w-4 rounded bg-[#3F3F46]" />
            Booked
          </span>
          <span className="flex items-center gap-2">
            <span className="h-4 w-4 rounded bg-[#F97316]" />
            Temporarily Locked (5m)
          </span>
          <span className="flex items-center gap-2">
            <span className="h-4 w-4 rounded border-2 border-[#F5C518] bg-[#F5C518]/10" />
            VIP Recliner
          </span>
        </div>

        {/* Optional 3D Theatre Preview */}
        {viewMode === '3d' && (
          <Theatre3DPreview
            movieTitle={data.movie.title}
            seats={data.seats}
            selectedCodes={selectedCodes}
          />
        )}

        {/* Realistic 2D Interactive Auditorium Layout */}
        <div className="rounded-2xl border border-white/10 bg-[#14141A] p-4 sm:p-8 overflow-x-auto">
          <div
            className="mx-auto min-w-[640px] max-w-[860px] origin-top transition-transform duration-200"
            style={{ transform: `scale(${zoom})` }}
          >
            {/* Curved Cinema Screen with Blue Glow Effect */}
            <div className="mb-10 flex flex-col items-center">
              <div className="relative h-14 w-[82%] max-w-[620px]">
                <svg viewBox="0 0 600 60" className="h-full w-full overflow-visible" aria-hidden="true">
                  <defs>
                    <linearGradient id="screen-glow-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.45" />
                      <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M 20 12 Q 300 46 580 12 L 560 58 Q 300 84 40 58 Z"
                    fill="url(#screen-glow-grad)"
                  />
                  <path
                    d="M 20 12 Q 300 46 580 12"
                    fill="none"
                    stroke="#7DD3FC"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <p className="mt-1 font-mono text-[11px] font-semibold tracking-[0.32em] text-sky-300/90">
                SCREEN THIS WAY
              </p>
            </div>

            {/* Entry / Exit Indicators (Front) */}
            <div className="mb-4 flex items-center justify-between px-4 text-[11px] text-white/45">
              <span className="flex items-center gap-1">
                <DoorOpen className="h-3.5 w-3.5 text-[#22C55E]" />
                ENTRY · AISLE A
              </span>
              <span className="flex items-center gap-1">
                EMERGENCY EXIT
                <DoorOpen className="h-3.5 w-3.5 text-[#E50914]" />
              </span>
            </div>

            {/* Seat Tiers: Silver, Gold, Platinum, VIP Recliner */}
            <div className="space-y-7">
              {seatsByTier.map((tierGroup) => (
                <div key={tierGroup.tier} className="space-y-2.5">
                  <div className="flex items-center justify-between border-b border-white/8 pb-1.5">
                    <span
                      className={`font-display text-xs font-bold tracking-wide ${
                        tierGroup.tier === 'VIP Recliner' ? 'text-[#F5C518]' : 'text-white/85'
                      }`}
                    >
                      {tierGroup.tier}
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#F5C518] tabular-nums">
                      {formatInr(tierGroup.priceInr)}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {tierGroup.rows.map((rowObj) => {
                      const half = Math.ceil(rowObj.seats.length / 2);
                      const leftBlock = rowObj.seats.slice(0, half);
                      const rightBlock = rowObj.seats.slice(half);

                      const renderSeatBtn = (seat: ShowSeatState) => {
                        const isSelected = selectedCodes.includes(seat.code);
                        const isBooked = seat.status === 'booked';
                        const isLockedByOther = seat.status === 'locked' && !seat.lockedByCurrentSession;

                        let styleClass =
                          'border-[#22C55E] text-[#22C55E] bg-transparent hover:bg-[#22C55E]/15 cursor-pointer';
                        if (isSelected) {
                          styleClass = 'border-[#22C55E] bg-[#22C55E] text-[#101014] cursor-pointer';
                        } else if (isBooked) {
                          styleClass =
                            'border-[#3F3F46] bg-[#27272F] text-white/25 cursor-not-allowed';
                        } else if (isLockedByOther) {
                          styleClass =
                            'border-[#F97316] bg-[#F97316]/85 text-[#101014] cursor-not-allowed';
                        } else if (seat.isVip) {
                          styleClass =
                            'border-[#F5C518] text-[#F5C518] bg-[#F5C518]/10 hover:bg-[#F5C518]/25 cursor-pointer';
                        }

                        return (
                          <button
                            key={seat.code}
                            type="button"
                            disabled={isBooked || isLockedByOther}
                            onClick={() => toggleSeat(seat)}
                            aria-label={`Seat ${seat.code}, ${seat.tier}, ₹${seat.priceInr}, ${
                              isSelected
                                ? 'Selected'
                                : isBooked
                                  ? 'Booked'
                                  : isLockedByOther
                                    ? 'Temporarily locked'
                                    : 'Available'
                            }`}
                            aria-pressed={isSelected}
                            className={`flex h-9 w-9 flex-col items-center justify-center rounded-md border text-[10px] font-mono font-semibold transition-all ${styleClass}`}
                          >
                            <CinemaChairIcon className="h-4 w-4" />
                            <span className="-mt-0.5 leading-none tabular-nums">{seat.number}</span>
                          </button>
                        );
                      };

                      return (
                        <div key={rowObj.row} className="flex items-center justify-center gap-2">
                          <span className="w-6 text-center font-mono text-xs font-bold text-white/50">
                            {rowObj.row}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {leftBlock.map(renderSeatBtn)}
                          </div>
                          {/* Centre Walking Aisle */}
                          <div
                            className="flex w-10 items-center justify-center text-[9px] font-mono text-white/20"
                            aria-hidden="true"
                          >
                            |
                          </div>
                          <div className="flex items-center gap-1.5">
                            {rightBlock.map(renderSeatBtn)}
                          </div>
                          <span className="w-6 text-center font-mono text-xs font-bold text-white/50">
                            {rowObj.row}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Rear Exit */}
            <div className="mt-8 flex items-center justify-center gap-2 text-[11px] text-white/45">
              <DoorOpen className="h-3.5 w-3.5 text-[#F5C518]" />
              <span>REAR EXIT · VIP RECLINER LOUNGE ACCESS</span>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Continue Booking Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/12 bg-[#14141A]/96 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div>
            {selectedSeatObjects.length === 0 ? (
              <p className="text-sm text-white/65">
                Tap any green or gold-outlined seat above to reserve your spots.
              </p>
            ) : (
              <div className="space-y-0.5">
                <p className="text-xs text-white/60">
                  Selected Seats ({selectedSeatObjects.length}):{' '}
                  <span className="font-mono font-semibold text-white">
                    {selectedSeatObjects.map((s) => s.code).join(', ')}
                  </span>
                </p>
                <p className="flex items-center gap-2 text-xs text-white/55">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#22C55E]" />
                  <span>Server-side 5-minute lock prevents double booking</span>
                </p>
              </div>
            )}
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-[11px] text-white/55">Ticket Subtotal</p>
              <p className="font-mono text-xl font-bold text-[#F5C518] tabular-nums">
                {formatInr(ticketTotal)}
              </p>
            </div>
            <button
              type="button"
              disabled={selectedSeatObjects.length === 0 || locking}
              onClick={handleLockAndContinue}
              className="flex items-center gap-2 rounded-lg bg-[#E50914] px-6 py-3 text-sm font-bold text-white hover:bg-[#C80812] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Clock className="h-4 w-4" />
              <span>{locking ? 'Locking Seats...' : 'Continue Booking'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
