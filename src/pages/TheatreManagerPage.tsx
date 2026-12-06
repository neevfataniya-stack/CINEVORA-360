import React, { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  QrCode,
  Sliders,
  Ticket,
  UtensilsCrossed,
  XCircle,
} from 'lucide-react';
import { useCinevora } from '../context/CinevoraContext';
import type { BookingRecord, DailyTheatreSchedule, FoodProduct, Theatre } from '../core/types';
import { apiRequest, formatInr } from '../lib/api';

interface ManagerOverviewPayload {
  theatre: Theatre;
  today: string;
  schedule: DailyTheatreSchedule;
  bookings: BookingRecord[];
  foodProducts: FoodProduct[];
  metrics: {
    dailySalesInr: number;
    ticketsSold: number;
    occupancyPercent: number;
    monthlyRevenueInr: number;
    checkedInTickets: number;
  };
}

export const TheatreManagerPage: React.FC = () => {
  const { user, authToken, navigate, showToast } = useCinevora();
  const [data, setData] = useState<ManagerOverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'overview' | 'screens' | 'qr' | 'food' | 'bookings'>('overview');

  const [qrInput, setQrInput] = useState('');
  const [qrResult, setQrResult] = useState<{ ok: boolean; message: string; booking?: BookingRecord } | null>(null);
  const [verifyingQr, setVerifyingQr] = useState(false);

  const canAccess = user && (user.role === 'theatre_manager' || user.role === 'super_admin');

  const loadOverview = async () => {
    if (!authToken || !canAccess) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<ManagerOverviewPayload>('/api/manager/overview', {
        token: authToken,
      });
      setData(res);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load theatre portal.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, [authToken, user?.role]);

  if (!canAccess) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <Building2 className="mx-auto h-12 w-12 text-[#F5C518]" />
        <h1 className="font-display text-3xl font-bold text-white">Theatre Manager Portal</h1>
        <p className="text-sm text-white/65">
          Sign in with a Theatre Manager account to manage your assigned multiplex screens, food
          inventory, daily schedules, and QR ticket check-ins.
        </p>
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="rounded-lg bg-[#E50914] px-6 py-3 text-sm font-bold text-white cursor-pointer"
        >
          Sign In as Theatre Manager
        </button>
      </div>
    );
  }

  const handleVerifyQr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qrInput.trim()) return;
    setVerifyingQr(true);
    setQrResult(null);
    try {
      const res = await apiRequest<{ valid: boolean; message: string; booking: BookingRecord }>(
        '/api/tickets/verify',
        {
          method: 'POST',
          token: authToken,
          body: { code: qrInput.trim() },
        },
      );
      setQrResult({ ok: true, message: res.message, booking: res.booking });
      await loadOverview();
    } catch (err: unknown) {
      const typed = err as Error & { payload?: { booking?: BookingRecord } };
      setQrResult({
        ok: false,
        message: typed.message || 'Verification failed.',
        booking: typed.payload?.booking,
      });
    } finally {
      setVerifyingQr(false);
    }
  };

  const handleUpdateScreenLayout = async (screenId: string, layoutType: 'standard_150' | 'boutique_120' | 'imax_180') => {
    try {
      await apiRequest(`/api/manager/screen/${screenId}`, {
        method: 'PATCH',
        token: authToken,
        body: { layoutType },
      });
      await loadOverview();
      showToast('Screen auditorium layout updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update screen.', 'error');
    }
  };

  const handleToggleFoodStock = async (item: FoodProduct) => {
    try {
      await apiRequest(`/api/manager/food/${item.id}`, {
        method: 'PATCH',
        token: authToken,
        body: { inStock: !item.inStock },
      });
      await loadOverview();
      showToast(`${item.name} marked ${!item.inStock ? 'In Stock' : 'Out of Stock'}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update food inventory.', 'error');
    }
  };

  if (loading || !data) {
    return (
      <div className="mx-auto max-w-[1380px] px-4 py-12">
        <div className="h-64 animate-pulse rounded-2xl bg-[#18181F]" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1380px] px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="border-b border-white/8 pb-6">
        <p className="text-xs font-medium text-[#F5C518]">
          Assigned Theatre Scope · {data.theatre.city} · Manager: {user.fullName}
        </p>
        <h1 className="mt-1 font-display text-3xl font-extrabold text-white">
          {data.theatre.name}
        </h1>
        <p className="mt-1 text-xs text-white/60">{data.theatre.address}</p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-white/10 bg-[#18181F] p-5">
          <p className="text-xs text-white/55">Daily Ticket Sales (Demo)</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-white tabular-nums">
            {formatInr(data.metrics.dailySalesInr)}
          </p>
          <p className="mt-1 text-xs text-[#22C55E] tabular-nums">{data.metrics.ticketsSold} tickets sold</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#18181F] p-5">
          <p className="text-xs text-white/55">Theatre Occupancy Rate</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#F5C518] tabular-nums">
            {data.metrics.occupancyPercent}%
          </p>
          <p className="mt-1 text-xs text-white/55">{data.theatre.screens.length} active screens</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#18181F] p-5">
          <p className="text-xs text-white/55">Monthly Revenue (Demo)</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-white tabular-nums">
            {formatInr(data.metrics.monthlyRevenueInr)}
          </p>
          <p className="mt-1 text-xs text-white/55">Includes tickets & snacks</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#18181F] p-5">
          <p className="text-xs text-white/55">QR Checked-In Tickets</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#22C55E] tabular-nums">
            {data.metrics.checkedInTickets} / {data.bookings.filter((b) => b.status === 'confirmed').length}
          </p>
          <p className="mt-1 text-xs text-white/55">Duplicate scans blocked</p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {([
          ['overview', 'Today’s Schedule', Building2],
          ['qr', 'QR Ticket Check-In', QrCode],
          ['screens', 'Screens & Seat Layouts', Sliders],
          ['food', 'Food Inventory (20)', UtensilsCrossed],
          ['bookings', `Customer Bookings (${data.bookings.length})`, Ticket],
        ] as const).map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer ${
              tab === key ? 'bg-[#E50914] text-white' : 'bg-[#18181F] text-white/70 hover:text-white'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB: TODAY'S SCHEDULE */}
      {tab === 'overview' && (
        <div className="rounded-2xl border border-white/10 bg-[#18181F] p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-white">
            Scheduled Shows for {data.today} (Asia/Kolkata)
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-white/55">
                  <th className="py-2.5 pr-4">Show ID</th>
                  <th className="py-2.5 pr-4">Movie</th>
                  <th className="py-2.5 pr-4">Screen</th>
                  <th className="py-2.5 pr-4">Time</th>
                  <th className="py-2.5 pr-4">Format</th>
                  <th className="py-2.5 text-right">Available Seats</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {data.schedule.shows.map((sh) => (
                  <tr key={sh.id} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 pr-4 font-mono text-[11px] text-white/60">{sh.id}</td>
                    <td className="py-2.5 pr-4 font-semibold text-white">{sh.movieTitle}</td>
                    <td className="py-2.5 pr-4 text-white/75">Screen {sh.screenNumber}</td>
                    <td className="py-2.5 pr-4 font-mono text-[#F5C518] tabular-nums">{sh.startTime}</td>
                    <td className="py-2.5 pr-4 text-white/75">{sh.format}</td>
                    <td className="py-2.5 text-right font-mono text-[#22C55E] tabular-nums">
                      {sh.availableSeats} / {sh.totalSeats}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: QR TICKET CHECK-IN VERIFICATION */}
      {tab === 'qr' && (
        <div className="max-w-2xl rounded-2xl border border-white/10 bg-[#18181F] p-6 space-y-5">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              QR Ticket Scanner & Staff Verification
            </h2>
            <p className="mt-1 text-xs text-white/60">
              Paste a signed QR payload (<span className="font-mono">CVR360:...</span>), Booking ID
              (e.g. <span className="font-mono">CVR-2026-74102</span>), or Ticket ID to admit a
              guest. Re-scanning the same ticket automatically blocks duplicate entry.
            </p>
          </div>

          <form onSubmit={handleVerifyQr} className="flex gap-2">
            <label htmlFor="qr-verify-input" className="sr-only">
              QR code payload or Booking ID
            </label>
            <input
              id="qr-verify-input"
              type="text"
              value={qrInput}
              onChange={(e) => setQrInput(e.target.value)}
              placeholder="Enter Booking ID, Ticket ID, or signed QR payload..."
              className="h-11 flex-1 rounded-lg border border-white/15 bg-[#101014] px-3.5 font-mono text-xs text-white"
            />
            <button
              type="submit"
              disabled={verifyingQr}
              className="rounded-lg bg-[#E50914] px-5 text-xs font-bold text-white hover:bg-[#C80812] cursor-pointer"
            >
              {verifyingQr ? 'Checking...' : 'Verify & Admit'}
            </button>
          </form>

          {qrResult && (
            <div
              className={`rounded-xl border p-4 text-xs space-y-2 ${
                qrResult.ok
                  ? 'border-[#22C55E]/40 bg-[#22C55E]/10 text-white'
                  : 'border-[#E50914]/40 bg-[#E50914]/10 text-white'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold">
                {qrResult.ok ? (
                  <CheckCircle2 className="h-4 w-4 text-[#22C55E]" />
                ) : (
                  <XCircle className="h-4 w-4 text-[#E50914]" />
                )}
                <span>{qrResult.message}</span>
              </div>
              {qrResult.booking && (
                <p className="text-white/75">
                  Guest: {qrResult.booking.customerName} · {qrResult.booking.movieTitle} · Seats{' '}
                  <span className="font-mono">{qrResult.booking.seats.map((s) => s.code).join(', ')}</span>
                </p>
              )}
            </div>
          )}

          {data.bookings.length > 0 && (
            <div className="border-t border-white/8 pt-4">
              <p className="mb-2 text-xs text-white/55">Quick Test — Click a Booking ID from this theatre:</p>
              <div className="flex flex-wrap gap-2">
                {data.bookings.slice(0, 4).map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setQrInput(b.qrPayload)}
                    className="rounded-lg border border-white/12 bg-[#101014] px-3 py-1.5 font-mono text-[11px] text-[#F5C518] hover:border-[#F5C518] cursor-pointer"
                  >
                    {b.id} ({b.checkedIn ? 'Checked In' : 'Pending'})
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: SCREENS & SEAT LAYOUTS */}
      {tab === 'screens' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {data.theatre.screens.map((sc) => (
            <div key={sc.id} className="rounded-2xl border border-white/10 bg-[#18181F] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-lg font-bold text-white">{sc.name}</h3>
                  <p className="text-xs text-white/60">
                    {sc.totalSeats} seats · {sc.format} · {sc.soundSystem}
                  </p>
                </div>
                <select
                  aria-label={`Seat layout for ${sc.name}`}
                  value={sc.layoutType}
                  onChange={(e) =>
                    handleUpdateScreenLayout(
                      sc.id,
                      e.target.value as 'standard_150' | 'boutique_120' | 'imax_180',
                    )
                  }
                  className="h-9 rounded-lg border border-white/15 bg-[#101014] px-2.5 text-xs text-white"
                >
                  <option value="standard_150">Standard 150 Seats</option>
                  <option value="boutique_120">Boutique 120 Seats</option>
                  <option value="imax_180">IMAX 180 Seats</option>
                </select>
              </div>
              <div className="grid grid-cols-4 gap-2 text-xs">
                {(['Silver', 'Gold', 'Platinum', 'VIP Recliner'] as const).map((tier) => (
                  <div key={tier} className="rounded-lg border border-white/8 bg-[#101014] p-2.5 text-center">
                    <p className="text-[10px] text-white/55">{tier}</p>
                    <p className="mt-0.5 font-mono font-bold text-[#F5C518] tabular-nums">
                      {formatInr(sc.pricing[tier])}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB: FOOD INVENTORY */}
      {tab === 'food' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {data.foodProducts.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between rounded-xl border border-white/10 bg-[#18181F] p-4"
            >
              <div>
                <p className="text-sm font-semibold text-white">{item.name}</p>
                <p className="text-xs text-white/55">
                  {item.category} · <span className="font-mono text-[#F5C518]">{formatInr(item.priceInr)}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleToggleFoodStock(item)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  item.inStock
                    ? 'bg-[#22C55E]/15 text-[#22C55E] border border-[#22C55E]/40'
                    : 'bg-[#E50914]/15 text-[#E50914] border border-[#E50914]/40'
                }`}
              >
                {item.inStock ? 'In Stock' : 'Out'}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* TAB: CUSTOMER BOOKINGS */}
      {tab === 'bookings' && (
        <div className="rounded-2xl border border-white/10 bg-[#18181F] p-6 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-white/55">
                <th className="py-2.5 pr-4">Booking ID</th>
                <th className="py-2.5 pr-4">Customer</th>
                <th className="py-2.5 pr-4">Movie & Show</th>
                <th className="py-2.5 pr-4">Seats</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {data.bookings.map((b) => (
                <tr key={b.id}>
                  <td className="py-3 pr-4 font-mono text-white">{b.id}</td>
                  <td className="py-3 pr-4 text-white/80">{b.customerName}</td>
                  <td className="py-3 pr-4 text-white/80">
                    {b.movieTitle} ({b.showDate} · {b.showTime})
                  </td>
                  <td className="py-3 pr-4 font-mono text-[#22C55E]">
                    {b.seats.map((s) => s.code).join(', ')}
                  </td>
                  <td className="py-3 pr-4 uppercase text-[#F5C518]">
                    {b.status} {b.checkedIn ? '· ADMITTED' : ''}
                  </td>
                  <td className="py-3 text-right font-mono font-bold text-white tabular-nums">
                    {formatInr(b.pricing.totalPayable)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
