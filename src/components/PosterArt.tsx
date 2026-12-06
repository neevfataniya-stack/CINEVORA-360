import React, { useState } from 'react';
import type { Movie, MovieCategory } from '../core/types';

interface CategoryVisualTheme {
  bgFrom: string;
  bgVia: string;
  bgTo: string;
  accent: string;
  secondary: string;
  motif: 'crosshair' | 'spotlight' | 'compass' | 'orbit' | 'moon' | 'grid' | 'prism' | 'arch' | 'horizon' | 'toran';
}

const CATEGORY_THEMES: Record<MovieCategory, CategoryVisualTheme> = {
  Action: {
    bgFrom: '#1C0B0E',
    bgVia: '#381016',
    bgTo: '#0E0E13',
    accent: '#E50914',
    secondary: '#F5C518',
    motif: 'crosshair',
  },
  Comedy: {
    bgFrom: '#23170A',
    bgVia: '#42280E',
    bgTo: '#111116',
    accent: '#F5C518',
    secondary: '#FB923C',
    motif: 'spotlight',
  },
  Adventure: {
    bgFrom: '#0C1E1C',
    bgVia: '#153A34',
    bgTo: '#0E1015',
    accent: '#22C55E',
    secondary: '#F5C518',
    motif: 'compass',
  },
  'Science Fiction': {
    bgFrom: '#0A1426',
    bgVia: '#122645',
    bgTo: '#0B0D14',
    accent: '#38BDF8',
    secondary: '#F5C518',
    motif: 'orbit',
  },
  Horror: {
    bgFrom: '#140B11',
    bgVia: '#26101B',
    bgTo: '#09090D',
    accent: '#DC2626',
    secondary: '#A1A1AA',
    motif: 'moon',
  },
  'Thriller & Mystery': {
    bgFrom: '#10141D',
    bgVia: '#1F2636',
    bgTo: '#0B0C10',
    accent: '#E50914',
    secondary: '#94A3B8',
    motif: 'grid',
  },
  Animation: {
    bgFrom: '#1B112B',
    bgVia: '#2E1E4A',
    bgTo: '#111018',
    accent: '#F5C518',
    secondary: '#38BDF8',
    motif: 'prism',
  },
  Romance: {
    bgFrom: '#26101A',
    bgVia: '#471B2E',
    bgTo: '#120E14',
    accent: '#FB7185',
    secondary: '#F5C518',
    motif: 'arch',
  },
  'Family & Drama': {
    bgFrom: '#1D1812',
    bgVia: '#382C1E',
    bgTo: '#111115',
    accent: '#F5C518',
    secondary: '#E2E8F0',
    motif: 'horizon',
  },
  'Gujarati Cinema': {
    bgFrom: '#28130C',
    bgVia: '#4C2111',
    bgTo: '#120E12',
    accent: '#F5C518',
    secondary: '#E50914',
    motif: 'toran',
  },
};

interface PosterArtProps {
  movie: Movie;
  variant?: 'poster' | 'banner';
  className?: string;
}

/**
 * Renders either a generated high-res cinema photograph (with resilient fallback)
 * or bespoke deterministic theatrical SVG/CSS poster artwork tailored to each movie's
 * category, seed, lighting, and typographic billing block. Zero broken images.
 */
