import React from 'react';
import { Link } from 'react-router-dom';
import { CATEGORY_THEMES } from '../../utils/categoryThemes';

/* ════════════════════════════════════════
   CATEGORY TILES — a picture and a word, like a ride app's "Ride / Package / Rentals".
   Each category gets a small flat drawing on a soft tint instead of a text pill.
   ════════════════════════════════════════ */

const INK = '#102A2E';
const WHITE = '#FFFFFF';

type Art = (a: string) => React.ReactNode;

/* Drawn on a 64×64 board; `a` is the category's accent */
const ART: Record<string, Art> = {
  'Cafes & Restaurants': (a) => (
    <>
      <path d="M26 10c-3 4 3 6 0 10M34 10c-3 4 3 6 0 10" stroke={a} strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.55" />
      <path d="M44 32h3a6 6 0 0 1 0 12h-3" stroke={INK} strokeWidth="3" fill="none" />
      <path d="M14 26h32v12a12 12 0 0 1-12 12h-8a12 12 0 0 1-12-12z" fill={a} />
      <path d="M14 26h32v5H14z" fill={INK} opacity="0.18" />
      <ellipse cx="30" cy="55" rx="20" ry="3" fill={INK} opacity="0.14" />
    </>
  ),
  'Religious Places': (a) => (
    <>
      <path d="M32 6l3 5h-6z" fill={INK} />
      <path d="M26 11h12l2 8H24z" fill={a} />
      <path d="M22 19h20l2 9H20z" fill={a} opacity="0.8" />
      <path d="M18 28h28l2 10H16z" fill={a} />
      <rect x="12" y="38" width="40" height="16" rx="1.5" fill={a} opacity="0.75" />
      <path d="M27 54V46a5 5 0 0 1 10 0v8z" fill={INK} />
      <path d="M8 54h48v3H8z" fill={INK} opacity="0.2" />
    </>
  ),
  Nature: (a) => (
    <>
      <circle cx="46" cy="16" r="6" fill="#F2A516" />
      <path d="M2 54l18-26 12 16 8-10 22 20z" fill={a} opacity="0.55" />
      <path d="M20 28l5 7-5-2-5 2z" fill={WHITE} opacity="0.8" />
      <rect x="45.5" y="40" width="3" height="14" fill={INK} />
      <path d="M47 22l9 20H38z" fill={a} />
      <path d="M2 54h60v4H2z" fill={a} opacity="0.35" />
    </>
  ),
  Mall: (a) => (
    <>
      <path d="M24 22v-4a8 8 0 0 1 16 0v4" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M14 22h36l-3 32H17z" fill={a} />
      <path d="M38 30h14l-2 24H40z" fill={INK} opacity="0.85" />
      <path d="M42 30v-3a3 3 0 0 1 6 0v3" stroke={a} strokeWidth="2" fill="none" />
      <circle cx="24" cy="30" r="2" fill={WHITE} />
      <ellipse cx="32" cy="57" rx="20" ry="2.5" fill={INK} opacity="0.14" />
    </>
  ),
  'Games & Adventure': (a) => (
    <>
      <path d="M4 54l22-34 10 14 6-8 18 28z" fill={a} />
      <path d="M26 20l7 11-7-3-6 4z" fill={WHITE} opacity="0.85" />
      <rect x="25" y="6" width="2.5" height="15" fill={INK} />
      <path d="M27.5 6h12l-3 4 3 4h-12z" fill="#F43F5E" />
      <path d="M4 54h56v4H4z" fill={INK} opacity="0.2" />
    </>
  ),
  Entertainment: (a) => (
    <>
      <circle cx="22" cy="18" r="6" fill="#FFF3C4" />
      <circle cx="32" cy="14" r="7" fill="#FFF3C4" />
      <circle cx="42" cy="18" r="6" fill="#FFF3C4" />
      <circle cx="27" cy="22" r="5" fill="#F8E08E" />
      <circle cx="37" cy="22" r="5" fill="#F8E08E" />
      <path d="M16 24h32l-4 32H20z" fill={WHITE} />
      <path d="M20.5 24h5l1 32h-5zM29.5 24h5v32h-5zM38.5 24h5l-2 32h-4z" fill={a} />
      <ellipse cx="32" cy="58" rx="16" ry="2.5" fill={INK} opacity="0.14" />
    </>
  ),
  Monuments: (a) => (
    <>
      <path d="M32 8l24 12H8z" fill={a} />
      <rect x="10" y="20" width="44" height="4" fill={INK} opacity="0.8" />
      {[14, 24, 35, 45].map((x) => (
        <rect key={x} x={x} y="26" width="5" height="22" rx="1" fill={a} opacity="0.75" />
      ))}
      <rect x="8" y="48" width="48" height="4" fill={INK} opacity="0.8" />
      <rect x="4" y="52" width="56" height="4" fill={a} />
    </>
  ),
  Museums: (a) => (
    <>
      <rect x="10" y="12" width="44" height="40" rx="3" fill={INK} />
      <rect x="14" y="16" width="36" height="32" rx="1.5" fill={WHITE} />
      <path d="M14 48l12-16 8 10 6-6 10 12z" fill={a} />
      <circle cx="40" cy="25" r="4" fill="#F2A516" />
      <path d="M18 58h28" stroke={INK} strokeWidth="3" strokeLinecap="round" opacity="0.3" />
    </>
  ),
  'Street Shopping': (a) => (
    <>
      <rect x="12" y="28" width="40" height="26" fill={WHITE} />
      <path d="M8 14h48l4 14H4z" fill={a} />
      <path d="M16 14h8l-1 14h-10zM32 14h8l3 14H33z" fill={WHITE} opacity="0.9" />
      <path d="M4 28q5 6 10 0q4.5 6 9 0q4.5 6 9 0q4.5 6 9 0q4.5 6 9 0q5 6 10 0z" fill={a} />
      <rect x="18" y="38" width="10" height="16" fill={INK} opacity="0.85" />
      <rect x="33" y="38" width="13" height="8" rx="1" fill={a} opacity="0.35" />
      <path d="M8 54h48v3H8z" fill={INK} opacity="0.2" />
    </>
  ),
  'Food Places': (a) => (
    <>
      <ellipse cx="32" cy="40" rx="26" ry="12" fill={WHITE} />
      <ellipse cx="32" cy="40" rx="26" ry="12" fill="none" stroke={INK} strokeOpacity="0.15" strokeWidth="2" />
      <path d="M10 38c8-14 36-14 44 0-10 8-34 8-44 0z" fill="#F2A516" />
      <path d="M16 36c6-8 26-8 32 0" stroke={a} strokeWidth="2" fill="none" opacity="0.6" />
      <circle cx="22" cy="46" r="4" fill={a} />
      <circle cx="42" cy="46" r="4" fill="#2F7D4F" />
      <path d="M26 14c-2 3 2 5 0 8M34 12c-2 3 2 5 0 8" stroke={a} strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.5" />
    </>
  ),
};

