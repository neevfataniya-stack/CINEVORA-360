import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  MapPin,
  Play,
  Sparkles,
  Star,
  Ticket,
  UtensilsCrossed,
} from 'lucide-react';
import { useCinevora } from '../context/CinevoraContext';
import { GENERATED_ASSETS, HOME_FAQS, MOVIE_CATEGORIES } from '../core/catalog';
import { MovieCard } from '../components/MovieCard';
import { PosterArt } from '../components/PosterArt';
import { formatDuration, formatInr } from '../lib/api';

export const HomePage: React.FC = () => {
  const {
    movies,
    theatres,
    foodProducts,
    coupons,
    reviews,
    selectedCity,
    today,
    navigate,
    setTrailerMovie,
    showToast,
  } = useCinevora();

  const heroMovies = useMemo(
    () => movies.filter((m) => m.featuredHero && m.status === 'now_showing'),
    [movies],
  );
  const [heroIdx, setHeroIdx] = useState(0);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  // Automatic Hero Banner Slider (every 6s)
  useEffect(() => {
    if (heroMovies.length <= 1) return;
    const timer = window.setInterval(() => {
      setHeroIdx((prev) => (prev + 1) % heroMovies.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [heroMovies.length]);

  const activeHero = heroMovies[heroIdx] ?? movies[0];
  const nowShowing = useMemo(() => movies.filter((m) => m.status === 'now_showing'), [movies]);
  const trending = useMemo(() => nowShowing.filter((m) => m.trending).slice(0, 5), [nowShowing]);
  const recommended = useMemo(() => nowShowing.filter((m) => m.recommended).slice(0, 5), [nowShowing]);
  const comingSoon = useMemo(() => movies.filter((m) => m.status === 'coming_soon'), [movies]);
  const cityTheatres = useMemo(
    () => theatres.filter((t) => t.city === selectedCity),
    [theatres, selectedCity],
  );

  const experiences = [
    {
      format: 'IMAX',
      title: 'IMAX with Laser',
      detail: 'Floor-to-ceiling curved projection with 12-channel precision audio.',
      price: 'From ₹210',
    },
    {
      format: '4DX',
      title: '4DX Motion Auditorium',
      detail: 'Synchronised motion seats, wind, mist, and tactile ambient cinema.',
      price: 'From ₹230',
    },
    {
      format: '3D',
      title: 'RealD 3D Crystal',
      detail: 'High-luminance stereoscopic depth calibrated for action and sci-fi.',
      price: 'From ₹180',
    },
    {
      format: '2D',
      title: 'Dolby Atmos 2D',
      detail: 'Razor-sharp 4K RGB laser visuals with 64-channel object-based sound.',
      price: 'From ₹150',
    },
  ];

  const copyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    showToast(`Coupon code ${code} copied! Apply at checkout.`, 'success');
  };

  return (
    <div className="space-y-16 pb-8">
      {/* SECTION 1: Cinematic Hero Banner Slider */}
      {activeHero && (
        <section aria-label="Featured movies" className="relative overflow-hidden border-b border-white/8 bg-[#101014]">
          <div className="relative mx-auto max-w-[1380px] min-h-[500px] lg:min-h-[560px]">
            <div className="absolute inset-0">
              <PosterArt movie={activeHero} variant="banner" className="h-full w-full" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#101014] via-[#101014]/75 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#101014] via-transparent to-[#101014]/35" />
            </div>

            <div className="relative z-10 flex min-h-[500px] lg:min-h-[560px] flex-col justify-end px-4 pb-12 pt-16 sm:px-6 lg:px-8">
              <div className="max-w-2xl space-y-4">
                <p className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#F5C518]">
                  <span>Now Showing in {selectedCity}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeHero.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{activeHero.rating.toFixed(1)}/10</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatDuration(activeHero.durationMins)}</span>
                  <span aria-hidden="true">·</span>
                  <span>Demo Feature</span>
                </p>

                <h1 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
                  {activeHero.title}
                </h1>

                <p className="text-sm leading-relaxed text-white/80 sm:text-base max-w-xl">
                  {activeHero.description}
                </p>

                <p className="text-xs text-white/60">
                  Formats: {activeHero.formats.join(' / ')} · Languages: {activeHero.languages.join(', ')}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => navigate(`/book/${activeHero.slug}`)}
                    className="flex items-center gap-2 rounded-lg bg-[#E50914] px-6 py-3 text-sm font-semibold text-white hover:bg-[#C80812] transition-colors cursor-pointer"
                  >
                    <Ticket className="h-4 w-4" />
                    <span>Book Tickets</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTrailerMovie(activeHero)}
                    className="flex items-center gap-2 rounded-lg border border-white/20 bg-[#18181F]/85 px-5 py-3 text-sm font-semibold text-white hover:bg-[#24242C] transition-colors cursor-pointer"
                  >
                    <Play className="h-4 w-4 fill-white" />
                    <span>Watch Trailer</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/movie/${activeHero.slug}`)}
                    className="rounded-lg px-4 py-3 text-sm font-medium text-white/80 hover:text-white transition-colors cursor-pointer"
                  >
                    Movie Details
                  </button>
                </div>
              </div>

              {/* Slider Controls */}
              <div className="mt-8 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {heroMovies.map((hm, idx) => (
                    <button
                      key={hm.id}
                      type="button"
                      onClick={() => setHeroIdx(idx)}
                      aria-label={`Show featured movie ${hm.title}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === heroIdx ? 'w-10 bg-[#E50914]' : 'w-4 bg-white/30 hover:bg-white/55'
                      }`}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setHeroIdx((heroIdx - 1 + heroMovies.length) % heroMovies.length)}
                    aria-label="Previous featured movie"
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#101014]/75 text-white hover:border-white/35 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroIdx((heroIdx + 1) % heroMovies.length)}
                    aria-label="Next featured movie"
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#101014]/75 text-white hover:border-white/35 cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="mx-auto max-w-[1380px] space-y-16 px-4 sm:px-6 lg:px-8">
        {/* SECTION 2: Now Showing Movies */}
        <section>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#F5C518]">100 Demo Movies Playing Across Gujarat</p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
                Now Showing in {selectedCity}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/now-showing')}
              className="flex items-center gap-1.5 text-sm font-semibold text-[#E50914] hover:text-white transition-colors cursor-pointer"
            >
              <span>Browse All 100 Movies</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {nowShowing.slice(0, 10).map((m) => (
              <MovieCard key={m.id} movie={m} today={today} />
            ))}
          </div>
        </section>

        {/* SECTION 3: Trending Movies */}
        <section>
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-white/55">Highest Ticket Velocity This Week</p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
                Trending Movies
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/movies')}
              className="flex items-center gap-1.5 text-sm font-semibold text-white/75 hover:text-white transition-colors cursor-pointer"
            >
              <span>Explore All</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {trending.map((m) => (
              <MovieCard key={m.id} movie={m} today={today} />
            ))}
          </div>
        </section>

        {/* SECTION 4: Recommended Movies */}
        <section>
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-white/55">Curated for {selectedCity} Audiences</p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
                Recommended For You
              </h2>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {recommended.map((m) => (
              <MovieCard key={m.id} movie={m} today={today} />
            ))}
          </div>
        </section>

        {/* SECTION 5: Movie Categories */}
        <section>
          <div className="mb-6">
            <p className="text-xs font-medium text-white/55">10 Curated Genres · 10 Movies Each</p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
              Browse by Movie Category
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {MOVIE_CATEGORIES.map((cat) => {
              const count = nowShowing.filter((m) => m.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => navigate(`/movies?category=${encodeURIComponent(cat)}`)}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-[#18181F] px-4 py-4 text-left hover:border-[#E50914] hover:bg-[#20202A] transition-colors cursor-pointer"
                >
                  <div>
                    <p className="font-display text-sm font-bold text-white">{cat}</p>
                    <p className="mt-0.5 text-xs text-white/55 tabular-nums">{count} Now Showing</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-white/40" />
                </button>
              );
            })}
          </div>
        </section>

        {/* SECTION 6: Coming Soon Movies */}
        <section>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#F5C518]">10 Upcoming Releases · Preview & Notify Only</p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
                Coming Soon to CINEVORA
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/coming-soon')}
              className="flex items-center gap-1.5 text-sm font-semibold text-[#E50914] hover:text-white transition-colors cursor-pointer"
            >
              <span>View All 10 Upcoming</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {comingSoon.slice(0, 5).map((m) => (
              <MovieCard key={m.id} movie={m} today={today} />
            ))}
          </div>
        </section>

        {/* SECTION 7: Premium Cinema Experiences — 2D, 3D, IMAX, 4DX */}
        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#18181F]">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="relative min-h-[260px] lg:col-span-5">
              <img
                src={GENERATED_ASSETS.cinemaImaxHall}
                alt="CINEVORA IMAX Laser curved cinema auditorium"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#18181F] via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-[#18181F]" />
            </div>
            <div className="p-6 sm:p-8 lg:col-span-7 flex flex-col justify-center">
              <p className="text-xs font-medium text-[#F5C518]">Signature Auditorium Formats</p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
                Premium Cinema Experiences
              </h2>
              <p className="mt-2 text-sm text-white/65 max-w-xl">
                Every CINEVORA screen is calibrated for architectural sightlines, tiered velvet
                recliners, and studio-grade spatial audio.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {experiences.map((exp) => (
                  <button
                    key={exp.format}
                    type="button"
                    onClick={() => navigate(`/movies?format=${exp.format}`)}
                    className="rounded-xl border border-white/10 bg-[#101014] p-4 text-left hover:border-[#E50914] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-base font-bold text-white">{exp.title}</span>
                      <span className="font-mono text-xs text-[#F5C518] tabular-nums">{exp.price}</span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-white/60">{exp.detail}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 8: Popular Theatres in Selected City */}
        <section>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-white/55">
                Daily 3-Movie Automatic Rotation · 4 Shows Daily (10 AM, 2 PM, 6 PM, 10 PM)
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
                Popular Theatres in {selectedCity}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/theatres')}
              className="flex items-center gap-1.5 text-sm font-semibold text-[#E50914] hover:text-white transition-colors cursor-pointer"
            >
              <span>All 20 Theatres</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {cityTheatres.slice(0, 3).map((th) => (
              <div
                key={th.id}
                className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#18181F] p-5 hover:border-white/25 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-white">{th.name}</h3>
                    <span className="flex items-center gap-1 font-mono text-xs font-semibold text-[#F5C518] tabular-nums shrink-0">
                      <Star className="h-3.5 w-3.5 fill-[#F5C518]" />
                      {th.rating.toFixed(1)}
                    </span>
                  </div>
                  <p className="mt-1.5 flex items-start gap-1.5 text-xs text-white/60">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E50914]" />
                    <span>{th.address}</span>
                  </p>
                  <p className="mt-3 text-xs text-white/70">
                    {th.screens.length} Screens · {th.soundSystem}
                  </p>
                  <p className="mt-1 text-xs text-white/50">{th.formats.join(' / ')}</p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-white/8 pt-4">
                  <span className="text-xs text-[#22C55E]">3 Movies Playing Today</span>
                  <button
                    type="button"
                    onClick={() => navigate(`/theatre/${th.slug}`)}
                    className="flex items-center gap-1.5 rounded-lg bg-[#24242C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#E50914] transition-colors cursor-pointer"
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    <span>View Schedule</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 9: Food & Drinks */}
        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#18181F]">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="p-6 sm:p-8 lg:col-span-7 flex flex-col justify-center">
              <p className="flex items-center gap-1.5 text-xs font-medium text-[#F5C518]">
                <UtensilsCrossed className="h-3.5 w-3.5" />
                <span>20 Gourmet Cinema Snacks & Combos</span>
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
                Pre-Order Food & Drinks
              </h2>
              <p className="mt-2 text-sm text-white/65">
                Skip the interval counter queue. Add butter popcorn, loaded nachos, burgers, and
                chilled drinks directly to your seat reservation.
              </p>
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {foodProducts.slice(0, 4).map((item) => (
                  <div key={item.id} className="rounded-xl border border-white/8 bg-[#101014] p-3">
                    <p className="text-xs text-white/50">{item.category}</p>
                    <p className="mt-0.5 text-sm font-semibold text-white truncate">{item.name}</p>
                    <p className="mt-1 font-mono text-sm font-semibold text-[#F5C518] tabular-nums">
                      {formatInr(item.priceInr)}
                    </p>
                  </div>
                ))}
              </div>
              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => navigate('/food')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#E50914] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#C80812] transition-colors cursor-pointer"
                >
                  <span>Explore Full 20-Item Menu</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="relative min-h-[260px] lg:col-span-5">
              <img
                src={GENERATED_ASSETS.foodCinemaCombo}
                alt="CINEVORA gourmet popcorn, loaded cheese nachos, burger, and iced cola combo"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </section>

        {/* SECTION 10: Exclusive Offers */}
        <section>
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#F5C518]">Server-Validated Discount Codes</p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
                Exclusive Offers & Coupons
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/offers')}
              className="flex items-center gap-1.5 text-sm font-semibold text-[#E50914] hover:text-white transition-colors cursor-pointer"
            >
              <span>All Offers</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {coupons.slice(0, 3).map((cp) => (
              <div
                key={cp.id}
                className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#18181F] p-5"
              >
                <div>
                  <p className="text-xs font-medium text-[#F5C518]">{cp.category}</p>
                  <h3 className="mt-1 font-display text-lg font-bold text-white">{cp.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-white/65">{cp.description}</p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-white/8 pt-3.5">
                  <span className="font-mono text-sm font-bold tracking-wider text-white">
                    {cp.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyCode(cp.code)}
                    className="flex items-center gap-1.5 rounded-lg bg-[#24242C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#E50914] transition-colors cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Code</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 11: Customer Reviews */}
        <section>
          <div className="mb-6">
            <p className="text-xs font-medium text-white/55">Verified Movie-Goer Impressions (Demo Data)</p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
              Customer Reviews
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {reviews.slice(0, 4).map((rev) => (
              <div
                key={rev.id}
                className="flex flex-col justify-between rounded-xl border border-white/8 bg-[#18181F] p-5"
              >
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">{rev.movieTitle}</span>
                    <span className="flex items-center gap-1 font-mono text-[#F5C518] tabular-nums">
                      <Star className="h-3 w-3 fill-[#F5C518]" />
                      {rev.rating}/10
                    </span>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-white/75">"{rev.comment}"</p>
                </div>
                <p className="mt-4 border-t border-white/8 pt-3 text-xs text-white/50">
                  {rev.authorName} · {rev.authorCity}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 12: Frequently Asked Questions */}
        <section>
          <div className="mb-6">
            <p className="text-xs font-medium text-white/55">Booking, Seat Locking & QR Entry</p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
              Frequently Asked Questions
            </h2>
          </div>
          <div className="divide-y divide-white/8 rounded-2xl border border-white/10 bg-[#18181F]">
            {HOME_FAQS.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={faq.question}>
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left hover:bg-white/[0.02] cursor-pointer"
                  >
                    <span className="font-display text-sm font-semibold text-white sm:text-base">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-white/60 transition-transform ${
                        isOpen ? 'rotate-180 text-[#E50914]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm leading-relaxed text-white/65">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
