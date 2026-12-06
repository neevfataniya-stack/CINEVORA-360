import React, { useState } from 'react';
import {
  Bell,
  Film,
  MapPin,
  Menu,
  Search,
  Ticket,
  User as UserIcon,
  X,
  Shield,
  Building2,
} from 'lucide-react';
import { useCinevora } from '../context/CinevoraContext';
import type { CityName } from '../core/types';

export const Header: React.FC = () => {
  const {
    route,
    navigate,
    cities,
    selectedCity,
    setSelectedCity,
    user,
    notifications,
    markAllNotificationsRead,
    setSearchOpen,
  } = useCinevora();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const navLinks = [
    { label: 'Home', path: '/' },
    { label: 'Movies', path: '/movies' },
    { label: 'Theatres', path: '/theatres' },
    { label: 'Coming Soon', path: '/coming-soon' },
    { label: 'Offers', path: '/offers' },
  ];

  const handleNav = (path: string) => {
    setMobileOpen(false);
    setNotifOpen(false);
    navigate(path);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/8 bg-[#101014]/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleNav('/');
          }}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 font-display text-xl font-extrabold tracking-tight text-white"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E50914] text-white">
            <Film className="h-4 w-4" />
          </span>
          <span>
            CINEVORA<span className="text-[#E50914]">.</span>
          </span>
        </a>

        {/* Zone 2: Primary Nav Links */}
        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-6 text-sm font-medium">
          {navLinks.map((item) => {
            const active =
              route === item.path ||
              (item.path === '/movies' && (route === '/now-showing' || route.startsWith('/movie/')));
            return (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(item.path);
                }}
                className={`whitespace-nowrap shrink-0 transition-colors pb-0.5 ${
                  active
                    ? 'text-white border-b-2 border-[#E50914]'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: City, Search, Notifications, My Bookings & Account */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* City Selector */}
          <div className="relative hidden sm:flex items-center">
            <MapPin className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#E50914]" />
            <label htmlFor="header-city-select" className="sr-only">
              Select City
            </label>
            <select
              id="header-city-select"
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value as CityName)}
              className="h-9 rounded-lg border border-white/12 bg-[#18181F] pl-7 pr-7 text-xs font-medium text-white hover:border-white/25 transition-colors cursor-pointer"
            >
              {cities.map((c) => (
                <option key={c} value={c} className="bg-[#18181F] text-white">
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Search Movies Button */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search movies"
            className="flex h-9 items-center gap-2 rounded-lg border border-white/12 bg-[#18181F] px-3 text-xs font-medium text-white/80 hover:border-white/25 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Search Movies</span>
          </button>

          {/* Notifications Popover */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((o) => !o);
                if (!notifOpen && unreadCount > 0) {
                  markAllNotificationsRead();
                }
              }}
              aria-label="Notifications"
              aria-expanded={notifOpen}
              className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-white/12 bg-[#18181F] text-white/80 hover:border-white/25 hover:text-white transition-colors cursor-pointer"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E50914] px-1 font-mono text-[10px] font-semibold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-xl border border-white/12 bg-[#18181F] p-4 shadow-2xl">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-display text-sm font-semibold text-white">Notifications</h3>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    aria-label="Close notifications"
                    className="text-white/50 hover:text-white cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <p className="py-6 text-center text-xs text-white/55">
                    Sign in to receive booking alerts, show reminders, and offers.
                  </p>
                ) : (
                  <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                    {notifications.slice(0, 6).map((n) => (
                      <div key={n.id} className="rounded-lg border border-white/8 bg-[#101014] p-2.5">
                        <p className="text-xs font-semibold text-white">{n.title}</p>
                        <p className="mt-1 text-xs leading-relaxed text-white/65">{n.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* My Bookings */}
          <button
            type="button"
            onClick={() => handleNav('/my-bookings')}
            className="hidden md:flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#18181F] px-3 text-xs font-medium text-white/85 hover:border-white/25 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Ticket className="h-3.5 w-3.5 text-[#F5C518]" />
            <span>My Bookings</span>
          </button>

          {/* Role Portal Shortcut when logged in as Manager or Admin */}
          {user?.role === 'theatre_manager' && (
            <button
              type="button"
              onClick={() => handleNav('/manager')}
              className="hidden md:flex h-9 items-center gap-1.5 rounded-lg bg-[#24242C] px-3 text-xs font-semibold text-[#F5C518] hover:bg-[#2E2E38] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Building2 className="h-3.5 w-3.5" />
              <span>Manager</span>
            </button>
          )}
          {user?.role === 'super_admin' && (
            <button
              type="button"
              onClick={() => handleNav('/admin')}
              className="hidden md:flex h-9 items-center gap-1.5 rounded-lg bg-[#24242C] px-3 text-xs font-semibold text-[#F5C518] hover:bg-[#2E2E38] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shield className="h-3.5 w-3.5" />
              <span>Admin</span>
            </button>
          )}

          {/* Login / Profile CTA */}
          {user ? (
            <button
              type="button"
              onClick={() => handleNav('/profile')}
              className="flex h-9 items-center gap-2 rounded-lg bg-[#E50914] px-3.5 text-xs font-semibold text-white hover:bg-[#C80812] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserIcon className="h-3.5 w-3.5" />
              <span className="max-w-[100px] truncate">{user.fullName.split(' ')[0]}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleNav('/login')}
              className="flex h-9 items-center gap-1.5 rounded-lg bg-[#E50914] px-4 text-xs font-semibold text-white hover:bg-[#C80812] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Sign In</span>
            </button>
          )}

          {/* Mobile Hamburger Menu */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="flex lg:hidden h-9 w-9 items-center justify-center rounded-lg border border-white/12 bg-[#18181F] text-white cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#14141A] px-4 py-4 lg:hidden">
          <div className="mb-4 flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#E50914]" />
            <select
              aria-label="Select City Mobile"
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value as CityName)}
              className="h-10 flex-1 rounded-lg border border-white/15 bg-[#18181F] px-3 text-sm text-white"
            >
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {navLinks.map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => handleNav(item.path)}
                className={`rounded-lg px-3 py-2.5 text-left text-sm font-medium ${
                  route === item.path ? 'bg-[#E50914] text-white' : 'bg-[#1C1C24] text-white/80'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleNav('/my-bookings')}
              className="rounded-lg bg-[#1C1C24] px-3 py-2.5 text-left text-sm font-medium text-white/80"
            >
              My Bookings
            </button>
            <button
              type="button"
              onClick={() => handleNav('/wishlist')}
              className="rounded-lg bg-[#1C1C24] px-3 py-2.5 text-left text-sm font-medium text-white/80"
            >
              Wishlist
            </button>
            <button
              type="button"
              onClick={() => handleNav('/manager')}
              className="rounded-lg bg-[#1C1C24] px-3 py-2.5 text-left text-sm font-medium text-[#F5C518]"
            >
              Manager Portal
            </button>
            <button
              type="button"
              onClick={() => handleNav('/admin')}
              className="rounded-lg bg-[#1C1C24] px-3 py-2.5 text-left text-sm font-medium text-[#F5C518]"
            >
              Super Admin
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
