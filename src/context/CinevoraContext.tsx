import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import type {
  BookingRecord,
  CityName,
  Coupon,
  CustomerReview,
  FoodCartItem,
  FoodProduct,
  Movie,
  NotificationItem,
  PaymentMethod,
  RotationConfig,
  ScheduledShow,
  ScreenConfig,
  SeatTier,
  Theatre,
  UserAccount,
  WebsiteSettings,
} from '../core/types';

export interface ActiveBookingDraft {
  show: ScheduledShow;
  movie: Movie;
  theatre: Theatre;
  screen: ScreenConfig;
  selectedSeats: Array<{ code: string; tier: SeatTier; priceInr: number }>;
  lockId: string;
  lockExpiresAt: number;
  foodItems: FoodCartItem[];
  couponCode: string;
  couponDiscountInr: number;
  paymentMethod: PaymentMethod;
}

interface BootstrapPayload {
  cities: CityName[];
  today: string;
  advanceDates: string[];
  movies: Movie[];
  theatres: Theatre[];
  foodProducts: FoodProduct[];
  coupons: Coupon[];
  reviews: CustomerReview[];
  rotationConfig: RotationConfig;
  settings: WebsiteSettings;
  adminSetupRequired: boolean;
  user: UserAccount | null;
  wishlist: string[];
  comingSoonAlerts: string[];
  notifications: NotificationItem[];
}

interface CinevoraContextValue {
  route: string;
  navigate: (path: string) => void;
  loading: boolean;
  error: string | null;
  cities: CityName[];
  selectedCity: CityName;
  setSelectedCity: (city: CityName) => void;
  today: string;
  advanceDates: string[];
  movies: Movie[];
  theatres: Theatre[];
  foodProducts: FoodProduct[];
  coupons: Coupon[];
  reviews: CustomerReview[];
  rotationConfig: RotationConfig | null;
  settings: WebsiteSettings | null;
  adminSetupRequired: boolean;
  user: UserAccount | null;
  authToken: string | null;
  wishlist: string[];
  comingSoonAlerts: string[];
  notifications: NotificationItem[];
  lastConfirmedBooking: BookingRecord | null;
  setLastConfirmedBooking: (booking: BookingRecord | null) => void;
  draft: ActiveBookingDraft | null;
  setDraft: React.Dispatch<React.SetStateAction<ActiveBookingDraft | null>>;
  clearDraftAndReleaseLock: () => Promise<void>;
  trailerMovie: Movie | null;
  setTrailerMovie: (movie: Movie | null) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  toast: { message: string; tone: 'success' | 'error' | 'info' } | null;
  showToast: (message: string, tone?: 'success' | 'error' | 'info') => void;
  refreshBootstrap: (overrideToken?: string | null) => Promise<void>;
  loginWithToken: (token: string, user: UserAccount) => Promise<void>;
  logout: () => Promise<void>;
  toggleWishlist: (movieId: string) => Promise<void>;
  toggleComingSoonNotify: (movieId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
}

const CinevoraContext = createContext<CinevoraContextValue | null>(null);

export const CinevoraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<string>(() => window.location.pathname || '/');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [cities, setCities] = useState<CityName[]>(['Surat', 'Ahmedabad', 'Vadodara', 'Rajkot']);
  const [selectedCity, setSelectedCity] = useState<CityName>('Surat');
  const [today, setToday] = useState('2026-12-06');
  const [advanceDates, setAdvanceDates] = useState<string[]>([]);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [theatres, setTheatres] = useState<Theatre[]>([]);
  const [foodProducts, setFoodProducts] = useState<FoodProduct[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [rotationConfig, setRotationConfig] = useState<RotationConfig | null>(null);
  const [settings, setSettings] = useState<WebsiteSettings | null>(null);
  const [adminSetupRequired, setAdminSetupRequired] = useState(false);

  // Auth token stored strictly in React memory (never localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserAccount | null>(null);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [comingSoonAlerts, setComingSoonAlerts] = useState<string[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [draft, setDraft] = useState<ActiveBookingDraft | null>(null);
  const [lastConfirmedBooking, setLastConfirmedBooking] = useState<BookingRecord | null>(null);
  const [trailerMovie, setTrailerMovie] = useState<Movie | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' | 'info' } | null>(null);

  const showToast = useCallback((message: string, tone: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3600);
  }, []);

