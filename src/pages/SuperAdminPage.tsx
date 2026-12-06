import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { jsPDF } from 'jspdf';
import {
  BarChart3,
  CalendarClock,
  Download,
  Film,
  Plus,
  Settings,
  Shield,
  Tag,
  Trash2,
  FileText,
  Receipt,
} from 'lucide-react';
import { useCinevora } from '../context/CinevoraContext';
import { MOVIE_CATEGORIES, SUPPORTED_LANGUAGES } from '../core/catalog';
import type {
  AnalyticsSummary,
  AuditLogEntry,
  BookingRecord,
  Coupon,
  FoodProduct,
  Movie,
  RefundRecord,
  RotationConfig,
  Theatre,
  UserAccount,
  WebsiteSettings,
} from '../core/types';
import { apiRequest, formatInr } from '../lib/api';

interface AdminOverviewPayload {
  analytics: AnalyticsSummary;
  movies: Movie[];
  theatres: Theatre[];
  coupons: Coupon[];
  bookings: BookingRecord[];
  refunds: RefundRecord[];
  users: UserAccount[];
  foodProducts: FoodProduct[];
  rotationConfig: RotationConfig;
  scheduleOverrides: Record<string, [string, string, string]>;
  auditLogs: AuditLogEntry[];
  settings: WebsiteSettings;
}

const PIE_COLORS = ['#E50914', '#F5C518', '#22C55E', '#38BDF8', '#A855F7', '#FB923C', '#94A3B8'];

