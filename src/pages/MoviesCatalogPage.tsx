import React, { useMemo, useState } from 'react';
import { Filter, RotateCcw, Search } from 'lucide-react';
import { useCinevora } from '../context/CinevoraContext';
import { CINEMA_FORMATS, MOVIE_CATEGORIES, SUPPORTED_LANGUAGES } from '../core/catalog';
import type { CinemaFormat, MovieCategory, MovieLanguage } from '../core/types';
import { MovieCard } from '../components/MovieCard';

interface MoviesCatalogPageProps {
  mode: 'all' | 'now_showing' | 'coming_soon';
}

export const MoviesCatalogPage: React.FC<MoviesCatalogPageProps> = ({ mode }) => {
  const { movies, theatres, cities, selectedCity, setSelectedCity, today } = useCinevora();

  const urlParams = new URLSearchParams(window.location.search);
  const initialCategory = (urlParams.get('category') as MovieCategory | null) || 'All';
  const initialFormat = (urlParams.get('format') as CinemaFormat | null) || 'All';

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'now_showing' | 'coming_soon'>(mode);
  const [category, setCategory] = useState<string>(initialCategory);
  const [language, setLanguage] = useState<string>('All');
  const [format, setFormat] = useState<string>(initialFormat);
  const [minRating, setMinRating] = useState<number>(0);
  const [maxPrice, setMaxPrice] = useState<number>(500);
  const [theatreId, setTheatreId] = useState<string>('All');
  const [showTimeFilter, setShowTimeFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'popularity' | 'rating' | 'release' | 'price'>('popularity');
  const [page, setPage] = useState(1);
  const perPage = 20;

  React.useEffect(() => {
    setStatusFilter(mode);
    setPage(1);
  }, [mode]);

  const cityTheatres = useMemo(
    () => theatres.filter((t) => t.city === selectedCity),
    [theatres, selectedCity],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = movies.filter((m) => {
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (q && !m.title.toLowerCase().includes(q) && !m.director.toLowerCase().includes(q) && !m.category.toLowerCase().includes(q)) {
        return false;
      }
      if (category !== 'All' && m.category !== category) return false;
      if (language !== 'All' && !m.languages.includes(language as MovieLanguage)) return false;
      if (format !== 'All' && !m.formats.includes(format as CinemaFormat)) return false;
      if (minRating > 0 && m.status === 'now_showing' && m.rating < minRating) return false;
      if (m.basePriceInr > maxPrice) return false;
      if (theatreId !== 'All') {
        const th = theatres.find((t) => t.id === theatreId);
        if (th && !m.formats.some((f) => th.formats.includes(f))) return false;
      }
      if (showTimeFilter !== 'All' && m.status === 'coming_soon') return false;
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'rating') sorted.sort((a, b) => b.rating - a.rating);
    else if (sortBy === 'release') sorted.sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));
    else if (sortBy === 'price') sorted.sort((a, b) => a.basePriceInr - b.basePriceInr);
    else sorted.sort((a, b) => b.votes - a.votes);
    return sorted;
  }, [movies, statusFilter, search, category, language, format, minRating, maxPrice, theatreId, theatres, showTimeFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const paginated = filtered.slice((page - 1) * perPage, page * perPage);

  const resetFilters = () => {
    setSearch('');
    setCategory('All');
    setLanguage('All');
    setFormat('All');
    setMinRating(0);
    setMaxPrice(500);
    setTheatreId('All');
    setShowTimeFilter('All');
    setSortBy('popularity');
    setPage(1);
  };

  const heading =
    statusFilter === 'now_showing'
      ? 'Now Showing Movies'
      : statusFilter === 'coming_soon'
        ? 'Coming Soon Movies'
        : 'All Movies Catalogue';

  return (
    <div className="mx-auto max-w-[1380px] px-4 py-8 sm:px-6 lg:px-8">
      {/* Header & Mode Switch */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/8 pb-6">
        <div>
          <p className="text-xs font-medium text-[#F5C518]">
            Demo Catalogue · {filtered.length} Movies Matched in {selectedCity}
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-white sm:text-4xl">
            {heading}
          </h1>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#18181F] p-1">
          {([
            ['all', 'All (110)'],
            ['now_showing', 'Now Showing (100)'],
            ['coming_soon', 'Coming Soon (10)'],
          ] as const).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => {
                setStatusFilter(val);
                setPage(1);
              }}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === val ? 'bg-[#E50914] text-white' : 'text-white/65 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Advanced Search & Filters Bar */}
      <div className="mt-6 rounded-2xl border border-white/10 bg-[#18181F] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45" />
            <label htmlFor="catalog-search-input" className="sr-only">
              Search movies by name or director
            </label>
            <input
              id="catalog-search-input"
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search movie title, director, or genre..."
              className="h-10 w-full rounded-lg border border-white/12 bg-[#101014] pl-9 pr-3 text-sm text-white placeholder-white/40"
            />
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="catalog-sort" className="text-xs text-white/55">
              Sort by
            </label>
            <select
              id="catalog-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="h-10 rounded-lg border border-white/12 bg-[#101014] px-3 text-xs font-medium text-white"
            >
              <option value="popularity">Popularity</option>
              <option value="rating">Highest Rating</option>
              <option value="release">Release Date</option>
              <option value="price">Ticket Price</option>
            </select>

            <button
              type="button"
              onClick={resetFilters}
              className="flex h-10 items-center gap-1.5 rounded-lg border border-white/12 bg-[#101014] px-3 text-xs font-medium text-white/75 hover:text-white cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
          {/* City */}
          <div>
            <label htmlFor="filter-city" className="mb-1 block text-[11px] text-white/55">
              City
            </label>
            <select
              id="filter-city"
              value={selectedCity}
              onChange={(e) => {
                setSelectedCity(e.target.value as typeof selectedCity);
                setTheatreId('All');
              }}
              className="h-9 w-full rounded-lg border border-white/12 bg-[#101014] px-2.5 text-xs text-white"
            >
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Genre */}
          <div>
            <label htmlFor="filter-genre" className="mb-1 block text-[11px] text-white/55">
              Genre
            </label>
            <select
              id="filter-genre"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="h-9 w-full rounded-lg border border-white/12 bg-[#101014] px-2.5 text-xs text-white"
            >
              <option value="All">All Genres</option>
              {MOVIE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Language */}
          <div>
            <label htmlFor="filter-language" className="mb-1 block text-[11px] text-white/55">
              Language
            </label>
            <select
              id="filter-language"
              value={language}
              onChange={(e) => {
                setLanguage(e.target.value);
                setPage(1);
              }}
              className="h-9 w-full rounded-lg border border-white/12 bg-[#101014] px-2.5 text-xs text-white"
            >
              <option value="All">All Languages</option>
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          {/* Format */}
          <div>
            <label htmlFor="filter-format" className="mb-1 block text-[11px] text-white/55">
              Format
            </label>
            <select
              id="filter-format"
              value={format}
              onChange={(e) => {
                setFormat(e.target.value);
                setPage(1);
              }}
              className="h-9 w-full rounded-lg border border-white/12 bg-[#101014] px-2.5 text-xs text-white"
            >
              <option value="All">All Formats</option>
              {CINEMA_FORMATS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          {/* Rating */}
          <div>
            <label htmlFor="filter-rating" className="mb-1 block text-[11px] text-white/55">
              Min Rating
            </label>
            <select
              id="filter-rating"
              value={minRating}
              onChange={(e) => {
                setMinRating(Number(e.target.value));
                setPage(1);
              }}
              className="h-9 w-full rounded-lg border border-white/12 bg-[#101014] px-2.5 text-xs text-white"
            >
              <option value={0}>Any Rating</option>
              <option value={7.5}>7.5+ / 10</option>
              <option value={8.0}>8.0+ / 10</option>
              <option value={8.5}>8.5+ / 10</option>
              <option value={9.0}>9.0+ / 10</option>
            </select>
          </div>

          {/* Theatre */}
          <div>
            <label htmlFor="filter-theatre" className="mb-1 block text-[11px] text-white/55">
              Theatre ({selectedCity})
            </label>
            <select
              id="filter-theatre"
              value={theatreId}
              onChange={(e) => {
                setTheatreId(e.target.value);
                setPage(1);
              }}
              className="h-9 w-full rounded-lg border border-white/12 bg-[#101014] px-2.5 text-xs text-white"
            >
              <option value="All">All Theatres</option>
              {cityTheatres.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name.replace('CINEVORA ', '')}
                </option>
              ))}
            </select>
          </div>

          {/* Show Timing */}
          <div>
            <label htmlFor="filter-showtime" className="mb-1 block text-[11px] text-white/55">
              Show Timing
            </label>
            <select
              id="filter-showtime"
              value={showTimeFilter}
              onChange={(e) => {
                setShowTimeFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 w-full rounded-lg border border-white/12 bg-[#101014] px-2.5 text-xs text-white"
            >
              <option value="All">Any Show Time</option>
              <option value="10:00 AM">10:00 AM Morning</option>
              <option value="02:00 PM">02:00 PM Matinee</option>
              <option value="06:00 PM">06:00 PM Evening</option>
              <option value="10:00 PM">10:00 PM Night</option>
            </select>
          </div>
        </div>
      </div>

      {/* Movie Grid */}
      {paginated.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-white/10 bg-[#18181F] p-12 text-center">
          <Filter className="mx-auto h-8 w-8 text-white/35" />
          <h2 className="mt-3 font-display text-lg font-bold text-white">No Movies Match These Filters</h2>
          <p className="mt-1 text-sm text-white/60">
            Try clearing a genre, language, or minimum rating filter to view more titles.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-lg bg-[#E50914] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#C80812] cursor-pointer"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {paginated.map((m) => (
              <MovieCard key={m.id} movie={m} today={today} />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => {
                  setPage((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="rounded-lg border border-white/12 bg-[#18181F] px-3.5 py-2 text-xs font-medium text-white disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              <span className="px-3 font-mono text-xs text-white/70 tabular-nums">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => {
                  setPage((p) => Math.min(totalPages, p + 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="rounded-lg border border-white/12 bg-[#18181F] px-3.5 py-2 text-xs font-medium text-white disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
