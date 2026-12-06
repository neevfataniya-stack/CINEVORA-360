import React, { useEffect, useState } from 'react';
import {
  Bell,
  Heart,
  HelpCircle,
  LogOut,
  RefreshCw,
  Ticket,
  User as UserIcon,
  XCircle,
} from 'lucide-react';
import { useCinevora } from '../context/CinevoraContext';
import type { BookingRecord, CityName, RefundRecord } from '../core/types';
import { apiRequest, formatInr } from '../lib/api';
import { MovieCard } from '../components/MovieCard';

interface CustomerDashboardPageProps {
  initialTab: 'profile' | 'bookings' | 'wishlist';
}

export const CustomerDashboardPage: React.FC<CustomerDashboardPageProps> = ({ initialTab }) => {
  const {
    user,
    authToken,
    movies,
    cities,
    today,
    wishlist,
    notifications,
    navigate,
    logout,
    refreshBootstrap,
    showToast,
  } = useCinevora();

  const [tab, setTab] = useState<'profile' | 'bookings' | 'wishlist' | 'refunds' | 'notifications'>(
    initialTab,
  );
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [refunds, setRefunds] = useState<RefundRecord[]>([]);
  const [loading, setLoading] = useState(false);

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [preferredCity, setPreferredCity] = useState<CityName>(user?.preferredCity ?? 'Surat');
  const [savingProfile, setSavingProfile] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<BookingRecord | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setPhone(user.phone);
      setPreferredCity(user.preferredCity);
    }
  }, [user]);

  const loadBookings = async () => {
    if (!authToken) return;
    setLoading(true);
    try {
      const res = await apiRequest<{ bookings: BookingRecord[]; refunds: RefundRecord[] }>(
        '/api/bookings/me',
        { token: authToken },
      );
      setBookings(res.bookings);
      setRefunds(res.refunds);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, [authToken]);

  const wishlistMovies = movies.filter((m) => wishlist.includes(m.id));

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-4">
        <UserIcon className="mx-auto h-12 w-12 text-[#E50914]" />
        <h1 className="font-display text-3xl font-bold text-white">Sign In to Your Account</h1>
        <p className="text-sm text-white/65">
          Access your upcoming bookings, digital QR tickets, wishlist, payment history, and refund
          status securely.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="rounded-lg bg-[#E50914] px-6 py-3 text-sm font-bold text-white hover:bg-[#C80812] cursor-pointer"
          >
            Sign In / Demo Customer
          </button>
          <button
            type="button"
            onClick={() => navigate('/register')}
            className="rounded-lg border border-white/15 bg-[#18181F] px-6 py-3 text-sm font-semibold text-white cursor-pointer"
          >
            Create Account
          </button>
        </div>

        {tab === 'wishlist' && wishlistMovies.length > 0 && (
          <div className="pt-10 text-left">
            <h2 className="mb-4 font-display text-xl font-bold text-white">
              Session Wishlist ({wishlistMovies.length})
            </h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {wishlistMovies.map((m) => (
                <MovieCard key={m.id} movie={m} today={today} />
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await apiRequest('/api/profile', {
        method: 'PATCH',
        token: authToken,
        body: { fullName, phone, preferredCity },
      });
      await refreshBootstrap();
      showToast('Profile updated!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const confirmCancelBooking = async () => {
    if (!cancelTarget) return;
    try {
      await apiRequest(`/api/bookings/${cancelTarget.id}/cancel`, {
        method: 'POST',
        token: authToken,
        body: { reason: 'Customer cancelled from dashboard' },
      });
      setCancelTarget(null);
      await loadBookings();
      await refreshBootstrap();
      showToast('Booking cancelled, seats released, and refund queued.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to cancel booking.', 'error');
    }
  };

  const upcomingBookings = bookings.filter((b) => b.status === 'confirmed' && b.showDate >= today);
  const previousBookings = bookings.filter((b) => b.status !== 'confirmed' || b.showDate < today);

  return (
    <div className="mx-auto max-w-[1380px] px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Top Customer Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#18181F] p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#E50914] font-display text-xl font-bold text-white">
            {user.fullName
              .split(' ')
              .map((n) => n[0])
              .join('')
              .slice(0, 2)}
          </div>
          <div>
            <p className="text-xs text-[#F5C518]">
              {user.role.replace('_', ' ')} · {user.preferredCity} · {user.loyaltyPoints} Loyalty Points
            </p>
            <h1 className="font-display text-2xl font-extrabold text-white">{user.fullName}</h1>
            <p className="text-xs text-white/60">{user.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/help')}
            className="flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#101014] px-3.5 py-2 text-xs font-medium text-white/80 hover:text-white cursor-pointer"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span>Help & Support</span>
          </button>
          <button
            type="button"
            onClick={logout}
            className="flex items-center gap-1.5 rounded-lg border border-[#E50914]/40 bg-[#E50914]/15 px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#E50914] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/8 pb-3">
        {([
          ['bookings', `My Bookings & Tickets (${bookings.length})`, Ticket],
          ['wishlist', `Wishlist (${wishlistMovies.length})`, Heart],
          ['refunds', `Payments & Refunds (${refunds.length})`, RefreshCw],
          ['notifications', `Notifications (${notifications.length})`, Bell],
          ['profile', 'My Profile', UserIcon],
        ] as const).map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              tab === key ? 'bg-[#E50914] text-white' : 'bg-[#18181F] text-white/70 hover:text-white'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB: BOOKINGS */}
      {tab === 'bookings' && (
        <div className="space-y-8">
          <section className="space-y-4">
            <h2 className="font-display text-xl font-bold text-white">
              Upcoming Bookings ({upcomingBookings.length})
            </h2>
            {loading ? (
              <div className="h-28 animate-pulse rounded-xl bg-[#18181F]" />
            ) : upcomingBookings.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-[#18181F] p-8 text-center">
                <p className="text-sm text-white/65">No upcoming bookings yet.</p>
                <button
                  type="button"
                  onClick={() => navigate('/movies')}
                  className="mt-4 rounded-lg bg-[#E50914] px-5 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  Book Your Next Movie
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingBookings.map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#18181F] p-5"
                  >
                    <div className="space-y-1">
                      <p className="font-mono text-xs text-[#F5C518]">
                        {b.id} · {b.ticketId} · {b.checkedIn ? 'Checked In' : 'Confirmed'}
                      </p>
                      <h3 className="font-display text-lg font-bold text-white">{b.movieTitle}</h3>
                      <p className="text-xs text-white/65">
                        {b.theatreName}, {b.city} · {b.showDate} at {b.showTime} · Screen {b.screenNumber}
                      </p>
                      <p className="text-xs text-white/75">
                        Seats:{' '}
                        <span className="font-mono font-semibold text-[#22C55E]">
                          {b.seats.map((s) => s.code).join(', ')}
                        </span>{' '}
                        · Paid:{' '}
                        <span className="font-mono font-semibold text-white tabular-nums">
                          {formatInr(b.pricing.totalPayable)}
                        </span>
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/ticket/${b.id}`)}
                        className="rounded-lg bg-[#E50914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C80812] cursor-pointer"
                      >
                        View QR Ticket
                      </button>
                      {!b.checkedIn && (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(b)}
                          className="flex items-center gap-1 rounded-lg border border-white/15 bg-[#101014] px-3.5 py-2 text-xs font-medium text-white/75 hover:border-[#E50914] hover:text-white cursor-pointer"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>Cancel Booking</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {previousBookings.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-xl font-bold text-white">
                Previous & Cancelled Bookings ({previousBookings.length})
              </h2>
              {previousBookings.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/8 bg-[#18181F]/70 p-4 text-xs"
                >
                  <div>
                    <p className="font-semibold text-white">
                      {b.movieTitle} · {b.theatreName}
                    </p>
                    <p className="mt-0.5 text-white/55">
                      {b.showDate} · {b.showTime} · Seats {b.seats.map((s) => s.code).join(', ')} · Status:{' '}
                      <span className="uppercase text-[#E50914]">{b.status}</span>
                    </p>
                  </div>
                  <span className="font-mono text-white/75 tabular-nums">
                    {formatInr(b.pricing.totalPayable)}
                  </span>
                </div>
              ))}
            </section>
          )}
        </div>
      )}

      {/* TAB: WISHLIST */}
      {tab === 'wishlist' && (
        <div>
          {wishlistMovies.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#18181F] p-10 text-center">
              <Heart className="mx-auto h-8 w-8 text-white/35" />
              <p className="mt-3 text-sm text-white/65">Your wishlist is empty.</p>
              <button
                type="button"
                onClick={() => navigate('/movies')}
                className="mt-4 rounded-lg bg-[#E50914] px-5 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Explore Movies
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {wishlistMovies.map((m) => (
                <MovieCard key={m.id} movie={m} today={today} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: PAYMENTS & REFUNDS */}
      {tab === 'refunds' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-[#18181F] p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-white">Payment History</h2>
            {bookings.length === 0 ? (
              <p className="text-xs text-white/55">No payment transactions recorded yet.</p>
            ) : (
              bookings.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between border-b border-white/8 pb-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-white">{b.movieTitle}</p>
                    <p className="font-mono text-[11px] text-white/55">
                      {b.transactionId} · {b.paymentMethod}
                    </p>
                  </div>
                  <span className="font-mono font-bold text-[#F5C518] tabular-nums">
                    {formatInr(b.pricing.totalPayable)}
                  </span>
                </div>
              ))
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#18181F] p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-white">Refund Status</h2>
            {refunds.length === 0 ? (
              <p className="text-xs text-white/55">No cancellation refunds on file.</p>
            ) : (
              refunds.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between border-b border-white/8 pb-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-white">
                      {r.id} · Booking {r.bookingId}
                    </p>
                    <p className="text-white/55">{r.reason}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-bold text-[#22C55E] tabular-nums">
                      {formatInr(r.amountInr)}
                    </p>
                    <p className="uppercase text-[10px] text-[#F5C518]">{r.status}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB: NOTIFICATIONS */}
      {tab === 'notifications' && (
        <div className="space-y-3">
          {notifications.length === 0 ? (
            <p className="text-sm text-white/60">No notifications yet.</p>
          ) : (
            notifications.map((n) => (
              <div key={n.id} className="rounded-xl border border-white/10 bg-[#18181F] p-4">
                <p className="text-sm font-semibold text-white">{n.title}</p>
                <p className="mt-1 text-xs text-white/65">{n.message}</p>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: PROFILE */}
      {tab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-xl rounded-2xl border border-white/10 bg-[#18181F] p-6 space-y-4"
        >
          <h2 className="font-display text-xl font-bold text-white">Edit Personal Profile</h2>
          <div>
            <label htmlFor="prof-name" className="mb-1 block text-xs text-white/70">
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="h-10 w-full rounded-lg border border-white/15 bg-[#101014] px-3 text-sm text-white"
            />
          </div>
          <div>
            <label htmlFor="prof-phone" className="mb-1 block text-xs text-white/70">
              Phone Number
            </label>
            <input
              id="prof-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="h-10 w-full rounded-lg border border-white/15 bg-[#101014] px-3 text-sm text-white"
            />
          </div>
          <div>
            <label htmlFor="prof-city" className="mb-1 block text-xs text-white/70">
              Default City
            </label>
            <select
              id="prof-city"
              value={preferredCity}
              onChange={(e) => setPreferredCity(e.target.value as CityName)}
              className="h-10 w-full rounded-lg border border-white/15 bg-[#101014] px-3 text-sm text-white"
            >
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="rounded-lg bg-[#E50914] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#C80812] cursor-pointer"
          >
            {savingProfile ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      )}

      {/* Destructive Action Confirmation Dialog: Cancel Booking */}
      {cancelTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm booking cancellation"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#18181F] p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-white">Cancel Booking?</h2>
            <p className="text-xs leading-relaxed text-white/70">
              Are you sure you want to cancel booking{' '}
              <span className="font-mono text-white">{cancelTarget.id}</span> for{' '}
              <span className="font-semibold text-white">{cancelTarget.movieTitle}</span>? Your
              seats will be released immediately and an 85% refund of{' '}
              <span className="font-mono text-[#22C55E]">
                {formatInr(Math.round(cancelTarget.pricing.totalPayable * 0.85))}
              </span>{' '}
              will be queued.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="rounded-lg border border-white/15 bg-[#101014] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Keep Booking
              </button>
              <button
                type="button"
                onClick={confirmCancelBooking}
                className="rounded-lg bg-[#E50914] px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
