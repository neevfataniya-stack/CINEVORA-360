import React from 'react';
import { CinevoraProvider, useCinevora } from './context/CinevoraContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { SearchModal } from './components/SearchModal';
import { TrailerModal } from './components/TrailerModal';
import { HomePage } from './pages/HomePage';
import { MoviesCatalogPage } from './pages/MoviesCatalogPage';
import { MovieDetailsPage } from './pages/MovieDetailsPage';
import { TheatresPage } from './pages/TheatresPage';
import { ShowTimingsPage } from './pages/ShowTimingsPage';
import { SeatSelectionPage } from './pages/SeatSelectionPage';
import { FoodDrinksPage } from './pages/FoodDrinksPage';
import { CheckoutFlowPages } from './pages/CheckoutFlowPages';
import { DigitalTicketPage } from './pages/DigitalTicketPage';
import { CustomerDashboardPage } from './pages/CustomerDashboardPage';
import { AuthPages } from './pages/AuthPages';
import { TheatreManagerPage } from './pages/TheatreManagerPage';
import { SuperAdminPage } from './pages/SuperAdminPage';
import { InfoAndPolicyPages } from './pages/InfoAndPolicyPages';

const RouteView: React.FC = () => {
  const { route, loading, error, refreshBootstrap } = useCinevora();
  const cleanPath = route.split('?')[0].replace(/\/+$/, '') || '/';

  if (loading) {
    return (
      <div className="mx-auto max-w-[1380px] px-4 py-10 space-y-6">
        <div className="h-[420px] animate-pulse rounded-2xl bg-[#18181F]" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="aspect-[3/4] animate-pulse rounded-xl bg-[#18181F]" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-white">Connection Error</h1>
        <p className="text-sm text-white/65">{error}</p>
        <button
          type="button"
          onClick={() => refreshBootstrap()}
          className="rounded-lg bg-[#E50914] px-5 py-2.5 text-xs font-semibold text-white cursor-pointer"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  if (cleanPath === '/') return <HomePage />;
  if (cleanPath === '/movies') return <MoviesCatalogPage mode="all" />;
  if (cleanPath === '/now-showing') return <MoviesCatalogPage mode="now_showing" />;
  if (cleanPath === '/coming-soon') return <MoviesCatalogPage mode="coming_soon" />;
  if (cleanPath.startsWith('/movie/')) {
    return <MovieDetailsPage slug={cleanPath.slice('/movie/'.length)} />;
  }
  if (cleanPath === '/theatres') return <TheatresPage />;
  if (cleanPath.startsWith('/theatre/')) {
    return <TheatresPage theatreSlug={cleanPath.slice('/theatre/'.length)} />;
  }
  if (cleanPath.startsWith('/book/')) {
    return <ShowTimingsPage movieSlug={cleanPath.slice('/book/'.length)} />;
  }
  if (cleanPath.startsWith('/seats/')) {
    return <SeatSelectionPage showId={cleanPath.slice('/seats/'.length)} />;
  }
  if (cleanPath === '/food') return <FoodDrinksPage />;
  if (cleanPath === '/summary') return <CheckoutFlowPages step="summary" />;
  if (cleanPath === '/checkout') return <CheckoutFlowPages step="checkout" />;
  if (cleanPath === '/payment') return <CheckoutFlowPages step="payment" />;
  if (cleanPath === '/confirmation') return <CheckoutFlowPages step="confirmation" />;
  if (cleanPath.startsWith('/ticket/')) {
    return <DigitalTicketPage bookingId={cleanPath.slice('/ticket/'.length)} />;
  }
  if (cleanPath === '/my-bookings') return <CustomerDashboardPage initialTab="bookings" />;
  if (cleanPath === '/wishlist') return <CustomerDashboardPage initialTab="wishlist" />;
  if (cleanPath === '/profile') return <CustomerDashboardPage initialTab="profile" />;
  if (cleanPath === '/login') return <AuthPages mode="login" />;
  if (cleanPath === '/register') return <AuthPages mode="register" />;
  if (cleanPath === '/manager') return <TheatreManagerPage />;
  if (cleanPath === '/admin') return <SuperAdminPage />;
  if (cleanPath === '/offers') return <InfoAndPolicyPages page="offers" />;
  if (cleanPath === '/about') return <InfoAndPolicyPages page="about" />;
  if (cleanPath === '/contact') return <InfoAndPolicyPages page="contact" />;
  if (cleanPath === '/help') return <InfoAndPolicyPages page="help" />;
  if (cleanPath === '/privacy') return <InfoAndPolicyPages page="privacy" />;
  if (cleanPath === '/terms') return <InfoAndPolicyPages page="terms" />;
  if (cleanPath === '/refund-policy') return <InfoAndPolicyPages page="refund" />;

  return <InfoAndPolicyPages page="not_found" />;
};

const CinevoraShell: React.FC = () => {
  const { toast } = useCinevora();

  return (
    <div className="flex min-h-screen flex-col bg-[#101014] text-white">
      <Header />
      <main className="flex-1">
        <RouteView />
      </main>
      <Footer />
      <SearchModal />
      <TrailerModal />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 max-w-sm rounded-xl border px-4 py-3 text-xs font-semibold shadow-2xl ${
            toast.tone === 'success'
              ? 'border-[#22C55E]/45 bg-[#122017] text-[#86EFAC]'
              : toast.tone === 'error'
                ? 'border-[#E50914]/45 bg-[#241214] text-[#FCA5A5]'
                : 'border-white/15 bg-[#1C1C24] text-white'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <CinevoraProvider>
      <CinevoraShell />
    </CinevoraProvider>
  );
}