/* Anything new gets a compass until it has its own drawing */
const FALLBACK_ART: Art = (a) => (
  <>
    <circle cx="32" cy="32" r="22" fill={WHITE} stroke={INK} strokeWidth="3" />
    <path d="M32 14l6 18-6 18-6-18z" fill={a} />
    <path d="M32 32l6 0-6 18z" fill={INK} opacity="0.35" />
    <circle cx="32" cy="32" r="3" fill={INK} />
  </>
);

/* One or two words each, so the tile speaks through its picture */
const SHORT_LABEL: Record<string, string> = {
  'Cafes & Restaurants': 'Cafes',
  'Religious Places': 'Temples',
  Nature: 'Nature',
  Mall: 'Malls',
  'Games & Adventure': 'Adventure',
  Entertainment: 'Fun',
  Monuments: 'Monuments',
  Museums: 'Museums',
  'Street Shopping': 'Markets',
  'Food Places': 'Food',
};

/* The dark-themed categories get a light tint (and a deeper accent) so every tile sits on the sand */
const LIGHT_OVERRIDE: Record<string, { tint: string; accent: string }> = {
  Mall: { tint: '#EFE3FC', accent: '#9333EA' },
  Entertainment: { tint: '#FDE2E7', accent: '#E11D48' },
  'Games & Adventure': { tint: '#E6F4D3', accent: '#4D7C0F' },
};

const colorsFor = (category: string) => {
  const override = LIGHT_OVERRIDE[category];
  if (override) return override;
  const theme = CATEGORY_THEMES[category];
  return theme && !theme.dark ? { tint: theme.accentSoft, accent: theme.accent } : { tint: '#F7DCCB', accent: '#E0561F' };
};

const shortCategoryLabel = (category: string) => SHORT_LABEL[category] ?? category;

const TILE_COUNT = 6;

export const CategoryTiles: React.FC<{ categories: { name: string }[]; loading?: boolean }> = ({ categories, loading }) => {
  if (categories.length === 0) {
    if (!loading) return null;
    // Grey squares hold the space while places load, so the buttons below don't jump
    return (
      <div className="grid grid-cols-3 min-[480px]:grid-cols-6 gap-2.5 sm:gap-3 mt-5 max-w-xl" aria-hidden>
        {Array.from({ length: TILE_COUNT }, (_, i) => (
          <span key={i} className="flex flex-col items-center gap-2">
            <span className="w-full aspect-square rounded-2xl bg-line/60 animate-pulse" />
            <span className="h-3 w-12 rounded-full bg-line/60 animate-pulse" />
          </span>
        ))}
      </div>
    );
  }

  return (
    <nav aria-label="Browse by category" className="grid grid-cols-3 min-[480px]:grid-cols-6 gap-2.5 sm:gap-3 mt-5 max-w-xl animate-fade-up delay-600">
      {categories.slice(0, TILE_COUNT).map(({ name }) => {
        const { tint, accent } = colorsFor(name);
        const art = ART[name] ?? FALLBACK_ART;
        return (
          <Link
            key={name}
            to={`/explore?category=${encodeURIComponent(name)}`}
            title={name}
            className="group flex flex-col items-center gap-1.5 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
          >
            <span
              className="w-full aspect-square rounded-2xl flex items-center justify-center border border-transparent transition-all duration-300 group-hover:-translate-y-1 group-hover:border-ink/10 group-hover:shadow-[0_12px_24px_-14px_rgba(16,42,46,0.45)] motion-reduce:transition-none motion-reduce:group-hover:translate-y-0"
              style={{ backgroundColor: tint }}
            >
              <svg
                viewBox="0 0 64 64"
                className="w-[62%] h-[62%] transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:scale-110 group-hover:-rotate-3 motion-reduce:transition-none motion-reduce:group-hover:transform-none"
                aria-hidden
              >
                {art(accent)}
              </svg>
            </span>
            <span className="text-xs sm:text-[13px] font-semibold text-ink leading-tight text-center">{shortCategoryLabel(name)}</span>
          </Link>
        );
      })}
    </nav>
  );
};
