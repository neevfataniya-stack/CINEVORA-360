import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Building2, Film, Search, Star, X } from 'lucide-react';
import { useCinevora } from '../context/CinevoraContext';
import { PosterArt } from './PosterArt';

export const SearchModal: React.FC = () => {
  const { searchOpen, setSearchOpen, movies, theatres, navigate } = useCinevora();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery('');
    }
  }, [searchOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && searchOpen) setSearchOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searchOpen, setSearchOpen]);

  const { matchedMovies, matchedTheatres } = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return {
        matchedMovies: movies.filter((m) => m.trending || m.featuredHero).slice(0, 6),
        matchedTheatres: theatres.slice(0, 4),
      };
    }
    return {
      matchedMovies: movies
        .filter(
          (m) =>
            m.title.toLowerCase().includes(q) ||
            m.category.toLowerCase().includes(q) ||
            m.language.toLowerCase().includes(q) ||
            m.director.toLowerCase().includes(q),
        )
        .slice(0, 8),
      matchedTheatres: theatres
        .filter(
          (t) =>
            t.name.toLowerCase().includes(q) ||
            t.city.toLowerCase().includes(q) ||
            t.area.toLowerCase().includes(q),
        )
        .slice(0, 4),
    };
  }, [movies, theatres, query]);

  if (!searchOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search movies and theatres"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/80 px-4 pt-16 backdrop-blur-sm"
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-white/15 bg-[#16161D] shadow-2xl">
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3.5">
          <Search className="h-5 w-5 text-[#E50914] shrink-0" />
          <label htmlFor="global-movie-search" className="sr-only">
            Search movies, genres, languages, or theatres
          </label>
          <input
            ref={inputRef}
            id="global-movie-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search 110 movies, Gujarati cinema, IMAX, Surat theatres..."
            className="w-full bg-transparent text-sm text-white placeholder-white/45 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[70vh] overflow-y-auto p-4 space-y-5">
          <div>
            <p className="mb-2.5 flex items-center gap-2 text-xs font-semibold text-white/55">
              <Film className="h-3.5 w-3.5 text-[#E50914]" />
              <span>{query ? `Movies (${matchedMovies.length})` : 'Trending Movies'}</span>
            </p>
            {matchedMovies.length === 0 ? (
              <p className="py-4 text-center text-xs text-white/50">No movies matched "{query}".</p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {matchedMovies.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      navigate(`/movie/${m.slug}`);
                    }}
                    className="flex items-center gap-3 rounded-xl border border-white/8 bg-[#101014] p-2.5 text-left hover:border-white/25 transition-colors cursor-pointer"
                  >
                    <PosterArt movie={m} className="h-14 w-10 shrink-0 rounded-md" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-sm font-semibold text-white">{m.title}</p>
                      <p className="mt-0.5 truncate text-xs text-white/55">
                        {m.category} · {m.language}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#F5C518] tabular-nums">
                        {m.status === 'now_showing' ? (
                          <>
                            <Star className="h-3 w-3 fill-[#F5C518]" />
                            <span>{m.rating.toFixed(1)}/10</span>
                          </>
                        ) : (
                          <span className="text-white/60">Coming {m.releaseDate}</span>
                        )}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {matchedTheatres.length > 0 && (
            <div>
              <p className="mb-2.5 flex items-center gap-2 text-xs font-semibold text-white/55">
                <Building2 className="h-3.5 w-3.5 text-[#F5C518]" />
                <span>Theatres</span>
              </p>
              <div className="space-y-1.5">
                {matchedTheatres.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      navigate(`/theatre/${t.slug}`);
                    }}
                    className="flex w-full items-center justify-between rounded-lg border border-white/8 bg-[#101014] px-3 py-2.5 text-left hover:border-white/25 transition-colors cursor-pointer"
                  >
                    <div>
                      <p className="text-sm font-medium text-white">{t.name}</p>
                      <p className="text-xs text-white/55">
                        {t.city} · {t.screens.length} Screens · {t.formats.join(' / ')}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-[#E50914]">View Shows</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