  const navigate = useCallback((path: string) => {
    if (path !== window.location.pathname) {
      window.history.pushState({}, '', path);
    }
    setRoute(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => setRoute(window.location.pathname || '/');
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Update dynamic SEO title on route change
  useEffect(() => {
    const routeTitles: Record<string, string> = {
      '/': 'CINEVORA 360 — Smart Movie & Theatre Booking System',
      '/movies': 'All Movies — CINEVORA 360',
      '/now-showing': 'Now Showing (100 Movies) — CINEVORA 360',
      '/coming-soon': 'Coming Soon Movies — CINEVORA 360',
      '/theatres': 'Theatres & Showtimes — CINEVORA 360',
      '/offers': 'Exclusive Offers & Coupons — CINEVORA 360',
      '/food': 'Food & Drinks — CINEVORA 360',
      '/summary': 'Booking Summary — CINEVORA 360',
      '/checkout': 'Checkout — CINEVORA 360',
      '/payment': 'Secure Payment — CINEVORA 360',
      '/confirmation': 'Booking Confirmed — CINEVORA 360',
      '/my-bookings': 'My Bookings & Tickets — CINEVORA 360',
      '/wishlist': 'My Wishlist — CINEVORA 360',
      '/profile': 'Customer Profile — CINEVORA 360',
      '/login': 'Sign In — CINEVORA 360',
      '/register': 'Create Account — CINEVORA 360',
      '/manager': 'Theatre Manager Portal — CINEVORA 360',
      '/admin': 'Super Admin & Analytics — CINEVORA 360',
      '/about': 'About Us — CINEVORA 360',
      '/contact': 'Contact Us — CINEVORA 360',
      '/help': 'Help & Support — CINEVORA 360',
      '/privacy': 'Privacy Policy — CINEVORA 360',
      '/terms': 'Terms & Conditions — CINEVORA 360',
      '/refund-policy': 'Cancellation & Refund Policy — CINEVORA 360',
    };
    document.title = routeTitles[route] || 'CINEVORA 360 — Your Movie. Your Seat. Your Experience.';
  }, [route]);

  const refreshBootstrap = useCallback(
    async (overrideToken?: string | null) => {
      const tokenToUse = overrideToken !== undefined ? overrideToken : authToken;
      try {
        const data = await apiRequest<BootstrapPayload>('/api/bootstrap', { token: tokenToUse });
        setCities(data.cities);
        setToday(data.today);
        setAdvanceDates(data.advanceDates);
        setMovies(data.movies);
        setTheatres(data.theatres);
        setFoodProducts(data.foodProducts);
        setCoupons(data.coupons);
        setReviews(data.reviews);
        setRotationConfig(data.rotationConfig);
        setSettings(data.settings);
        setAdminSetupRequired(data.adminSetupRequired);
        if (data.user) {
          setUser(data.user);
          setWishlist(data.wishlist);
          setComingSoonAlerts(data.comingSoonAlerts);
          setNotifications(data.notifications);
        } else if (tokenToUse === null) {
          setUser(null);
          setWishlist([]);
          setComingSoonAlerts([]);
          setNotifications([]);
        }
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to connect to CINEVORA server.');
      } finally {
        setLoading(false);
      }
    },
    [authToken],
  );

  useEffect(() => {
    refreshBootstrap(null);
  }, []);

  const loginWithToken = useCallback(
    async (token: string, loggedInUser: UserAccount) => {
      setAuthToken(token);
      setUser(loggedInUser);
      setSelectedCity(loggedInUser.preferredCity);
      await refreshBootstrap(token);
    },
    [refreshBootstrap],
  );

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST', token: authToken });
    } catch {
      // ignore
    }
    setAuthToken(null);
    setUser(null);
    setWishlist([]);
    setComingSoonAlerts([]);
    setNotifications([]);
    showToast('Signed out safely.', 'info');
    navigate('/');
  }, [authToken, navigate, showToast]);