export const PosterArt: React.FC<PosterArtProps> = ({ movie, variant = 'poster', className = '' }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const theme = CATEGORY_THEMES[movie.category] ?? CATEGORY_THEMES.Action;
  const imgSrc = variant === 'banner' ? movie.bannerImage : movie.posterImage || movie.bannerImage;

  const angle = 115 + ((movie.posterSeed * 13) % 70);
  const cx = 25 + ((movie.posterSeed * 7) % 50);
  const cy = 22 + ((movie.posterSeed * 11) % 38);

  if (imgSrc && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-[#18181F] ${className}`}>
        <img
          src={imgSrc}
          alt={`${movie.title} — ${movie.category} ${variant}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
        {variant === 'poster' && (
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101014]/90 via-[#101014]/20 to-transparent" />
        )}
      </div>
    );
  }

  const isBanner = variant === 'banner';

  return (
    <div
      className={`relative overflow-hidden select-none ${className}`}
      style={{
        background: `linear-gradient(${angle}deg, ${theme.bgFrom} 0%, ${theme.bgVia} 48%, ${theme.bgTo} 100%)`,
      }}
      aria-label={`${movie.title} theatrical ${variant} artwork`}
    >
      {/* Atmospheric radial cinema projection light */}
      <svg
        viewBox={isBanner ? '0 0 800 450' : '0 0 300 420'}
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`glow-${movie.id}-${variant}`} cx={`${cx}%`} cy={`${cy}%`} r="65%">
            <stop offset="0%" stopColor={theme.accent} stopOpacity="0.34" />
            <stop offset="50%" stopColor={theme.secondary} stopOpacity="0.1" />
            <stop offset="100%" stopColor="#101014" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="100%" height="100%" fill={`url(#glow-${movie.id}-${variant})`} />

        {/* Genre-native geometric cinema motif */}
        {theme.motif === 'orbit' && (
          <g stroke={theme.accent} strokeOpacity="0.28" fill="none">
            <ellipse cx={isBanner ? 580 : 150} cy={isBanner ? 210 : 155} rx={isBanner ? 190 : 98} ry={isBanner ? 62 : 34} transform={`rotate(-18 ${isBanner ? 580 : 150} ${isBanner ? 210 : 155})`} strokeWidth="1.4" />
            <circle cx={isBanner ? 580 : 150} cy={isBanner ? 210 : 155} r={isBanner ? 74 : 44} strokeOpacity="0.35" strokeWidth="1.5" />
            <circle cx={isBanner ? 650 : 210} cy={isBanner ? 160 : 115} r="5" fill={theme.secondary} fillOpacity="0.65" stroke="none" />
          </g>
        )}
        {theme.motif === 'crosshair' && (
          <g stroke={theme.accent} strokeOpacity="0.3" fill="none">
            <line x1="0" y1={isBanner ? 340 : 240} x2={isBanner ? 800 : 300} y2={isBanner ? 110 : 95} strokeWidth="2" />
            <line x1="0" y1={isBanner ? 360 : 260} x2={isBanner ? 800 : 300} y2={isBanner ? 130 : 115} stroke={theme.secondary} strokeOpacity="0.22" strokeWidth="1" />
            <circle cx={isBanner ? 580 : 150} cy={isBanner ? 190 : 165} r={isBanner ? 85 : 54} strokeWidth="1.2" strokeDasharray="6 6" />
          </g>
        )}
        {theme.motif === 'compass' && (
          <g stroke={theme.accent} strokeOpacity="0.28" fill="none">
            <polygon points={isBanner ? '580,100 620,210 580,320 540,210' : '150,75 182,165 150,255 118,165'} strokeWidth="1.4" />
            <circle cx={isBanner ? 580 : 150} cy={isBanner ? 210 : 165} r={isBanner ? 90 : 62} strokeWidth="1" />
          </g>
        )}
        {theme.motif === 'toran' && (
          <g stroke={theme.accent} strokeOpacity="0.32" fill="none">
            <path d={isBanner ? 'M380,60 Q580,220 780,60' : 'M20,55 Q150,150 280,55'} strokeWidth="1.5" />
            <path d={isBanner ? 'M410,95 Q580,250 750,95' : 'M45,85 Q150,180 255,85'} stroke={theme.secondary} strokeOpacity="0.25" strokeWidth="1.2" />
            <rect x={isBanner ? 530 : 112} y={isBanner ? 165 : 135} width={isBanner ? 100 : 76} height={isBanner ? 100 : 76} transform={`rotate(45 ${isBanner ? 580 : 150} ${isBanner ? 215 : 173})`} strokeWidth="1.2" />
          </g>
        )}
        {(theme.motif === 'spotlight' || theme.motif === 'prism' || theme.motif === 'arch' || theme.motif === 'horizon' || theme.motif === 'moon' || theme.motif === 'grid') && (
          <g stroke={theme.accent} strokeOpacity="0.26" fill="none">
            <circle cx={isBanner ? 590 : 150} cy={isBanner ? 200 : 155} r={isBanner ? 110 : 68} strokeWidth="1.2" />
            <circle cx={isBanner ? 590 : 150} cy={isBanner ? 200 : 155} r={isBanner ? 64 : 38} stroke={theme.secondary} strokeOpacity="0.3" strokeWidth="1.2" />
            <line x1={isBanner ? 440 : 40} y1={isBanner ? 310 : 250} x2={isBanner ? 740 : 260} y2={isBanner ? 310 : 250} strokeOpacity="0.35" strokeWidth="1" />
          </g>
        )}
      </svg>

      {/* Subtle vignette scrim for crisp theatrical readability */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101014] via-[#101014]/25 to-transparent" />

      {/* Poster typography billing block (only on vertical posters without photos) */}
      {!isBanner && (
        <div className="relative flex h-full flex-col justify-between p-4">
          <div className="flex items-center gap-1.5 pr-10 text-[11px] font-medium text-white/75">
            <span className="truncate">{movie.category}</span>
            <span aria-hidden="true" className="text-white/40">·</span>
            <span className="shrink-0 font-mono text-[10px] text-white/65">{movie.ageRating}</span>
          </div>
          <div className="space-y-1.5">
            <p className="font-mono text-[10px] tracking-[0.18em] text-[#F5C518]/90">
              CINEVORA DEMO FEATURE
            </p>
            <h3 className="font-display text-lg font-bold leading-tight tracking-tight text-white line-clamp-2">
              {movie.title}
            </h3>
            <p className="text-[11px] text-white/65 truncate">
              Dir. {movie.director} · {movie.language}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
