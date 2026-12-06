import React, { useState } from 'react';
import { Copy, Mail, MapPin, Phone, Send, Tag } from 'lucide-react';
import { useCinevora } from '../context/CinevoraContext';
import { HOME_FAQS } from '../core/catalog';
import { apiRequest, formatInr } from '../lib/api';

interface InfoAndPolicyPagesProps {
  page:
    | 'offers'
    | 'about'
    | 'contact'
    | 'help'
    | 'privacy'
    | 'terms'
    | 'refund'
    | 'not_found';
}

export const InfoAndPolicyPages: React.FC<InfoAndPolicyPagesProps> = ({ page }) => {
  const { coupons, navigate, showToast } = useCinevora();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('Booking Assistance');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  if (page === 'offers') {
    return (
      <div className="mx-auto max-w-[1380px] px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        <div className="border-b border-white/8 pb-6">
          <p className="text-xs font-medium text-[#F5C518]">Server-Validated Promotional Codes</p>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-white sm:text-4xl">
            Exclusive Offers & Coupons
          </h1>
        </div>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {coupons.map((cp) => (
            <div
              key={cp.id}
              className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#18181F] p-6"
            >
              <div>
                <p className="flex items-center gap-1.5 text-xs font-medium text-[#F5C518]">
                  <Tag className="h-3.5 w-3.5" />
                  <span>{cp.category}</span>
                </p>
                <h2 className="mt-2 font-display text-xl font-bold text-white">{cp.title}</h2>
                <p className="mt-2 text-xs leading-relaxed text-white/65">{cp.description}</p>
                <p className="mt-3 text-[11px] text-white/50 tabular-nums">
                  Min booking: {formatInr(cp.minBookingInr)} · Max savings: {formatInr(cp.maxDiscountInr)} · Valid till {cp.expiresAt}
                </p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-white/8 pt-4">
                <span className="font-mono text-base font-bold tracking-wider text-white">{cp.code}</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(cp.code).catch(() => {});
                    showToast(`Copied ${cp.code}! Apply it in Booking Summary.`, 'success');
                  }}
                  className="flex items-center gap-1.5 rounded-lg bg-[#E50914] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#C80812] cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Code</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (page === 'contact') {
    const handleContactSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setSending(true);
      try {
        const res = await apiRequest<{ message: string }>('/api/contact', {
          method: 'POST',
          body: { name, email, subject, message },
        });
        setName('');
        setEmail('');
        setMessage('');
        showToast(res.message, 'success');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to send message.', 'error');
      } finally {
        setSending(false);
      }
    };

    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-5">
          <p className="text-xs font-medium text-[#F5C518]">24/7 Cinema Guest Support</p>
          <h1 className="font-display text-3xl font-extrabold text-white">Contact CINEVORA 360</h1>
          <p className="text-sm leading-relaxed text-white/65">
            Have a question about seat locks, bulk group bookings, theatre partnerships, or refunds?
            Send our support desk a message directly.
          </p>
          <div className="space-y-3 pt-2 text-sm text-white/75">
            <p className="flex items-center gap-2.5">
              <MapPin className="h-4 w-4 text-[#E50914]" /> Galleria Promenade, VIP Road, Vesu, Surat 395007
            </p>
            <p className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 text-[#E50914]" /> support@cinevora.demo.in
            </p>
            <p className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 text-[#E50914]" /> 1800-360-CINE (Demo Toll-Free)
            </p>
          </div>
        </div>

        <form
          onSubmit={handleContactSubmit}
          className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#18181F] p-6 space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="contact-name" className="mb-1 block text-xs text-white/70">Full Name</label>
              <input
                id="contact-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10 w-full rounded-lg border border-white/15 bg-[#101014] px-3 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="contact-email" className="mb-1 block text-xs text-white/70">Email</label>
              <input
                id="contact-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-10 w-full rounded-lg border border-white/15 bg-[#101014] px-3 text-sm text-white"
              />
            </div>
          </div>
          <div>
            <label htmlFor="contact-subject" className="mb-1 block text-xs text-white/70">Topic</label>
            <select
              id="contact-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="h-10 w-full rounded-lg border border-white/15 bg-[#101014] px-3 text-sm text-white"
            >
              <option>Booking Assistance</option>
              <option>Cancellation & Refund</option>
              <option>Theatre Partnership</option>
              <option>Technical Feedback</option>
            </select>
          </div>
          <div>
            <label htmlFor="contact-message" className="mb-1 block text-xs text-white/70">Message</label>
            <textarea
              id="contact-message"
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-[#101014] p-3 text-sm text-white"
            />
          </div>
          <button
            type="submit"
            disabled={sending}
            className="flex items-center gap-2 rounded-lg bg-[#E50914] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#C80812] cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
            <span>{sending ? 'Sending...' : 'Send Message'}</span>
          </button>
        </form>
      </div>
    );
  }

  if (page === 'not_found') {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center space-y-4">
        <p className="font-mono text-5xl font-extrabold text-[#E50914]">404</p>
        <h1 className="font-display text-3xl font-bold text-white">Reel Not Found</h1>
        <p className="text-sm text-white/65">
          The page you are looking for does not exist on CINEVORA 360.
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="rounded-lg bg-[#E50914] px-6 py-3 text-sm font-bold text-white cursor-pointer"
        >
          Back to Home
        </button>
      </div>
    );
  }

  const contentMap: Record<
    'about' | 'help' | 'privacy' | 'terms' | 'refund',
    { kicker: string; title: string; sections: Array<{ heading: string; body: string }> }
  > = {
    about: {
      kicker: 'Our Story',
      title: 'About CINEVORA 360',
      sections: [
        {
          heading: 'Your Movie. Your Seat. Your Experience.',
          body: 'CINEVORA 360 is a modern cinema ticketing platform engineered for moviegoers across Surat, Ahmedabad, Vadodara, and Rajkot. From 150-seat interactive auditoriums and optional 3D sightline previews to pre-ordered gourmet snacks and instant QR digital tickets, every touchpoint is crafted for speed and clarity.',
        },
        {
          heading: 'Automatic Daily Movie Rotation',
          body: 'Our Asia/Kolkata scheduler guarantees deterministic 7-day advance programming across 20 demo theatres, rotating 1 fresh title into each 3-screen lineup every day while strictly protecting confirmed guest reservations.',
        },
        {
          heading: 'Demo Mode Transparency',
          body: 'All 100 Now Showing titles, 10 Coming Soon titles, 20 Gujarat multiplex listings, Razorpay test payments, and digital QR passes are demo data for full-stack demonstration and are not valid for real cinema admission.',
        },
      ],
    },
    help: {
      kicker: 'Support Center',
      title: 'Help & Support',
      sections: HOME_FAQS.map((f) => ({ heading: f.question, body: f.answer })),
    },
    privacy: {
      kicker: 'Legal & Trust',
      title: 'Privacy Policy',
      sections: [
        {
          heading: 'Minimal Data Collection',
          body: 'CINEVORA 360 collects only the essential details needed to issue tickets and manage bookings: full name, email address, preferred city, and booking records.',
        },
        {
          heading: 'Payment Security',
          body: 'We never store raw debit/credit card numbers, CVVs, or UPI PINs. All payment transactions are handled via tokenized gateway sessions.',
        },
        {
          heading: 'Account Access & Control',
          body: 'Customers can access only their own personal bookings, tickets, wishlist, and notifications. Passwords are salted and hashed server-side using scrypt.',
        },
      ],
    },
    terms: {
      kicker: 'Platform Rules',
      title: 'Terms & Conditions',
      sections: [
        {
          heading: 'Seat Reservation & Expiry',
          body: 'Selected seats are temporarily locked for 5 minutes during checkout. Unpaid reservations automatically expire and return to public availability.',
        },
        {
          heading: 'Single-Entry QR Tickets',
          body: 'Each confirmed booking generates a cryptographically signed QR ticket valid for single check-in. Duplicate scans are automatically rejected by theatre verification staff.',
        },
        {
          heading: 'Demo Platform Disclaimer',
          body: 'This application operates in demo mode. Tickets and payment receipts generated here are simulated and carry no monetary charge or physical theatre admission value.',
        },
      ],
    },
    refund: {
      kicker: 'Fair Cancellation',
      title: 'Cancellation & Refund Policy',
      sections: [
        {
          heading: 'Before Showtime Cancellations',
          body: 'Confirmed tickets may be cancelled directly from My Bookings before check-in. Seats are released immediately to the auditorium inventory.',
        },
        {
          heading: 'Refund Calculation & Tracking',
          body: 'Eligible cancellations receive an 85% refund (excluding non-refundable gateway convenience fees) tracked live under Customer Dashboard → Payments & Refunds.',
        },
        {
          heading: 'Failed Payments',
          body: 'If a payment fails or is declined, locked seats are immediately released with zero charge.',
        },
      ],
    },
  };

  const doc = contentMap[page];

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="border-b border-white/8 pb-6">
        <p className="text-xs font-medium text-[#F5C518]">{doc.kicker}</p>
        <h1 className="mt-1 font-display text-3xl font-extrabold text-white sm:text-4xl">
          {doc.title}
        </h1>
      </div>
      <div className="space-y-6">
        {doc.sections.map((sec) => (
          <section key={sec.heading} className="rounded-2xl border border-white/8 bg-[#18181F] p-6">
            <h2 className="font-display text-lg font-bold text-white">{sec.heading}</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/70">{sec.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
};
