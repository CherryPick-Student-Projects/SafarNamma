import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useTransform, type Variants } from 'motion/react';
import { ArrowRight, ArrowUpRight, MapPin, Sparkles, Users } from 'lucide-react';
import type { Group } from '../../types';
import { PlaceCard, type PlaceCardData } from '../places/PlaceCard';
import { SplitHeading } from '../motion/SplitHeading';
import { Reveal } from '../motion/Reveal';
import { fallbackPhoto, optimizeImageUrl } from '../../utils/images';
import { formatBudget, shortLocation } from '../../utils/format';
import { groupsForPlace } from '../../utils/groups';

const EASE = [0.22, 1, 0.36, 1] as const;

/* Each card rises in and its frame wipes open from the bottom. The clip is dropped once it lands,
   so the hover shadow and tilt aren't cut off. */
const cardVariants: Variants = {
  hidden: { opacity: 0, y: 48, clipPath: 'inset(18% 0% 0% 0% round 22px)' },
  show: {
    opacity: 1,
    y: 0,
    clipPath: 'inset(0% 0% 0% 0% round 22px)',
    transition: { duration: 1, ease: EASE },
    transitionEnd: { clipPath: 'none' },
  },
};

/* The rank chip springs in once its card has landed (driven by the parent's variants) */
const rankVariants: Variants = {
  hidden: { scale: 0, rotate: -20 },
  show: { scale: 1, rotate: 0, transition: { type: 'spring', stiffness: 380, damping: 16, delay: 0.55 } },
};

const rankLabel = (i: number) => String(i + 1).padStart(2, '0');

const RankChip: React.FC<{ i: number; big?: boolean }> = ({ i, big }) => (
  <motion.span
    variants={rankVariants}
    className={`inline-flex items-center justify-center shrink-0 rounded-full bg-accent text-white font-bold tabular-nums shadow-[0_6px_16px_-6px_rgba(224,86,31,0.8)] ${
      big ? 'h-9 px-3.5 text-sm' : 'h-[26px] px-2.5 text-[11px]'
    }`}
  >
    {big ? `No. ${rankLabel(i)}` : rankLabel(i)}
  </motion.span>
);

/* Same tilt + warm glow as PlaceCard (mouse only) */
const tilt = (e: React.PointerEvent<HTMLElement>) => {
  if (e.pointerType !== 'mouse') return;
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width;
  const y = (e.clientY - r.top) / r.height;
  el.style.setProperty('--tilt-x', `${(0.5 - y) * 4}deg`);
  el.style.setProperty('--tilt-y', `${(x - 0.5) * 4}deg`);
  el.style.setProperty('--glow-x', `${x * 100}%`);
  el.style.setProperty('--glow-y', `${y * 100}%`);
};
const untilt = (e: React.PointerEvent<HTMLElement>) => {
  e.currentTarget.style.setProperty('--tilt-x', '0deg');
  e.currentTarget.style.setProperty('--tilt-y', '0deg');
};

