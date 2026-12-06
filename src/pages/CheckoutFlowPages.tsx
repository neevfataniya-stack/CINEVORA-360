import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  Landmark,
  ShieldCheck,
  Smartphone,
  Tag,
  Ticket,
  Wallet,
} from 'lucide-react';
import { useCinevora } from '../context/CinevoraContext';
import { calculateBookingPricing } from '../core/seats';
import type { BookingRecord, PaymentMethod } from '../core/types';
import { apiRequest, formatInr } from '../lib/api';
import { PosterArt } from '../components/PosterArt';

interface CheckoutFlowPagesProps {
  step: 'summary' | 'checkout' | 'payment' | 'confirmation';
}

export const CheckoutFlowPages: React.FC<CheckoutFlowPagesProps> = ({ step }) => {
  const {
    draft,
    setDraft,
    coupons,
    settings,
    user,
    authToken,
    lastConfirmedBooking,
    setLastConfirmedBooking,
    navigate,
    showToast,
    refreshBootstrap,
  } = useCinevora();

  const [couponInput, setCouponInput] = useState(draft?.couponCode ?? '');
  const [couponError, setCouponError] = useState<string | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const [customerName, setCustomerName] = useState(user?.fullName || 'Guest Movie Fan');
  const [customerEmail, setCustomerEmail] = useState(user?.email || 'guest@demo.cinevora.in');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(draft?.paymentMethod ?? 'UPI');
  const [paymentState, setPaymentState] = useState<'ready' | 'processing' | 'failed'>('ready');
  const [failureInfo, setFailureInfo] = useState<{ message: string; txId?: string } | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(300);

  useEffect(() => {
    if (user) {
      setCustomerName(user.fullName);
      setCustomerEmail(user.email);
    }
  }, [user]);

  useEffect(() => {
    if (step === 'confirmation' || !draft) return;
    const tick = () => {
      const rem = Math.max(0, Math.floor((draft.lockExpiresAt - Date.now()) / 1000));
      setSecondsLeft(rem);
      if (rem === 0) {
        showToast('Seat lock expired. Please re-select seats.', 'error');
        navigate(`/seats/${encodeURIComponent(draft.show.id)}`);
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [draft, step, navigate, showToast]);

  // STEP 4: BOOKING CONFIRMATION PAGE
  if (step === 'confirmation') {
    const booking = lastConfirmedBooking;
    if (!booking) {
      return (
        <div className="mx-auto max-w-xl px-4 py-20 text-center">
          <h1 className="font-display text-2xl font-bold text-white">No Recent Booking</h1>
          <p className="mt-2 text-sm text-white/60">
            View all your confirmed tickets in My Bookings.
          </p>
          <button
            type="button"
            onClick={() => navigate('/my-bookings')}
            className="mt-5 rounded-lg bg-[#E50914] px-5 py-2.5 text-xs font-semibold text-white cursor-pointer"
          >
            Go to My Bookings
          </button>
        </div>
      );
    }

    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-6">
        <div className="rounded-2xl border border-[#22C55E]/35 bg-[#18181F] p-8 text-center">
          <CheckCircle2 className="mx-auto h-14 w-14 text-[#22C55E]" />
          <p className="mt-3 font-mono text-xs text-[#F5C518]">
            BOOKING ID: {booking.id} · TXN: {booking.transactionId}
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-white">
            Booking Confirmed!
          </h1>
          <p className="mt-2 text-sm text-white/70">
            Your digital QR ticket for <span className="font-semibold text-white">{booking.movieTitle}</span>{' '}
            is ready. Demo booking — not valid for real cinema entry.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-3 rounded-xl border border-white/8 bg-[#101014] p-4 text-left text-xs sm:grid-cols-4">
            <div>
              <p className="text-white/50">Theatre</p>
              <p className="mt-0.5 font-semibold text-white">{booking.theatreName}</p>
            </div>
            <div>
              <p className="text-white/50">Date & Time</p>
              <p className="mt-0.5 font-mono font-semibold text-white tabular-nums">
                {booking.showDate} · {booking.showTime}
              </p>
            </div>
            <div>
              <p className="text-white/50">Seats ({booking.seats.length})</p>
              <p className="mt-0.5 font-mono font-semibold text-[#22C55E]">
                {booking.seats.map((s) => s.code).join(', ')}
              </p>
            </div>
            <div>
              <p className="text-white/50">Total Paid</p>
              <p className="mt-0.5 font-mono font-semibold text-[#F5C518] tabular-nums">
                {formatInr(booking.pricing.totalPayable)}
              </p>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate(`/ticket/${booking.id}`)}
              className="flex items-center gap-2 rounded-lg bg-[#E50914] px-6 py-3 text-sm font-bold text-white hover:bg-[#C80812] cursor-pointer"
            >
              <Ticket className="h-4 w-4" />
              <span>View Digital QR Ticket & PDF</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/my-bookings')}
              className="rounded-lg border border-white/15 bg-[#101014] px-5 py-3 text-sm font-semibold text-white hover:bg-[#24242C] cursor-pointer"
            >
              My Bookings
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!draft) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-white">No Active Seat Reservation</h1>
        <p className="mt-2 text-sm text-white/60">
          Select a movie, showtime, and seats first to review your booking summary and checkout.
        </p>
        <button
          type="button"
          onClick={() => navigate('/movies')}
          className="mt-5 rounded-lg bg-[#E50914] px-5 py-2.5 text-xs font-semibold text-white cursor-pointer"
        >
          Browse Now Showing Movies
        </button>
      </div>
    );
  }

  const pricing = calculateBookingPricing({
    seats: draft.selectedSeats,
    foodItems: draft.foodItems,
    convenienceFeePerTicket: settings?.convenienceFeePerTicket ?? 30,
    gstRatePercent: settings?.gstRatePercent ?? 18,
    couponDiscountInr: draft.couponDiscountInr,
  });

  const handleApplyCoupon = async (codeOverride?: string) => {
    const code = (codeOverride ?? couponInput).trim().toUpperCase();
    if (!code) return;
    setApplyingCoupon(true);
    setCouponError(null);
    try {
      const res = await apiRequest<{ valid: true; discountInr: number; coupon: { code: string } }>(
        '/api/coupons/validate',
        {
          method: 'POST',
          token: authToken,
          body: {
            code,
            subtotalInr: pricing.ticketSubtotal + pricing.foodSubtotal,
          },
        },
      );
      setCouponInput(res.coupon.code);
      setDraft((prev) =>
        prev ? { ...prev, couponCode: res.coupon.code, couponDiscountInr: res.discountInr } : prev,
      );
      showToast(`Coupon ${res.coupon.code} applied! Saved ${formatInr(res.discountInr)}.`, 'success');
    } catch (err) {
      setCouponError(err instanceof Error ? err.message : 'Invalid coupon code.');
      setDraft((prev) => (prev ? { ...prev, couponCode: '', couponDiscountInr: 0 } : prev));
    } finally {
      setApplyingCoupon(false);
    }
  };

  const executePayment = async (simulateFailure: boolean) => {
    setPaymentState('processing');
    setFailureInfo(null);

    // Brief realistic gateway processing animation
    await new Promise((r) => window.setTimeout(r, 900));

    try {
      const res = await apiRequest<{ booking: BookingRecord }>('/api/bookings/checkout', {
        method: 'POST',
        token: authToken,
        body: {
          lockId: draft.lockId,
          showId: draft.show.id,
          foodItems: draft.foodItems,
          couponCode: draft.couponCode || undefined,
          paymentMethod,
          customerName,
          customerEmail,
          simulateFailure,
        },
      });
      setLastConfirmedBooking(res.booking);
      setDraft(null);
      await refreshBootstrap();
      showToast('Payment verified & QR ticket generated!', 'success');
      navigate('/confirmation');
    } catch (err: unknown) {
      const typedErr = err as Error & { payload?: { transactionId?: string } };
      setPaymentState('failed');
      setFailureInfo({
        message: typedErr.message || 'Payment failed.',
        txId: typedErr.payload?.transactionId,
      });
    }
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const paymentOptions: Array<{ id: PaymentMethod; label: string; sub: string; icon: React.ReactNode }> = [
    { id: 'UPI', label: 'UPI (GPay / PhonePe / BHIM)', sub: 'Instant zero-fee demo verification', icon: <Smartphone className="h-4 w-4 text-[#22C55E]" /> },
    { id: 'Debit Card', label: 'Debit Card', sub: 'RuPay, Visa, Mastercard (Tokenized Demo)', icon: <CreditCard className="h-4 w-4 text-[#F5C518]" /> },
    { id: 'Credit Card', label: 'Credit Card', sub: 'HDFC, ICICI, SBI, Axis (Tokenized Demo)', icon: <CreditCard className="h-4 w-4 text-[#38BDF8]" /> },
    { id: 'Net Banking', label: 'Net Banking', sub: 'All major Indian banks', icon: <Landmark className="h-4 w-4 text-white/75" /> },
    { id: 'Digital Wallet', label: 'Digital Wallets', sub: 'Paytm, Amazon Pay, Mobikwik', icon: <Wallet className="h-4 w-4 text-[#E50914]" /> },
  ];

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Progress Steps & Timer */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/8 pb-5">
        <div className="flex items-center gap-3 text-xs font-semibold">
          <span className={step === 'summary' ? 'text-[#E50914]' : 'text-white/55'}>1. Booking Summary</span>
          <span className="text-white/30">/</span>
          <span className={step === 'checkout' ? 'text-[#E50914]' : 'text-white/55'}>2. Guest Checkout</span>
          <span className="text-white/30">/</span>
          <span className={step === 'payment' ? 'text-[#E50914]' : 'text-white/55'}>3. Payment</span>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-[#F5C518]/35 bg-[#18181F] px-3.5 py-2 font-mono text-xs text-[#F5C518] tabular-nums">
          <Clock className="h-4 w-4" />
          <span>Reservation Timer: {mins}:{secs}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Main Panel */}
        <div className="lg:col-span-7 space-y-6">
          {step === 'summary' && (
            <>
              <div className="rounded-2xl border border-white/10 bg-[#18181F] p-6">
                <h1 className="font-display text-2xl font-bold text-white">Booking Summary</h1>
                <div className="mt-5 flex gap-4">
                  <PosterArt movie={draft.movie} className="h-32 w-24 shrink-0 rounded-lg" />
                  <div className="space-y-1.5 text-sm">
                    <h2 className="font-display text-xl font-bold text-white">{draft.movie.title}</h2>
                    <p className="text-xs text-white/65">
                      {draft.show.format} · {draft.show.language} · {draft.movie.ageRating}
                    </p>
                    <p className="text-xs text-white/80">{draft.theatre.name}</p>
                    <p className="font-mono text-xs text-[#F5C518] tabular-nums">
                      {draft.show.date} · {draft.show.startTime} · {draft.screen.name}
                    </p>
                    <p className="text-xs text-white/75">
                      Seats ({draft.selectedSeats.length}):{' '}
                      <span className="font-mono font-semibold text-[#22C55E]">
                        {draft.selectedSeats.map((s) => `${s.code} (${s.tier})`).join(', ')}
                      </span>
                    </p>
                  </div>
                </div>

                {draft.foodItems.length > 0 && (
                  <div className="mt-6 border-t border-white/8 pt-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-white">Pre-Ordered Food & Drinks</h3>
                      <button
                        type="button"
                        onClick={() => navigate('/food')}
                        className="text-xs font-medium text-[#E50914] hover:underline cursor-pointer"
                      >
                        Edit Snacks
                      </button>
                    </div>
                    <div className="mt-2.5 space-y-1.5 text-xs text-white/75">
                      {draft.foodItems.map((fi) => (
                        <div key={fi.productId} className="flex justify-between">
                          <span>
                            {fi.name} × {fi.quantity}
                          </span>
                          <span className="font-mono tabular-nums">{formatInr(fi.priceInr * fi.quantity)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Coupon Application */}
              <div className="rounded-2xl border border-white/10 bg-[#18181F] p-6 space-y-4">
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
                  <Tag className="h-4 w-4 text-[#F5C518]" />
                  <span>Apply Offer or Coupon Code</span>
                </h2>

                <div className="flex gap-2">
                  <label htmlFor="checkout-coupon-input" className="sr-only">
                    Coupon code
                  </label>
                  <input
                    id="checkout-coupon-input"
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Enter code (e.g. FIRST100, WEEKEND20)"
                    className="h-10 flex-1 rounded-lg border border-white/15 bg-[#101014] px-3 font-mono text-xs text-white uppercase placeholder-white/40"
                  />
                  <button
                    type="button"
                    disabled={applyingCoupon}
                    onClick={() => handleApplyCoupon()}
                    className="rounded-lg bg-[#E50914] px-5 text-xs font-semibold text-white hover:bg-[#C80812] disabled:opacity-50 cursor-pointer"
                  >
                    {applyingCoupon ? 'Checking...' : 'Apply'}
                  </button>
                </div>

                {couponError && <p className="text-xs text-[#E50914]">{couponError}</p>}

                <div className="flex flex-wrap gap-2">
                  {coupons.slice(0, 4).map((cp) => (
                    <button
                      key={cp.id}
                      type="button"
                      onClick={() => handleApplyCoupon(cp.code)}
                      className="rounded-lg border border-white/10 bg-[#101014] px-3 py-1.5 text-xs text-white/75 hover:border-[#F5C518] hover:text-white cursor-pointer"
                    >
                      <span className="font-mono font-bold text-[#F5C518]">{cp.code}</span> · {cp.title}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {step === 'checkout' && (
            <div className="rounded-2xl border border-white/10 bg-[#18181F] p-6 space-y-5">
              <button
                type="button"
                onClick={() => navigate('/summary')}
                className="inline-flex items-center gap-1.5 text-xs text-white/65 hover:text-white cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Summary</span>
              </button>
              <h1 className="font-display text-2xl font-bold text-white">Ticket Holder Details</h1>
              <p className="text-xs text-white/60">
                Your digital QR ticket will be issued under this name and linked to your account.
              </p>

              <div className="space-y-4">
                <div>
                  <label htmlFor="checkout-name" className="mb-1 block text-xs text-white/70">
                    Full Name
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="h-11 w-full rounded-lg border border-white/15 bg-[#101014] px-3.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label htmlFor="checkout-email" className="mb-1 block text-xs text-white/70">
                    Email Address (for Ticket Receipt)
                  </label>
                  <input
                    id="checkout-email"
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="h-11 w-full rounded-lg border border-white/15 bg-[#101014] px-3.5 text-sm text-white"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate('/payment')}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#E50914] py-3.5 text-sm font-bold text-white hover:bg-[#C80812] cursor-pointer"
              >
                <span>Continue to Payment</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {step === 'payment' && (
            <div className="rounded-2xl border border-white/10 bg-[#18181F] p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h1 className="font-display text-2xl font-bold text-white">Secure Payment</h1>
                <span className="font-mono text-[11px] text-[#F5C518]">RAZORPAY TEST / DEMO MODE</span>
              </div>

              <p className="rounded-xl border border-white/10 bg-[#101014] p-3.5 text-xs text-white/70">
                No real card numbers, CVVs, or UPI PINs are collected or stored. Select a payment method
                below to simulate verified server-side payment confirmation or test a declined payment.
              </p>

              {paymentState === 'processing' ? (
                <div className="py-14 text-center space-y-3">
                  <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-[#E50914] border-t-transparent" />
                  <p className="font-display text-lg font-bold text-white">
                    Verifying Payment with Gateway...
                  </p>
                  <p className="text-xs text-white/60">
                    Validating signature and confirming seats atomically on server.
                  </p>
                </div>
              ) : paymentState === 'failed' ? (
                <div className="rounded-xl border border-[#E50914]/40 bg-[#E50914]/10 p-6 text-center space-y-3">
                  <AlertTriangle className="mx-auto h-10 w-10 text-[#E50914]" />
                  <h2 className="font-display text-xl font-bold text-white">Payment Failed</h2>
                  <p className="text-xs text-white/80">{failureInfo?.message}</p>
                  {failureInfo?.txId && (
                    <p className="font-mono text-[11px] text-white/55">Ref: {failureInfo.txId}</p>
                  )}
                  <div className="flex justify-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/seats/${encodeURIComponent(draft.show.id)}`)}
                      className="rounded-lg bg-[#E50914] px-5 py-2.5 text-xs font-bold text-white cursor-pointer"
                    >
                      Re-select Seats & Retry Payment
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="space-y-2.5">
                    {paymentOptions.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPaymentMethod(opt.id)}
                        className={`flex w-full items-center justify-between rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                          paymentMethod === opt.id
                            ? 'border-[#E50914] bg-[#E50914]/10'
                            : 'border-white/10 bg-[#101014] hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          {opt.icon}
                          <div>
                            <p className="text-sm font-semibold text-white">{opt.label}</p>
                            <p className="text-xs text-white/55">{opt.sub}</p>
                          </div>
                        </div>
                        <span
                          className={`h-4 w-4 rounded-full border-2 ${
                            paymentMethod === opt.id ? 'border-[#E50914] bg-[#E50914]' : 'border-white/30'
                          }`}
                        />
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => executePayment(false)}
                      className="flex-1 rounded-lg bg-[#22C55E] py-3.5 text-sm font-bold text-[#101014] hover:bg-[#16A34A] transition-colors cursor-pointer"
                    >
                      Pay {formatInr(pricing.totalPayable)} via {paymentMethod}
                    </button>
                    <button
                      type="button"
                      onClick={() => executePayment(true)}
                      className="rounded-lg border border-white/15 bg-[#101014] px-4 py-3.5 text-xs font-semibold text-white/75 hover:border-[#E50914] hover:text-white cursor-pointer"
                    >
                      Simulate Failure
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Right Sticky Order Price Breakdown */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 rounded-2xl border border-white/10 bg-[#18181F] p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-white">Price Breakdown</h2>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between text-white/80">
                <span>Tickets ({draft.selectedSeats.length})</span>
                <span className="font-mono tabular-nums">{formatInr(pricing.ticketSubtotal)}</span>
              </div>
              <div className="flex justify-between text-white/80">
                <span>Food & Drinks ({draft.foodItems.reduce((s, i) => s + i.quantity, 0)})</span>
                <span className="font-mono tabular-nums">{formatInr(pricing.foodSubtotal)}</span>
              </div>
              <div className="flex justify-between text-white/65 text-xs">
                <span>Convenience Fee</span>
                <span className="font-mono tabular-nums">{formatInr(pricing.convenienceFee)}</span>
              </div>
              <div className="flex justify-between text-white/65 text-xs">
                <span>Applicable Taxes (GST)</span>
                <span className="font-mono tabular-nums">{formatInr(pricing.gstAmount)}</span>
              </div>
              {pricing.couponDiscount > 0 && (
                <div className="flex justify-between text-[#22C55E] text-xs font-semibold">
                  <span>Coupon Discount ({draft.couponCode})</span>
                  <span className="font-mono tabular-nums">-{formatInr(pricing.couponDiscount)}</span>
                </div>
              )}
            </div>

            <div className="border-t border-white/10 pt-4 flex items-center justify-between">
              <span className="font-display text-base font-bold text-white">Final Payable</span>
              <span className="font-mono text-2xl font-extrabold text-[#F5C518] tabular-nums">
                {formatInr(pricing.totalPayable)}
              </span>
            </div>

            {step === 'summary' && (
              <button
                type="button"
                onClick={() => navigate('/checkout')}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#E50914] py-3.5 text-sm font-bold text-white hover:bg-[#C80812] cursor-pointer"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            <p className="flex items-center gap-2 text-[11px] text-white/50">
              <ShieldCheck className="h-4 w-4 text-[#22C55E] shrink-0" />
              <span>Double-booking protected · Instant Digital QR Ticket upon payment</span>
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
};