  const clearDraftAndReleaseLock = useCallback(async () => {
    if (draft?.lockId) {
      try {
        await apiRequest(`/api/locks/${draft.lockId}`, { method: 'DELETE', token: authToken });
      } catch {
        // ignore if already expired
      }
    }
    setDraft(null);
  }, [authToken, draft]);

  const toggleWishlist = useCallback(
    async (movieId: string) => {
      if (!authToken) {
        // Allow quick local toggle feedback & prompt login if guest
        setWishlist((prev) =>
          prev.includes(movieId) ? prev.filter((id) => id !== movieId) : [...prev, movieId],
        );
        showToast('Saved to session wishlist. Sign in to sync across your profile.', 'info');
        return;
      }
      try {
        const res = await apiRequest<{ wishlist: string[] }>('/api/wishlist/toggle', {
          method: 'POST',
          token: authToken,
          body: { movieId },
        });
        setWishlist(res.wishlist);
        showToast(
          res.wishlist.includes(movieId) ? 'Added to Wishlist' : 'Removed from Wishlist',
          'success',
        );
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to update wishlist', 'error');
      }
    },
    [authToken, showToast],
  );

  const toggleComingSoonNotify = useCallback(
    async (movieId: string) => {
      if (!authToken) {
        setComingSoonAlerts((prev) =>
          prev.includes(movieId) ? prev.filter((id) => id !== movieId) : [...prev, movieId],
        );
        showToast('Release reminder toggled! Sign in for persistent notifications.', 'success');
        return;
      }
      try {
        const res = await apiRequest<{ comingSoonAlerts: string[]; added: boolean }>(
          '/api/coming-soon/notify',
          { method: 'POST', token: authToken, body: { movieId } },
        );
        setComingSoonAlerts(res.comingSoonAlerts);
        await refreshBootstrap();
        showToast(
          res.added ? 'You will be notified when booking opens!' : 'Release reminder removed.',
          'success',
        );
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to update reminder', 'error');
      }
    },
    [authToken, refreshBootstrap, showToast],
  );

  const markAllNotificationsRead = useCallback(async () => {
    if (!authToken) return;
    try {
      const res = await apiRequest<{ notifications: NotificationItem[] }>('/api/notifications/read-all', {
        method: 'POST',
        token: authToken,
      });
      setNotifications(res.notifications);
    } catch {
      // ignore
    }
  }, [authToken]);

  return (
    <CinevoraContext.Provider
      value={{
        route,
        navigate,
        loading,
        error,
        cities,
        selectedCity,
        setSelectedCity,
        today,
        advanceDates,
        movies,
        theatres,
        foodProducts,
        coupons,
        reviews,
        rotationConfig,
        settings,
        adminSetupRequired,
        user,
        authToken,
        wishlist,
        comingSoonAlerts,
        notifications,
        lastConfirmedBooking,
        setLastConfirmedBooking,
        draft,
        setDraft,
        clearDraftAndReleaseLock,
        trailerMovie,
        setTrailerMovie,
        searchOpen,
        setSearchOpen,
        toast,
        showToast,
        refreshBootstrap,
        loginWithToken,
        logout,
        toggleWishlist,
        toggleComingSoonNotify,
        markAllNotificationsRead,
      }}
    >
      {children}
    </CinevoraContext.Provider>
  );
};

export function useCinevora(): CinevoraContextValue {
  const ctx = useContext(CinevoraContext);
  if (!ctx) throw new Error('useCinevora must be used inside CinevoraProvider');
  return ctx;
}
