import React from 'react';
import { Bell, Heart, Play, Star } from 'lucide-react';
import type { Movie } from '../core/types';
import { useCinevora } from '../context/CinevoraContext';
import { PosterArt } from './PosterArt';
import { formatDuration } from '../lib/api';

interface MovieCardProps {
  movie: Movie;
  today?: string;
}

function getDaysUntil(releaseDate: string, todayIso: string): number {
  const [y1, m1, d1] = todayIso.split('-').map(Number);
  const [y2, m2, d2] = releaseDate.split('-').map(Number);
  const diff = Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1);
  return Math.max(1, Math.ceil(diff / 86400000));
}

export const MovieCard: React.FC<MovieCardProps> = ({ movie, today = '2026-12-06' }) => {
  const {
    navigate,
    wishlist,
    toggleWishlist,
    comingSoonAlerts,
    toggleComingSoonNotify,
    setTrailerMovie,
  } = useCinevora();

  const isWishlisted = wishlist.includes(movie.id);
  const isNotified = comingSoonAlerts.includes(movie.id);
  const isComingSoon = movie.status === 'coming_soon';
  const daysLeft = isComingSoon ? getDaysUntil(movie.releaseDate, today) : 0;

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-white/8 bg-[#18181F] transition-transform duration-200 hover:-translate-y-1 hover:border-white/20">
      {/* Poster Clickable Area */}
      <div className="relative aspect-[3/4] w-full overflow-hidden">
        <button
          type="button"
          onClick={() => navigate(`/movie/${movie.slug}`)}
          aria-label={`View details for ${movie.title}`}
          className="block h-full w-full text-left cursor-pointer"
        >
          <PosterArt
            movie={movie}
            variant="poster"
            className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </button>

        {/* Top-Right Quick Actions */}
        <div className="absolute right-2.5 top-2.5 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleWishlist(movie.id);
            }}
            aria-label={isWishlisted ? `Remove ${movie.title} from wishlist` : `Add ${movie.title} to wishlist`}
            className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
              isWishlisted
                ? 'border-[#E50914] bg-[#E50914] text-white'
                : 'border-white/15 bg-[#101014]/80 text-white/80 hover:text-white'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${isWishlisted ? 'fill-white' : ''}`} />
          </button>
          {movie.hasTrailer && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setTrailerMovie(movie);
              }}
              aria-label={`Watch trailer for ${movie.title}`}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-[#101014]/80 text-white/80 hover:border-white/35 hover:text-white transition-colors cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-white" />
            </button>
          )}
        </div>
      </div>

      {/* Metadata & Primary Action */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <button
            type="button"
            onClick={() => navigate(`/movie/${movie.slug}`)}
            className="block w-full text-left font-display text-base font-bold text-white hover:text-[#E50914] transition-colors truncate cursor-pointer"
          >
            {movie.title}
          </button>

          {/* Clean unboxed metadata with typographic separators */}
          <p className="mt-1 flex items-center gap-1.5 text-xs text-white/60 truncate">
            <span>{movie.category}</span>
            <span aria-hidden="true">·</span>
            <span>{movie.language}</span>
            <span aria-hidden="true">·</span>
            <span>{formatDuration(movie.durationMins)}</span>
          </p>

          <div className="mt-2 flex items-center justify-between text-xs">
            {isComingSoon ? (
              <span className="font-mono text-[#F5C518] tabular-nums">
                Releases in {daysLeft}d · {movie.releaseDate}
              </span>
            ) : (
              <span className="flex items-center gap-1 font-mono font-semibold text-[#F5C518] tabular-nums">
                <Star className="h-3.5 w-3.5 fill-[#F5C518]" />
                <span>{movie.rating.toFixed(1)}/10</span>
              </span>
            )}
            <span className="text-[11px] text-white/50">{movie.formats.slice(0, 2).join(' / ')}</span>
          </div>
        </div>

        <div className="mt-3.5 pt-3 border-t border-white/8">
          {isComingSoon ? (
            <button
              type="button"
              onClick={() => toggleComingSoonNotify(movie.id)}
              className={`flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
                isNotified
                  ? 'bg-[#22C55E]/15 text-[#22C55E] border border-[#22C55E]/40'
                  : 'bg-[#24242C] text-white hover:bg-[#2E2E3A]'
              }`}
            >
              <Bell className="h-3.5 w-3.5" />
              <span>{isNotified ? 'Reminder Active' : 'Notify Me'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate(`/book/${movie.slug}`)}
              className="w-full rounded-lg bg-[#E50914] py-2 text-xs font-semibold text-white hover:bg-[#C80812] transition-colors cursor-pointer"
            >
              Book Tickets
            </button>
          )}
        </div>
      </div>
    </article>
  );
};
