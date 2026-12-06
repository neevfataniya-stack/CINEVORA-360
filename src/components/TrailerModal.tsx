import React, { useEffect, useState } from 'react';
import { Play, Pause, Volume2, VolumeX, X, Ticket } from 'lucide-react';
import { useCinevora } from '../context/CinevoraContext';
import { PosterArt } from './PosterArt';
import { formatDuration } from '../lib/api';

export const TrailerModal: React.FC = () => {
  const { trailerMovie, setTrailerMovie, navigate } = useCinevora();
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(14);

  useEffect(() => {
    if (!trailerMovie) return;
    setPlaying(true);
    setProgress(8);
  }, [trailerMovie]);

  useEffect(() => {
    if (!trailerMovie || !playing) return;
    const id = window.setInterval(() => {
      setProgress((p) => (p >= 100 ? 0 : p + 1.5));
    }, 350);
    return () => window.clearInterval(id);
  }, [trailerMovie, playing]);

  if (!trailerMovie) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Trailer preview for ${trailerMovie.title}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-4xl overflow-hidden rounded-2xl border border-white/15 bg-[#14141A] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div>
            <h2 className="font-display text-lg font-bold text-white">{trailerMovie.title}</h2>
            <p className="text-xs text-white/60">
              {trailerMovie.trailerTagline} · {trailerMovie.category} · {formatDuration(trailerMovie.durationMins)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setTrailerMovie(null)}
            aria-label="Close trailer player"
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Simulated Theatrical Widescreen Preview Stage */}
        <div className="relative aspect-video w-full overflow-hidden bg-black">
          <PosterArt
            movie={trailerMovie}
            variant="banner"
            className={`h-full w-full transition-transform duration-700 ${playing ? 'scale-105' : 'scale-100'}`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/25" />

          <div className="absolute inset-x-6 bottom-16 space-y-2">
            <p className="font-mono text-xs tracking-[0.2em] text-[#F5C518]">
              {playing ? 'NOW PREVIEWING · DEMO THEATRICAL CUT' : 'PAUSED · DEMO TRAILER'}
            </p>
            <h3 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
              {trailerMovie.title}
            </h3>
            <p className="max-w-2xl text-sm text-white/80">{trailerMovie.description}</p>
          </div>

          {/* Player Controls */}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black to-transparent px-6 pb-4 pt-6">
            <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full bg-[#E50914] transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  aria-label={playing ? 'Pause trailer' : 'Play trailer'}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E50914] text-white hover:bg-[#C80812] cursor-pointer"
                >
                  {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  aria-label={muted ? 'Unmute trailer' : 'Mute trailer'}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
                >
                  {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
                <span className="font-mono text-xs text-white/70 tabular-nums">
                  0:{String(Math.floor((progress / 100) * 58)).padStart(2, '0')} / 0:58
                </span>
              </div>

              {trailerMovie.status === 'now_showing' && (
                <button
                  type="button"
                  onClick={() => {
                    const slug = trailerMovie.slug;
                    setTrailerMovie(null);
                    navigate(`/book/${slug}`);
                  }}
                  className="flex items-center gap-2 rounded-lg bg-[#E50914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C80812] cursor-pointer"
                >
                  <Ticket className="h-3.5 w-3.5" />
                  <span>Book Tickets</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