export const SuperAdminPage: React.FC = () => {
  const { user, authToken, advanceDates, navigate, showToast, refreshBootstrap } = useCinevora();
  const [data, setData] = useState<AdminOverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<
    'analytics' | 'movies' | 'rotation' | 'coupons' | 'bookings' | 'audit' | 'settings'
  >('analytics');

  const [movieSearch, setMovieSearch] = useState('');
  const [moviePage, setMoviePage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<Movie | null>(null);

  // Add Movie form
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<string>('Action');
  const [newLang, setNewLang] = useState<string>('Hindi');
  const [newStatus, setNewStatus] = useState<'now_showing' | 'coming_soon'>('now_showing');

  // Add Coupon form
  const [cpCode, setCpCode] = useState('');
  const [cpTitle, setCpTitle] = useState('');
  const [cpType, setCpType] = useState<'flat' | 'percent'>('flat');
  const [cpValue, setCpValue] = useState(100);

  // Rotation Override form
  const [ovTheatreId, setOvTheatreId] = useState('th-srt-1');
  const [ovDate, setOvDate] = useState('');
  const [ovM1, setOvM1] = useState('mov-001');
  const [ovM2, setOvM2] = useState('mov-032');
  const [ovM3, setOvM3] = useState('mov-091');

  const isAdmin = user?.role === 'super_admin';

  const loadAdmin = async () => {
    if (!authToken || !isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<AdminOverviewPayload>('/api/admin/overview', {
        token: authToken,
      });
      setData(res);
      if (!ovDate && advanceDates.length > 2) {
        setOvDate(advanceDates[2]);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load admin console.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdmin();
  }, [authToken, user?.role]);

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <Shield className="mx-auto h-12 w-12 text-[#E50914]" />
        <h1 className="font-display text-3xl font-bold text-white">Super Admin Dashboard</h1>
        <p className="text-sm text-white/65">
          Protected platform administration & business analytics portal. Sign in as Super Admin or
          complete the First-Run Admin Setup in the Sign In page.
        </p>
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="rounded-lg bg-[#E50914] px-6 py-3 text-sm font-bold text-white cursor-pointer"
        >
          Go to Super Admin Sign In
        </button>
      </div>
    );
  }

  const exportAnalyticsCsv = () => {
    if (!data) return;
    const rows = [
      ['Metric', 'Value'],
      ['Total Customers', String(data.analytics.kpis.totalCustomers)],
      ['Total Movies', String(data.analytics.kpis.totalMovies)],
      ['Total Theatres', String(data.analytics.kpis.totalTheatres)],
      ['Total Bookings', String(data.analytics.kpis.totalBookings)],
      ['Total Revenue INR', String(data.analytics.kpis.totalRevenueInr)],
      ['Food Sales Revenue INR', String(data.analytics.kpis.foodSalesRevenueInr)],
      ['Seat Occupancy %', String(data.analytics.kpis.seatOccupancyRate)],
      ['', ''],
      ['City', 'Tickets', 'Revenue INR'],
      ...data.analytics.cityWiseSales.map((c) => [c.city, String(c.tickets), String(c.revenue)]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'CINEVORA-360-Analytics-Report.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Analytics CSV report exported!', 'success');
  };

  const exportAnalyticsPdf = () => {
    if (!data) return;
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    doc.setFontSize(18);
    doc.text('CINEVORA 360 — Business Analytics Report (Demo Data)', 40, 50);
    doc.setFontSize(11);
    let y = 85;
    const k = data.analytics.kpis;
    const summaryLines = [
      `Total Revenue: INR ${k.totalRevenueInr.toLocaleString('en-IN')}`,
      `Food Sales Revenue: INR ${k.foodSalesRevenueInr.toLocaleString('en-IN')}`,
      `Total Bookings: ${k.totalBookings.toLocaleString('en-IN')}`,
      `Total Customers: ${k.totalCustomers.toLocaleString('en-IN')}`,
      `Seat Occupancy Rate: ${k.seatOccupancyRate}% | Repeat Customer Rate: ${k.repeatCustomerRate}%`,
      `Cancellation Rate: ${k.cancellationRate}% | Payment Success Rate: ${k.paymentSuccessRate}%`,
      '',
      'City-Wise Ticket Sales:',
      ...data.analytics.cityWiseSales.map(
        (c) => `  - ${c.city}: ${c.tickets.toLocaleString('en-IN')} tickets · INR ${c.revenue.toLocaleString('en-IN')}`,
      ),
    ];
    for (const l of summaryLines) {
      doc.text(l, 40, y);
      y += 20;
    }
    doc.save('CINEVORA-360-Analytics-Report.pdf');
    showToast('Analytics PDF report downloaded!', 'success');
  };

  const handleAddMovie = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    try {
      await apiRequest('/api/admin/movies', {
        method: 'POST',
        token: authToken,
        body: { title: newTitle, category: newCategory, language: newLang, status: newStatus },
      });
      setNewTitle('');
      await loadAdmin();
      await refreshBootstrap();
      showToast('Movie added to catalogue!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to add movie.', 'error');
    }
  };

  const handleToggleMovieStatus = async (m: Movie) => {
    const nextStatus = m.status === 'coming_soon' ? 'now_showing' : 'coming_soon';
    try {
      await apiRequest(`/api/admin/movies/${m.id}`, {
        method: 'PATCH',
        token: authToken,
        body: { status: nextStatus },
      });
      await loadAdmin();
      await refreshBootstrap();
      showToast(`${m.title} switched to ${nextStatus.replace('_', ' ')}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update movie.', 'error');
    }
  };

  const confirmDeleteMovie = async () => {
    if (!deleteTarget) return;
    try {
      await apiRequest(`/api/admin/movies/${deleteTarget.id}`, {
        method: 'DELETE',
        token: authToken,
      });
      setDeleteTarget(null);
      await loadAdmin();
      await refreshBootstrap();
      showToast('Movie removed from catalogue.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete movie.', 'error');
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/coupons', {
        method: 'POST',
        token: authToken,
        body: {
          code: cpCode,
          title: cpTitle,
          discountType: cpType,
          discountValue: cpValue,
          maxDiscountInr: cpType === 'flat' ? cpValue : 250,
          minBookingInr: 300,
        },
      });
      setCpCode('');
      setCpTitle('');
      await loadAdmin();
      await refreshBootstrap();
      showToast('Coupon created & activated!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to create coupon.', 'error');
    }
  };

  const handleToggleRotation = async () => {
    if (!data) return;
    try {
      await apiRequest('/api/admin/rotation', {
        method: 'PATCH',
        token: authToken,
        body: { enabled: !data.rotationConfig.enabled },
      });
      await loadAdmin();
      showToast(
        `Automatic daily movie rotation ${!data.rotationConfig.enabled ? 'enabled' : 'paused'}.`,
        'success',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update rotation.', 'error');
    }
  };

  const handleOverrideSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/schedule-override', {
        method: 'POST',
        token: authToken,
        body: { theatreId: ovTheatreId, date: ovDate, movieIds: [ovM1, ovM2, ovM3] },
      });
      await loadAdmin();
      showToast(`Assigned 3 movies to ${ovTheatreId} on ${ovDate}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Schedule override blocked.', 'error');
    }
  };

  const handleProcessRefund = async (refundId: string) => {
    try {
      await apiRequest(`/api/admin/refunds/${refundId}/process`, {
        method: 'POST',
        token: authToken,
      });
      await loadAdmin();
      showToast(`Refund ${refundId} marked as processed.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to process refund.', 'error');
    }
  };

  if (loading || !data) {
    return (
      <div className="mx-auto max-w-[1380px] px-4 py-12">
        <div className="h-80 animate-pulse rounded-2xl bg-[#18181F]" />
      </div>
    );
  }

  const k = data.analytics.kpis;
  const filteredMovies = data.movies.filter(
    (m) =>
      m.title.toLowerCase().includes(movieSearch.toLowerCase()) ||
      m.category.toLowerCase().includes(movieSearch.toLowerCase()),
  );
  const totalMoviePages = Math.max(1, Math.ceil(filteredMovies.length / 12));
  const pagedMovies = filteredMovies.slice((moviePage - 1) * 12, moviePage * 12);
  const nowShowingChoices = data.movies.filter((m) => m.status === 'now_showing').slice(0, 30);

  return (
    <div className="mx-auto max-w-[1380px] px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/8 pb-6">
        <div>
          <p className="text-xs font-medium text-[#F5C518]">
            Super Admin Control Center · Sample & Live Analytics Combined
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-white">
            CINEVORA 360 Admin & Analytics
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportAnalyticsCsv}
            className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#18181F] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#24242C] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={exportAnalyticsPdf}
            className="flex items-center gap-1.5 rounded-lg bg-[#E50914] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#C80812] cursor-pointer"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Export PDF</span>
          </button>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[
          { label: 'Total Revenue', val: formatInr(k.totalRevenueInr), accent: 'text-[#F5C518]' },
          { label: 'Total Bookings', val: k.totalBookings.toLocaleString('en-IN'), accent: 'text-white' },
          { label: 'Food Sales Revenue', val: formatInr(k.foodSalesRevenueInr), accent: 'text-[#22C55E]' },
          { label: 'Seat Occupancy', val: `${k.seatOccupancyRate}%`, accent: 'text-white' },
          { label: 'Total Customers', val: k.totalCustomers.toLocaleString('en-IN'), accent: 'text-white' },
          { label: 'Movies Catalogue', val: `${k.totalMovies} Titles`, accent: 'text-white' },
          { label: 'Theatres / Screens', val: `${k.totalTheatres} / ${k.totalScreens}`, accent: 'text-white' },
          { label: 'Active 7-Day Shows', val: k.activeShows.toLocaleString('en-IN'), accent: 'text-white' },
          { label: 'Pending Refunds', val: String(k.pendingRefunds), accent: 'text-[#E50914]' },
          { label: 'Payment Success', val: `${k.paymentSuccessRate}%`, accent: 'text-[#22C55E]' },
        ].map((card) => (
          <div key={card.label} className="rounded-xl border border-white/10 bg-[#18181F] p-4">
            <p className="text-[11px] text-white/55">{card.label}</p>
            <p className={`mt-1 font-mono text-lg font-bold tabular-nums ${card.accent}`}>{card.val}</p>
          </div>
        ))}
      </div>

      {/* Module Tabs */}
      <div className="flex flex-wrap gap-2">
        {([
          ['analytics', 'Business Analytics', BarChart3],
          ['movies', `Movies (${data.movies.length})`, Film],
          ['rotation', 'Daily Rotation Scheduler', CalendarClock],
          ['coupons', `Coupons (${data.coupons.length})`, Tag],
          ['bookings', `Bookings & Refunds`, Receipt],
          ['audit', 'Audit Logs', FileText],
          ['settings', 'Website Settings', Settings],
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

      {/* TAB: BUSINESS ANALYTICS (Recharts) */}
      {tab === 'analytics' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Monthly Revenue Bar Chart */}
          <div className="rounded-2xl border border-white/10 bg-[#18181F] p-5">
            <h2 className="font-display text-base font-bold text-white">
              Monthly Tickets vs Food Revenue (INR · Sample Data)
            </h2>
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.analytics.monthlyRevenue}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2A2A35" />
                  <XAxis dataKey="month" stroke="#9CA3AF" fontSize={12} />
                  <YAxis stroke="#9CA3AF" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#101014', borderColor: '#2E2E3A', fontSize: 12 }} />
                  <Legend />
                  <Bar dataKey="ticketsRevenue" name="Tickets (₹)" fill="#E50914" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="foodRevenue" name="Food (₹)" fill="#F5C518" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Daily Ticket Sales Line Chart */}
          <div className="rounded-2xl border border-white/10 bg-[#18181F] p-5">
            <h2 className="font-display text-base font-bold text-white">
              Daily Ticket Sales & Customer Growth (Sample Data)
            </h2>
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.analytics.dailyTicketSales}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2A2A35" />
                  <XAxis dataKey="day" stroke="#9CA3AF" fontSize={12} />
                  <YAxis stroke="#9CA3AF" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#101014', borderColor: '#2E2E3A', fontSize: 12 }} />
                  <Legend />
                  <Line type="monotone" dataKey="tickets" name="Tickets Sold" stroke="#22C55E" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Popular Movie Categories Pie Chart */}
          <div className="rounded-2xl border border-white/10 bg-[#18181F] p-5">
            <h2 className="font-display text-base font-bold text-white">
              Popular Movie Categories Share (%)
            </h2>
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.analytics.popularCategories}
                    dataKey="share"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    outerRadius={88}
                    label
                  >
                    {data.analytics.popularCategories.map((entry, idx) => (
                      <Cell key={entry.category} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#101014', borderColor: '#2E2E3A', fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* City-wise Sales & Popular Showtimes */}
          <div className="rounded-2xl border border-white/10 bg-[#18181F] p-5 space-y-5">
            <h2 className="font-display text-base font-bold text-white">
              City-Wise Sales & Top Performing Movies
            </h2>
            <div className="grid grid-cols-2 gap-3 text-xs">
              {data.analytics.cityWiseSales.map((c) => (
                <div key={c.city} className="rounded-xl border border-white/8 bg-[#101014] p-3">
                  <p className="font-semibold text-white">{c.city}</p>
                  <p className="mt-0.5 font-mono text-[#F5C518] tabular-nums">{formatInr(c.revenue)}</p>
                  <p className="text-white/55 tabular-nums">{c.tickets.toLocaleString('en-IN')} tickets</p>
                </div>
              ))}
            </div>
            <div className="space-y-2 text-xs">
              <p className="font-semibold text-white/75">Top Performing Movies</p>
              {data.analytics.topPerformingMovies.map((tm) => (
                <div key={tm.title} className="flex items-center justify-between border-b border-white/8 pb-1.5">
                  <span className="text-white">{tm.title}</span>
                  <span className="font-mono text-white/75 tabular-nums">
                    {tm.tickets.toLocaleString('en-IN')} tix · {formatInr(tm.revenue)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB: MOVIES CRUD */}
      {tab === 'movies' && (
        <div className="space-y-6">
          <form
            onSubmit={handleAddMovie}
            className="grid grid-cols-1 gap-3 rounded-2xl border border-white/10 bg-[#18181F] p-5 sm:grid-cols-5"
          >
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="New movie title..."
              className="h-10 rounded-lg border border-white/15 bg-[#101014] px-3 text-xs text-white sm:col-span-2"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="h-10 rounded-lg border border-white/15 bg-[#101014] px-2.5 text-xs text-white"
            >
              {MOVIE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value as 'now_showing' | 'coming_soon')}
              className="h-10 rounded-lg border border-white/15 bg-[#101014] px-2.5 text-xs text-white"
            >
              <option value="now_showing">Now Showing</option>
              <option value="coming_soon">Coming Soon</option>
            </select>
            <button
              type="submit"
              className="flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#E50914] text-xs font-bold text-white cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Movie</span>
            </button>
          </form>

          <div className="rounded-2xl border border-white/10 bg-[#18181F] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                type="text"
                value={movieSearch}
                onChange={(e) => {
                  setMovieSearch(e.target.value);
                  setMoviePage(1);
                }}
                placeholder="Search catalogue..."
                className="h-9 w-64 rounded-lg border border-white/15 bg-[#101014] px-3 text-xs text-white"
              />
              <span className="font-mono text-xs text-white/60 tabular-nums">
                Page {moviePage} / {totalMoviePages} ({filteredMovies.length} movies)
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-white/55">
                    <th className="py-2 pr-4">Title</th>
                    <th className="py-2 pr-4">Category</th>
                    <th className="py-2 pr-4">Language</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8">
                  {pagedMovies.map((m) => (
                    <tr key={m.id}>
                      <td className="py-2.5 pr-4 font-semibold text-white">{m.title}</td>
                      <td className="py-2.5 pr-4 text-white/70">{m.category}</td>
                      <td className="py-2.5 pr-4 text-white/70">{m.language}</td>
                      <td className="py-2.5 pr-4">
                        <span className={m.status === 'now_showing' ? 'text-[#22C55E]' : 'text-[#F5C518]'}>
                          {m.status === 'now_showing' ? 'Now Showing' : 'Coming Soon'}
                        </span>
                      </td>
                      <td className="py-2.5 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => handleToggleMovieStatus(m)}
                          className="rounded border border-white/15 bg-[#101014] px-2.5 py-1 text-[11px] text-white hover:border-[#F5C518] cursor-pointer"
                        >
                          {m.status === 'coming_soon' ? 'Enable Booking' : 'Move to Coming Soon'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(m)}
                          aria-label={`Delete ${m.title}`}
                          className="rounded border border-[#E50914]/35 bg-[#E50914]/15 px-2 py-1 text-[#FCA5A5] hover:bg-[#E50914] hover:text-white cursor-pointer"
                        >
                          <Trash2 className="inline h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={moviePage <= 1}
                onClick={() => setMoviePage((p) => p - 1)}
                className="rounded border border-white/15 px-3 py-1 text-xs text-white disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={moviePage >= totalMoviePages}
                onClick={() => setMoviePage((p) => p + 1)}
                className="rounded border border-white/15 px-3 py-1 text-xs text-white disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB: AUTOMATIC DAILY ROTATION SCHEDULER */}
      {tab === 'rotation' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-[#18181F] p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-white">
              Automatic Daily Movie Rotation (Asia/Kolkata)
            </h2>
            <p className="text-xs leading-relaxed text-white/65">
              Rotates 1 movie sequentially per day across 3 active screens per theatre for the next
              7 advance days. Never alters schedules that already hold confirmed customer bookings.
            </p>
            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#101014] p-4">
              <div>
                <p className="text-sm font-semibold text-white">Automatic Daily Rotation</p>
                <p className="text-xs text-white/55">
                  Showtimes: {data.rotationConfig.defaultShowTimes.join(' · ')}
                </p>
              </div>
              <button
                type="button"
                onClick={handleToggleRotation}
                className={`rounded-lg px-4 py-2 text-xs font-bold cursor-pointer ${
                  data.rotationConfig.enabled
                    ? 'bg-[#22C55E] text-[#101014]'
                    : 'bg-[#24242C] text-white'
                }`}
              >
                {data.rotationConfig.enabled ? 'Enabled' : 'Paused'}
              </button>
            </div>
          </div>

          <form
            onSubmit={handleOverrideSchedule}
            className="rounded-2xl border border-white/10 bg-[#18181F] p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-white">
              Override Future Unbooked Theatre Schedule
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={ovTheatreId}
                onChange={(e) => setOvTheatreId(e.target.value)}
                className="h-10 rounded-lg border border-white/15 bg-[#101014] px-2.5 text-xs text-white"
              >
                {data.theatres.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
              <select
                value={ovDate}
                onChange={(e) => setOvDate(e.target.value)}
                className="h-10 rounded-lg border border-white/15 bg-[#101014] px-2.5 text-xs text-white"
              >
                {advanceDates.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {[
                { label: 'Screen 1', val: ovM1, set: setOvM1 },
                { label: 'Screen 2', val: ovM2, set: setOvM2 },
                { label: 'Screen 3', val: ovM3, set: setOvM3 },
              ].map((s) => (
                <div key={s.label}>
                  <label className="mb-1 block text-[11px] text-white/55">{s.label}</label>
                  <select
                    value={s.val}
                    onChange={(e) => s.set(e.target.value)}
                    className="h-9 w-full rounded-lg border border-white/15 bg-[#101014] px-2 text-xs text-white"
                  >
                    {nowShowingChoices.map((m) => (
                      <option key={m.id} value={m.id}>{m.title}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            <button
              type="submit"
              className="rounded-lg bg-[#E50914] px-5 py-2.5 text-xs font-bold text-white cursor-pointer"
            >
              Save Schedule Assignment
            </button>
          </form>
        </div>
      )}

      {/* TAB: COUPONS */}
      {tab === 'coupons' && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateCoupon}
            className="grid grid-cols-1 gap-3 rounded-2xl border border-white/10 bg-[#18181F] p-5 sm:grid-cols-5"
          >
            <input
              type="text"
              required
              value={cpCode}
              onChange={(e) => setCpCode(e.target.value.toUpperCase())}
              placeholder="Code (e.g. SURAT50)"
              className="h-10 rounded-lg border border-white/15 bg-[#101014] px-3 font-mono text-xs text-white uppercase"
            />
            <input
              type="text"
              required
              value={cpTitle}
              onChange={(e) => setCpTitle(e.target.value)}
              placeholder="Offer title"
              className="h-10 rounded-lg border border-white/15 bg-[#101014] px-3 text-xs text-white"
            />
            <select
              value={cpType}
              onChange={(e) => setCpType(e.target.value as 'flat' | 'percent')}
              className="h-10 rounded-lg border border-white/15 bg-[#101014] px-2.5 text-xs text-white"
            >
              <option value="flat">Flat INR</option>
              <option value="percent">Percentage %</option>
            </select>
            <input
              type="number"
              min={10}
              max={500}
              value={cpValue}
              onChange={(e) => setCpValue(Number(e.target.value))}
              className="h-10 rounded-lg border border-white/15 bg-[#101014] px-3 font-mono text-xs text-white"
            />
            <button
              type="submit"
              className="h-10 rounded-lg bg-[#E50914] text-xs font-bold text-white cursor-pointer"
            >
              Create Coupon
            </button>
          </form>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {data.coupons.map((cp) => (
              <div key={cp.id} className="rounded-xl border border-white/10 bg-[#18181F] p-4 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-bold text-[#F5C518]">{cp.code}</span>
                  <span className={cp.isActive ? 'text-[#22C55E]' : 'text-white/40'}>
                    {cp.isActive ? 'Active' : 'Paused'}
                  </span>
                </div>
                <p className="font-semibold text-white">{cp.title}</p>
                <p className="text-white/55">
                  Used {cp.usedCount} / {cp.usageLimit} · Min {formatInr(cp.minBookingInr)} · Expires {cp.expiresAt}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: BOOKINGS & REFUNDS */}
      {tab === 'bookings' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-white/10 bg-[#18181F] p-5 space-y-3">
            <h2 className="font-display text-lg font-bold text-white">Refund Queue ({data.refunds.length})</h2>
            {data.refunds.length === 0 ? (
              <p className="text-xs text-white/55">No pending cancellation refunds.</p>
            ) : (
              data.refunds.map((r) => (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-3 text-xs">
                  <div>
                    <p className="font-semibold text-white">
                      {r.id} · {r.customerName} (Booking {r.bookingId})
                    </p>
                    <p className="text-white/55">{r.reason}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-[#F5C518] tabular-nums">{formatInr(r.amountInr)}</span>
                    {r.status === 'pending' ? (
                      <button
                        type="button"
                        onClick={() => handleProcessRefund(r.id)}
                        className="rounded-lg bg-[#22C55E] px-3 py-1.5 text-xs font-bold text-[#101014] cursor-pointer"
                      >
                        Approve & Process
                      </button>
                    ) : (
                      <span className="uppercase text-[#22C55E]">{r.status}</span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB: AUDIT LOGS */}
      {tab === 'audit' && (
        <div className="rounded-2xl border border-white/10 bg-[#18181F] p-5 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-white/55">
                <th className="py-2 pr-4">Timestamp</th>
                <th className="py-2 pr-4">Actor</th>
                <th className="py-2 pr-4">Action</th>
                <th className="py-2">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {data.auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-2 pr-4 font-mono text-[11px] text-white/55">{log.createdAt.slice(0, 19).replace('T', ' ')}</td>
                  <td className="py-2 pr-4 text-white">{log.actorName} ({log.actorRole})</td>
                  <td className="py-2 pr-4 font-mono text-[#F5C518]">{log.action}</td>
                  <td className="py-2 text-white/70">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB: SETTINGS */}
      {tab === 'settings' && (
        <div className="max-w-xl rounded-2xl border border-white/10 bg-[#18181F] p-6 space-y-4 text-xs">
          <h2 className="font-display text-lg font-bold text-white">Platform Settings</h2>
          <p className="text-white/65">
            Convenience Fee: <span className="font-mono text-white">₹{data.settings.convenienceFeePerTicket}/ticket</span> ·
            GST Rate: <span className="font-mono text-white">{data.settings.gstRatePercent}%</span> ·
            Seat Lock Duration: <span className="font-mono text-white">{data.settings.seatLockDurationSeconds}s</span>
          </p>
          <p className="text-white/55">{data.settings.demoModeNotice}</p>
        </div>
      )}

      {/* Destructive Action Confirmation Dialog: Delete Movie */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm movie deletion"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#18181F] p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-white">Delete Movie?</h2>
            <p className="text-xs text-white/70">
              Permanently remove <span className="font-semibold text-white">{deleteTarget.title}</span> from the catalogue?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-white/15 bg-[#101014] px-4 py-2 text-xs text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteMovie}
                className="rounded-lg bg-[#E50914] px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
