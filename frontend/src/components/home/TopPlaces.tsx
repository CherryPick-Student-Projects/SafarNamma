import React from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, type Variants } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import type { Group } from '../../types';
import { PlaceCard, type PlaceCardData } from '../places/PlaceCard';
import { SplitHeading } from '../motion/SplitHeading';
import { Reveal } from '../motion/Reveal';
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

const RankChip: React.FC<{ i: number }> = ({ i }) => (
  <motion.span
    variants={rankVariants}
    className="inline-flex items-center justify-center shrink-0 h-[26px] px-2.5 rounded-full bg-accent text-white text-[11px] font-bold tabular-nums shadow-[0_6px_16px_-6px_rgba(224,86,31,0.8)]"
  >
    {String(i + 1).padStart(2, '0')}
  </motion.span>
);

/* Desktop columns follow the number of picks (3 to 5), so the row never has a hole */
const LG_COLS: Record<number, string> = { 1: 'lg:grid-cols-3', 2: 'lg:grid-cols-3', 3: 'lg:grid-cols-3', 4: 'lg:grid-cols-4', 5: 'lg:grid-cols-5' };

/* ════════════════════════════════════════
   TOP PLACES — this week's picks as one even row
   ════════════════════════════════════════ */
export const TopPlaces: React.FC<{ places: PlaceCardData[]; trips: Group[] }> = ({ places, trips }) => {
  const reduced = useReducedMotion();
  if (places.length === 0) return null;
  const n = Math.min(places.length, 5);

  return (
    <section className="relative py-16 lg:py-20 px-page max-w-7xl mx-auto w-full">
      <div aria-hidden className="absolute -top-10 left-1/2 -translate-x-1/2 w-[720px] max-w-full h-[360px] rounded-full bg-accent/10 blur-3xl pointer-events-none" />

      <div className="relative flex flex-wrap items-end justify-between gap-6 mb-8">
        <div>
          <Reveal>
            <p className="section-label mb-3 flex items-center gap-2">
              <span className="live-dot" /> This week
            </p>
          </Reveal>
          <SplitHeading
            className="text-display text-ink leading-[1.02]"
            style={{ fontSize: 'clamp(2.2rem, 4.2vw, 3.5rem)' }}
            parts={[{ text: 'Top places' }, { text: 'this week.', accent: true }]}
          />
        </div>
        <Reveal delay={0.15}>
          <Link to="/explore" className="btn-ghost group shrink-0">
            Explore all <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </Reveal>
      </div>

      {/* Phones and tablets: one swipeable row, edge to edge. Desktop: an even grid */}
      <motion.div
        // Restart the reveal if the seeds are swapped for real picks
        key={places.map((p) => p.id).join('|')}
        className={`relative flex gap-4 sm:gap-5 overflow-x-auto snap-x snap-mandatory scrollbar-none -mx-[var(--page-gutter)] px-[var(--page-gutter)] scroll-px-[var(--page-gutter)] pb-2 lg:mx-0 lg:px-0 lg:pb-0 lg:overflow-visible lg:grid ${LG_COLS[n]}`}
        initial={reduced ? 'show' : 'hidden'}
        whileInView="show"
        viewport={{ once: true, amount: 0.15 }}
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.1 } } }}
      >
        {places.slice(0, n).map((place, i) => (
          <motion.div
            key={place.id}
            variants={reduced ? undefined : cardVariants}
            className="shrink-0 w-[68%] max-w-[260px] snap-start lg:w-auto lg:max-w-none"
          >
            <PlaceCard place={place} compact groupCount={groupsForPlace(trips, place.id).length} className="card-shine" rank={<RankChip i={i} />} />
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
};
