import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import { ArrowLeft, CheckCircle2, Copy, Download, Film, Printer } from 'lucide-react';
import { useCinevora } from '../context/CinevoraContext';
import type { BookingRecord } from '../core/types';
import { apiRequest, formatInr } from '../lib/api';

interface DigitalTicketPageProps {
  bookingId: string;
}

export const DigitalTicketPage: React.FC<DigitalTicketPageProps> = ({ bookingId }) => {
  const { lastConfirmedBooking, authToken, navigate, showToast } = useCinevora();
  const [booking, setBooking] = useState<BookingRecord | null>(
    lastConfirmedBooking?.id === bookingId ? lastConfirmedBooking : null,
  );
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [loading, setLoading] = useState(!booking);

  useEffect(() => {
    if (booking) return;
    if (!authToken) {
      setLoading(false);
      return;
    }
    apiRequest<{ bookings: BookingRecord[] }>('/api/bookings/me', { token: authToken })
      .then((res) => {
        const found = res.bookings.find((b) => b.id === bookingId || b.ticketId === bookingId);
        if (found) setBooking(found);
      })
      .finally(() => setLoading(false));
  }, [bookingId, authToken, booking]);

  useEffect(() => {
    if (!booking) return;
    QRCode.toDataURL(booking.qrPayload, {
      width: 240,
      margin: 2,
      color: { dark: '#101014', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [booking]);

  const handleDownloadPdf = () => {
    if (!booking) return;
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    doc.setFillColor(16, 16, 20);
    doc.rect(0, 0, 595, 842, 'F');

    doc.setTextColor(229, 9, 20);
    doc.setFontSize(22);
    doc.text('CINEVORA 360 — DIGITAL CINEMA TICKET', 40, 60);

    doc.setTextColor(245, 197, 24);
    doc.setFontSize(10);
    doc.text('DEMO TICKET — NOT VALID FOR REAL CINEMA ENTRY', 40, 80);

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.text(booking.movieTitle, 40, 125);

    doc.setFontSize(11);
    const lines = [
      `Booking ID: ${booking.id}`,
      `Ticket ID: ${booking.ticketId}`,
      `Customer: ${booking.customerName} (${booking.customerEmail})`,
      `Theatre: ${booking.theatreName}, ${booking.city}`,
      `Screen: ${booking.screenName}`,
      `Show Date & Time: ${booking.showDate} at ${booking.showTime}`,
      `Format & Language: ${booking.format} · ${booking.language}`,
      `Seats: ${booking.seats.map((s) => `${s.code} (${s.tier})`).join(', ')}`,
      `Food Order: ${
        booking.foodItems.length > 0
          ? booking.foodItems.map((f) => `${f.name} x${f.quantity}`).join(', ')
          : 'None'
      }`,
      `Total Paid: INR ${booking.pricing.totalPayable} (${booking.paymentMethod})`,
      `Transaction ID: ${booking.transactionId}`,
      `Status: ${booking.status.toUpperCase()}`,
    ];
    let y = 160;
    for (const line of lines) {
      doc.text(line, 40, y);
      y += 22;
    }

    if (qrDataUrl) {
      doc.addImage(qrDataUrl, 'PNG', 390, 145, 160, 160);
    }

    doc.setFontSize(9);
    doc.setTextColor(180, 180, 190);
    doc.text(`QR Verification Payload: ${booking.qrPayload}`, 40, y + 30);
    doc.save(`CINEVORA-Ticket-${booking.id}.pdf`);
    showToast('PDF ticket downloaded!', 'success');
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14">
        <div className="h-[460px] animate-pulse rounded-2xl bg-[#18181F]" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-white">Ticket Not Found</h1>
        <p className="mt-2 text-sm text-white/60">
          Sign in to access your booking history and digital tickets.
        </p>
        <button
          type="button"
          onClick={() => navigate('/my-bookings')}
          className="mt-5 rounded-lg bg-[#E50914] px-5 py-2.5 text-xs font-semibold text-white cursor-pointer"
        >
          View My Bookings
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('/my-bookings')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-white/70 hover:text-white cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>My Bookings</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="flex items-center gap-1.5 rounded-lg bg-[#E50914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C80812] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download Ticket PDF</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#18181F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#24242C] cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print Ticket</span>
          </button>
        </div>
      </div>

      {/* Printable Digital Cinema Ticket */}
      <div
        id="printable-ticket"
        className="overflow-hidden rounded-2xl border border-white/15 bg-[#18181F] shadow-2xl"
      >
        {/* Top Brand Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#E50914] px-6 py-4 text-white">
          <div className="flex items-center gap-2 font-display text-lg font-extrabold">
            <Film className="h-5 w-5" />
            <span>CINEVORA 360 · E-TICKET</span>
          </div>
          <span className="font-mono text-xs font-semibold">
            {booking.status.toUpperCase()}
            {booking.checkedIn ? ' · CHECKED IN' : ''}
          </span>
        </div>

        {/* Demo Watermark Banner */}
        <div className="border-b border-white/10 bg-[#F5C518]/10 px-6 py-2 text-center font-mono text-[11px] font-semibold text-[#F5C518]">
          DEMO TICKET — SIMULATED FOR CINEVORA 360 · NOT VALID FOR REAL CINEMA ENTRY
        </div>

        <div className="grid grid-cols-1 gap-6 p-6 md:grid-cols-12">
          {/* Ticket Details */}
          <div className="md:col-span-8 space-y-5">
            <div>
              <p className="text-xs text-white/55">
                {booking.format} · {booking.language}
              </p>
              <h1 className="mt-0.5 font-display text-2xl font-extrabold text-white sm:text-3xl">
                {booking.movieTitle}
              </h1>
              <p className="mt-1 text-sm text-white/75">
                {booking.theatreName}, {booking.city}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs sm:grid-cols-3">
              <div>
                <p className="text-white/50">Show Date</p>
                <p className="mt-0.5 font-mono font-semibold text-white tabular-nums">{booking.showDate}</p>
              </div>
              <div>
                <p className="text-white/50">Show Time</p>
                <p className="mt-0.5 font-mono font-semibold text-[#F5C518] tabular-nums">
                  {booking.showTime}
                </p>
              </div>
              <div>
                <p className="text-white/50">Screen</p>
                <p className="mt-0.5 font-semibold text-white">Screen {booking.screenNumber}</p>
              </div>
              <div>
                <p className="text-white/50">Seats & Tier</p>
                <p className="mt-0.5 font-mono font-semibold text-[#22C55E]">
                  {booking.seats.map((s) => s.code).join(', ')}
                </p>
                <p className="text-[11px] text-white/55">
                  {Array.from(new Set(booking.seats.map((s) => s.tier))).join(', ')}
                </p>
              </div>
              <div>
                <p className="text-white/50">Customer</p>
                <p className="mt-0.5 font-semibold text-white">{booking.customerName}</p>
              </div>
              <div>
                <p className="text-white/50">Total Paid</p>
                <p className="mt-0.5 font-mono font-bold text-white tabular-nums">
                  {formatInr(booking.pricing.totalPayable)}
                </p>
              </div>
            </div>

            {booking.foodItems.length > 0 && (
              <div className="rounded-xl border border-white/8 bg-[#101014] p-3.5 text-xs">
                <p className="font-semibold text-[#F5C518]">Food & Drinks Pre-Order</p>
                <p className="mt-1 text-white/75">
                  {booking.foodItems.map((f) => `${f.name} × ${f.quantity}`).join(' · ')}
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 border-t border-white/8 pt-4 font-mono text-[11px] text-white/55">
              <div>Booking ID: {booking.id}</div>
              <div>Ticket ID: {booking.ticketId}</div>
              <div>Payment: {booking.paymentMethod}</div>
              <div>Booked: {booking.bookingDate.slice(0, 10)}</div>
            </div>
          </div>

          {/* Scannable QR Code Column */}
          <div className="flex flex-col items-center justify-center border-t border-dashed border-white/15 pt-6 md:col-span-4 md:border-l md:border-t-0 md:pl-6 md:pt-0">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR Code for ticket ${booking.ticketId}`}
                className="h-44 w-44 rounded-xl bg-white p-2"
              />
            ) : (
              <div className="h-44 w-44 animate-pulse rounded-xl bg-white/10" />
            )}

            <p className="mt-3 text-center font-mono text-[11px] text-white/65 break-all">
              {booking.ticketId}
            </p>

            {booking.checkedIn ? (
              <p className="mt-2 flex items-center gap-1 text-xs font-semibold text-[#22C55E]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Checked In</span>
              </p>
            ) : (
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(booking.qrPayload).catch(() => {});
                  showToast('QR payload copied! Test scanning in Manager Portal.', 'success');
                }}
                className="mt-3 flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#101014] px-3 py-1.5 text-[11px] font-medium text-white/80 hover:text-white cursor-pointer"
              >
                <Copy className="h-3 w-3" />
                <span>Copy QR Code for Staff Scan</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