/* ── #1: a big photo-led card ── */
const FeatureCard: React.FC<{ place: PlaceCardData; groupCount: number }> = ({ place, groupCount }) => {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLAnchorElement>(null);
  // Photo drifts a little against the scroll for depth
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [-30, 30]);
  const fallback = fallbackPhoto(place.id);
  const location = shortLocation(place.state);

  return (
    <Link
      ref={ref}
      to={`/places/${place.id || place.slug}`}
      onPointerMove={tilt}
      onPointerLeave={untilt}
      className="place-card card-shine group relative flex flex-col justify-end h-full min-h-[300px] sm:min-h-[440px] lg:min-h-0 rounded-[22px] overflow-hidden bg-night card-shadow"
    >
      <span aria-hidden className="place-card-glow" />
      {/* Photo: settles from a zoom on entry, then drifts slowly (Ken Burns) with a scroll parallax */}
      <motion.span style={{ y }} className="absolute -inset-y-10 inset-x-0">
        <motion.span
          className="absolute inset-0"
          variants={{ hidden: { scale: 1.18 }, show: { scale: 1, transition: { duration: 1.6, ease: EASE } } }}
        >
          <img
            src={optimizeImageUrl(place.image_url, 1400) || fallback}
            alt={place.name}
            referrerPolicy="no-referrer"
            className="ken-burns w-full h-full object-cover"
            onError={(e) => {
              const img = e.target as HTMLImageElement;
              if (!img.src.endsWith(fallback)) img.src = fallback;
            }}
          />
        </motion.span>
      </motion.span>
      <span className="absolute inset-0 bg-gradient-to-t from-night/90 via-night/30 to-night/10" />

      <span className="absolute top-4 left-4 right-4 flex items-start justify-between gap-2 z-[2]">
        <span className="flex items-center gap-2">
          <RankChip i={0} big />
          <span className="badge glass-dark">{place.category}</span>
        </span>
        {place.is_hidden_gem && (
          <span className="badge bg-accent text-white">
            <Sparkles className="w-3 h-3" /> Hidden gem
          </span>
        )}
      </span>

      <span className="relative z-[2] p-5 sm:p-8 text-sand">
        {location && (
          <span className="flex items-center gap-1.5 text-label text-sand/75 mb-3">
            <MapPin className="w-3 h-3" /> {location}
          </span>
        )}
        <span className="font-display text-[1.6rem] sm:text-[2.6rem] leading-[1.05] line-clamp-2 tracking-[-0.01em] font-semibold drop-shadow">
          {place.name}
        </span>
        <span className="mt-4 sm:mt-5 flex items-center justify-between gap-4">
          <span className="min-w-0">
            <span className="block text-base font-bold text-on-night-accent">{formatBudget(place.budget_tier)}</span>
            <span className="block text-xs text-sand/70 truncate">
              {place.best_season ? `Best in ${place.best_season}` : 'Good all year'}
              {groupCount > 0 && (
                <>
                  {' · '}
                  <Users className="inline w-3 h-3 -mt-0.5" /> {groupCount} {groupCount === 1 ? 'group' : 'groups'} going
                </>
              )}
            </span>
          </span>
          <span
            aria-hidden
            className="w-10 h-10 sm:w-12 sm:h-12 shrink-0 rounded-full bg-sand text-ink flex items-center justify-center transition-transform duration-500 group-hover:rotate-45 group-hover:scale-110"
          >
            <ArrowUpRight className="w-5 h-5" />
          </span>
        </span>
      </span>
    </Link>
  );
};

/* ════════════════════════════════════════
   TOP PLACES — this week's five picks, #1 large with four beside it
   ════════════════════════════════════════ */
export const TopPlaces: React.FC<{ places: PlaceCardData[]; trips: Group[] }> = ({ places, trips }) => {
  const reduced = useReducedMotion();
  if (places.length === 0) return null;
  const [first, ...rest] = places;
  const count = (p: PlaceCardData) => groupsForPlace(trips, p.id).length;

  return (
    <section className="relative py-16 lg:py-24 px-page max-w-7xl mx-auto w-full">
      <div aria-hidden className="absolute -top-10 left-1/2 -translate-x-1/2 w-[720px] max-w-full h-[420px] rounded-full bg-accent/10 blur-3xl pointer-events-none" />

      <div className="relative flex flex-wrap items-end justify-between gap-6 mb-10">
        <div>
          <Reveal>
            <p className="section-label mb-3 flex items-center gap-2">
              <span className="live-dot" /> This week
            </p>
          </Reveal>
          <SplitHeading
            className="text-display text-ink leading-[1.02]"
            style={{ fontSize: 'clamp(2.4rem, 5vw, 4.25rem)' }}
            parts={[{ text: 'Top places' }, { text: 'this week.', accent: true }]}
          />
        </div>
        <Reveal delay={0.15}>
          <Link to="/explore" className="btn-ghost group shrink-0">
            See all <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </Reveal>
      </div>

      <motion.div
        // Restart the reveal if the seeds are swapped for real picks
        key={places.map((p) => p.id).join('|')}
        className="relative flex gap-4 overflow-x-auto snap-x snap-mandatory scrollbar-none -mx-[var(--page-gutter)] px-[var(--page-gutter)] scroll-px-[var(--page-gutter)] pb-2 sm:mx-0 sm:px-0 sm:pb-0 sm:overflow-visible sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-5 lg:gap-6"
        initial={reduced ? 'show' : 'hidden'}
        whileInView="show"
        viewport={{ once: true, amount: 0.15 }}
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.12 } } }}
      >
        <motion.div variants={reduced ? undefined : cardVariants} className="shrink-0 w-[76%] max-w-[300px] snap-start sm:w-auto sm:max-w-none sm:col-span-2 lg:row-span-2">
          <FeatureCard place={first} groupCount={count(first)} />
        </motion.div>
        {rest.map((place, i) => (
          <motion.div key={place.id} variants={reduced ? undefined : cardVariants} className="shrink-0 w-[76%] max-w-[300px] snap-start sm:w-auto sm:max-w-none h-auto sm:h-full">
            <PlaceCard place={place} groupCount={count(place)} className="card-shine" rank={<RankChip i={i + 1} />} />
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
};
