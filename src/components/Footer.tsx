import React from 'react';
import { Film, Mail, MapPin, Phone } from 'lucide-react';
import { useCinevora } from '../context/CinevoraContext';

export const Footer: React.FC = () => {
  const { navigate, selectedCity, setSelectedCity, cities } = useCinevora();

  const link = (label: string, path: string) => (
    <a
      key={path}
      href={path}
      onClick={(e) => {
        e.preventDefault();
        navigate(path);
      }}
      className="block text-sm text-white/65 hover:text-white transition-colors"
    >
      {label}
    </a>
  );

  return (
    <footer className="mt-20 border-t border-white/8 bg-[#0C0C10]">
      <div className="mx-auto max-w-[1380px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-5">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5 font-display text-xl font-extrabold text-white">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E50914]">
                <Film className="h-4 w-4 text-white" />
              </span>
              <span>
                CINEVORA 360<span className="text-[#E50914]">.</span>
              </span>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-white/65">
              Your Movie. Your Seat. Your Experience. Smart cinema ticketing across Surat,
              Ahmedabad, Vadodara, and Rajkot with live seat locking, gourmet cinema snacks, and
              instant QR tickets.
            </p>
            <p className="text-xs text-white/45">
              Demo Platform Notice: All movie listings, ratings, theatre schedules, payments, and
              digital QR tickets are fictional demo data and are not valid for real cinema entry.
            </p>
            <div className="flex flex-wrap gap-3 pt-1 text-xs text-white/60">
              {cities.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    setSelectedCity(c);
                    navigate('/theatres');
                  }}
                  className={`cursor-pointer transition-colors ${
                    selectedCity === c ? 'text-[#F5C518] font-semibold' : 'hover:text-white'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Explore */}
          <div className="space-y-3">
            <h3 className="font-display text-sm font-semibold text-white">Explore Cinema</h3>
            <div className="space-y-2.5">
              {link('All Movies', '/movies')}
              {link('Now Showing (100)', '/now-showing')}
              {link('Coming Soon (10)', '/coming-soon')}
              {link('Theatres & Screens', '/theatres')}
              {link('Food & Drinks Menu', '/food')}
              {link('Offers & Coupons', '/offers')}
            </div>
          </div>

          {/* Portals & Account */}
          <div className="space-y-3">
            <h3 className="font-display text-sm font-semibold text-white">Accounts & Portals</h3>
            <div className="space-y-2.5">
              {link('Customer Profile', '/profile')}
              {link('My Bookings & Tickets', '/my-bookings')}
              {link('Wishlist', '/wishlist')}
              {link('Theatre Manager Portal', '/manager')}
              {link('Super Admin & Analytics', '/admin')}
              {link('Sign In / Register', '/login')}
            </div>
          </div>

          {/* Support & Policies */}
          <div className="space-y-3">
            <h3 className="font-display text-sm font-semibold text-white">Support & Policies</h3>
            <div className="space-y-2.5">
              {link('About CINEVORA', '/about')}
              {link('Contact Us', '/contact')}
              {link('Help & Support', '/help')}
              {link('Privacy Policy', '/privacy')}
              {link('Terms & Conditions', '/terms')}
              {link('Cancellation & Refunds', '/refund-policy')}
            </div>
            <div className="pt-3 space-y-1.5 text-xs text-white/55">
              <p className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-[#E50914]" /> Vesu Flagship Hub, Surat, Gujarat
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-[#E50914]" /> support@cinevora.demo.in
              </p>
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-[#E50914]" /> 1800-360-CINE (Demo)
              </p>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/8 pt-6 text-xs text-white/45 sm:flex-row">
          <p>© {new Date().getFullYear()} CINEVORA 360 — Smart Movie & Theatre Booking System. All demo listings.</p>
          <p>Asia/Kolkata Daily Rotation · INR (₹) · Gujarat Multiplex Network</p>
        </div>
      </div>
    </footer>
  );
};
