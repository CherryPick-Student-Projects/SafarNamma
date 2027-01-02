import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Search, ArrowRight, Users, Compass, Plus, Sparkles, ArrowUpRight } from 'lucide-react';
import { placesApi, groupsApi } from '../api/client';
import type { Place, Group } from '../types';
import { type PlaceCardData } from '../components/places/PlaceCard';
import { TopPlaces } from '../components/home/TopPlaces';
import { useLiveCount } from '../context/PresenceContext';
import { Reveal } from '../components/motion/Reveal';
import { SplitHeading } from '../components/motion/SplitHeading';
import { optimizeImageUrl, photoProps, photoSrc, type PhotoKey } from '../utils/images';
import { isPastTrip, travellerCount, withSamples } from '../utils/groups';
import { DepartureBoard } from '../components/groups/DepartureBoard';
import { TravellersProof } from '../components/home/TravellersProof';
import { HeroIntro } from '../components/home/HeroIntro';
import { INTRO_POP, useIntroOnce } from '../hooks/useIntroOnce';
import { TripActivityToast } from '../components/home/TripActivityToast';
import { TripNudgeBar } from '../components/home/TripNudgeBar';
import { demoTrips } from '../mock/demoTrips';
import { categoryIcon } from '../utils/categories';
import { LiquidMetalButton } from '../components/ui/liquid-metal-button';
import { Toran } from '../components/festive/Toran';
import { Embers } from '../components/festive/Embers';
import { isDiwaliSeason, isDiwaliTrip } from '../utils/festive';

const EASE = [0.22, 1, 0.36, 1] as const;

/* ─── Seeded place cards (fallback when the API has no weekend picks) ─── */
const SEED_PLACES: PlaceCardData[] = [
  {
    id: 'skandagiri',
    name: 'Skandagiri Sunrise Trek',
    category: 'Nature',
    state: 'Chikkaballapur',
    image_url: photoSrc('skandagiri', 800),
    is_hidden_gem: true,
    description: 'A moonlit trek to the granite peak above Chikkaballapur, rewarded by a sea of clouds at sunrise.',
    best_season: 'Oct – Feb',
    budget_tier: '500',
  },
  {
    id: 'coorg-falls',
    name: 'Abbey Falls, Coorg',
    category: 'Nature',
    state: 'Madikeri',
    image_url: photoSrc('coorgFalls', 800),
    is_hidden_gem: false,
    description: 'Coffee and spice plantations frame a cascade into emerald pools. Best after the monsoon rains.',
    best_season: 'Jul – Oct',
    budget_tier: '1200',
  },
  {
    id: 'nandi',
    name: 'Nandi Hills at Dawn',
    category: 'Nature',
    state: 'Chikkaballapur',
    image_url: photoSrc('nandi', 800),
    is_hidden_gem: true,
    description: 'The winding hill road crests above a golden fog-sea most mornings between October and March.',
    best_season: 'Oct – Mar',
    budget_tier: '300',
  },
  {
    id: 'hampi',
    name: 'Vittala Temple, Hampi',
    category: 'Monuments',
    state: 'Hampi',
    image_url: photoSrc('hampi', 800),
    is_hidden_gem: false,
    description: 'Carved stone mandapas and the famous stone chariot, best explored in the soft light of early morning.',
    best_season: 'Oct – Feb',
    budget_tier: '600',
  },
  {
    id: 'mullayanagiri',
    name: 'Mullayanagiri Peak',
    category: 'Nature',
    state: 'Chikkamagaluru',
    image_url: photoSrc('mullayanagiri', 800),
    is_hidden_gem: false,
    description: "Karnataka's highest peak: a short, steep climb through shola grassland to views over the coffee hills.",
    best_season: 'Sep – Mar',
    budget_tier: '800',
  },
];

/* Each tile slowly cycles through its photos. A slide with `placeId` opens that place; otherwise an
   empty `q` links the tile to trips instead of a search. */
type TileSlide = { key: PhotoKey | `place-${number}`; label: string; q: string; src?: string; placeId?: number };
const GROUP_SLIDE: TileSlide = { key: 'friends', label: 'Go as a group', q: '' };

// Real places from the catalogue, using the photos stored on each destination
const placeSlide = (placeId: number, label: string, src: string): TileSlide => ({ key: `place-${placeId}`, label, q: '', src, placeId });
const CLOUD = 'https://res.cloudinary.com/my3tjiae/image/upload';

const HERO_TILES: { slides: TileSlide[]; className: string }[] = [
  {
    className: 'row-span-4',
    slides: [
      placeSlide(30, 'UB City', `${CLOUD}/v1790172494/2C1F43C3-8285-4964-94A3-18354626894F.png`),
      placeSlide(7, 'Lalbagh', `${CLOUD}/v1790101571/IMG_7965.jpg`),
      placeSlide(6, 'Church Street', `${CLOUD}/v1790059988/IMG_7947.jpg`),
    ],
  },
  {
    className: 'row-span-2',
    slides: [
      placeSlide(53, 'MG Road', `${CLOUD}/v1790280655/images-1--mufyvm3zn9bgs.jpg`),
      placeSlide(15, 'Bangalore Palace', `${CLOUD}/v1790160469/hdgu.jpg`),
    ],
  },
  {
    className: 'row-span-3',
    slides: [
      placeSlide(35, 'HAL Aerospace Museum', `${CLOUD}/v1790247523/hal.webp`),
      placeSlide(56, 'Ulsoor Lake', `${CLOUD}/v1790281419/unnamed-mufzbyo1gf19i.webp`),
      placeSlide(60, 'Visvesvaraya Museum', `${CLOUD}/v1790282490/images-mufzyx4dff6kg.jpg`),
    ],
  },
  { className: 'row-span-3', slides: [GROUP_SLIDE] },
];

const SLIDES_PER_TILE = 10;

const shuffled = <T,>(items: T[]) => {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

/** Real places that have a photo, shuffled and dealt across the photo tiles, up to ten each, so every
    visit opens on a different mix and newly added places join on their own. Until places load (or if the
    API is down) the curated slides stand in. */
const buildHeroTiles = (places: Place[]) => {
  const pool = shuffled(places.filter((p) => p.image_url));
  const photoTiles = HERO_TILES.filter((t) => t.slides[0].placeId);
  if (pool.length < photoTiles.length) return HERO_TILES;
  const dealt: TileSlide[][] = photoTiles.map(() => []);
  pool.forEach((p, i) => dealt[i % dealt.length].push(placeSlide(p.id, p.name, p.image_url!)));
  let n = 0;
  return HERO_TILES.map((t) => (t.slides[0].placeId ? { ...t, slides: dealt[n++].slice(0, SLIDES_PER_TILE) } : t));
};

const CYCLE_SECONDS = 6;
const FADE_SECONDS = 1.2;

const HeroTile: React.FC<{ slides: TileSlide[]; index: number }> = ({ slides, index }) => {
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  // Only the photo painted on first load starts visible; anything swapped in later (the shuffled
  // real places) fades in over it instead of cutting
  const [firstKey] = useState(slides[0].key);

  useEffect(() => {
    if (reduced || slides.length < 2) return;
    let timer: number | undefined;
    const next = () => setActive((a) => (a + 1) % slides.length);
    // Tiles change at staggered moments so the grid never flips all at once
    const start = window.setTimeout(() => {
      next();
      timer = window.setInterval(next, CYCLE_SECONDS * 1000);
    }, (CYCLE_SECONDS + index * 1.7) * 1000);
    return () => {
      window.clearTimeout(start);
      window.clearInterval(timer);
    };
  }, [reduced, slides.length, index]);

  // Slides can grow once real places load, so wrap rather than trust the old index
  const current = active % slides.length;
  const slide = slides[current];
  // Only the photo on show, the one fading out and the next one are mounted, so a tile with
  // ten places doesn't download all ten up front
  const mounted = (i: number) => i === current || i === (current + 1) % slides.length || i === (current - 1 + slides.length) % slides.length;

  return (
    <Link
      to={slide.placeId ? `/places/${slide.placeId}` : slide.q ? `/explore?q=${encodeURIComponent(slide.q)}` : '/groups'}
      className="group relative block w-full h-full rounded-[28px] overflow-hidden bg-stone card-shadow-hover"
    >
      <span className="absolute inset-0 transition-transform duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.07]">
        <AnimatePresence initial={false}>
        {slides.map((s, i) => {
          if (!mounted(i)) return null;
          const on = i === current;
          const sizes = '(min-width: 1024px) 22vw, 45vw';
          const imgProps = s.src
            ? {
                src: optimizeImageUrl(s.src, 900),
                srcSet: `${optimizeImageUrl(s.src, 600)} 600w, ${optimizeImageUrl(s.src, 1400)} 1400w`,
                sizes,
                alt: s.label,
              }
            : photoProps(s.key as PhotoKey, sizes);
          return (
            <motion.img
              key={s.key}
              {...imgProps}
              aria-hidden={!on}
              loading={i === 0 ? 'eager' : 'lazy'}
              fetchPriority={index === 0 && i === 0 ? 'high' : undefined}
              className="absolute inset-0 w-full h-full object-cover"
              initial={{ opacity: s.key === firstKey ? 1 : 0, transform: 'scale(1)' }}
              exit={{ opacity: 0, transition: { duration: FADE_SECONDS, ease: 'easeInOut' } }}
              // Slow zoom while shown; snap back only after it has faded out. A whole `transform` string
              // runs on the GPU; a bare `scale` is stepped in JS every frame and made the page stutter
              animate={{ opacity: on ? 1 : 0, transform: on && !reduced ? 'scale(1.08)' : 'scale(1)' }}
              transition={{
                opacity: { duration: FADE_SECONDS, ease: 'easeInOut' },
                transform: on ? { duration: CYCLE_SECONDS + FADE_SECONDS, ease: 'linear' } : { duration: 0, delay: FADE_SECONDS },
              }}
            />
          );
        })}
        </AnimatePresence>
      </span>
      <span className="absolute inset-0 bg-gradient-to-t from-night/70 via-night/0 to-night/0" />
      <span className="absolute left-4 right-4 bottom-4 flex items-center justify-between gap-2 text-sand">
        <motion.span
          key={slide.label}
          className="font-display text-lg sm:text-xl leading-tight drop-shadow"
          initial={reduced ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
        >
          {slide.label}
        </motion.span>
        <span className="w-9 h-9 shrink-0 rounded-full glass-dark flex items-center justify-center lg:opacity-0 lg:translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
          <ArrowUpRight className="w-4 h-4" />
        </span>
      </span>
    </Link>
  );
};

const TOP_CATEGORIES = 6;
// Rough widths of the six category chips, for the loading placeholders
const CHIP_PLACEHOLDERS = [190, 170, 120, 96, 180, 150];

/* ════════════════════════════════════════
   HERO — one question and one search, like a ride app's "Where to?".
   Categories sit under the search; trips and proof come after.
   ════════════════════════════════════════ */
const Hero: React.FC<{
  upcoming: Group[];
  places: Place[];
  groupsLoaded: boolean;
  /** Trips and places are both in, so `upcoming` (with any samples) is final. */
  tripsReady: boolean;
  placeCount: number;
  tripCount: number;
  festive: boolean;
}> = ({ upcoming, places, groupsLoaded, tripsReady, placeCount, tripCount, festive }) => {
  const liveCount = useLiveCount();
  const reduced = useReducedMotion();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  // Tiles rise in one after another
  const rise = (i: number) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y: 28 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.9, ease: EASE, delay: 0.2 + i * 0.12 },
        };

  // The categories with the most real places, busiest first
  const topCategories = useMemo(() => {
    const counts = new Map<string, number>();
    places.forEach((p) => p.category && counts.set(p.category, (counts.get(p.category) || 0) + 1));
    return [...counts]
      .sort((a, b) => b[1] - a[1])
      .slice(0, TOP_CATEGORIES)
      .map(([name, count]) => ({ name, count, Icon: categoryIcon(name) }));
  }, [places]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(query.trim() ? `/explore?q=${encodeURIComponent(query.trim())}` : '/explore');
  };

  // Quiet live numbers under the avatars; a zero reads as "nobody uses this", so those are left out
  const stats = [
    placeCount > 0 ? { label: `${placeCount} places` } : null,
    groupsLoaded && tripCount > 0 ? { label: `${tripCount} ${tripCount === 1 ? 'trip' : 'trips'} leaving soon` } : null,
    liveCount !== null ? { label: `${liveCount} online now`, live: true } : null,
  ].filter(Boolean) as { label: string; live?: boolean }[];

  // Opening scene (road, car, gathering crew) plays on the first visit of the session
  const intro = useIntroOnce('home:heroIntro');
  const copyRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const hostRef = useRef<HTMLSpanElement>(null);
  const proofRef = useRef<HTMLDivElement>(null);
  // "Host a trip" gives one small pop once trips load (or as the intro's car parks)
  const hostPop = groupsLoaded && !reduced ? (intro ? INTRO_POP : 1.2) : 0;
  // The metal button draws at a fixed pixel size; on phones it fills its half of the button row instead
  const [hostWidth, setHostWidth] = useState<number | null>(null);
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const mq = window.matchMedia('(max-width: 639px)');
    const measure = () => setHostWidth(mq.matches ? Math.round(el.getBoundingClientRect().width) : null);
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    mq.addEventListener('change', measure);
    measure();
    return () => {
      ro.disconnect();
      mq.removeEventListener('change', measure);
    };
  }, []);
  // Shuffled once when the places arrive, so each visit gets a different mix
  const heroTiles = useMemo(() => buildHeroTiles(places), [places]);

  return (
    <section className={`relative overflow-hidden bg-sand pb-16 lg:pb-20 ${festive ? 'pt-36 lg:pt-40' : 'pt-28 lg:pt-32'}`}>
      {/* Soft sunrise glow behind the photos; a breathing diya glow during Diwali */}
      <div
        aria-hidden
        className={`absolute -top-40 right-[-10%] w-[640px] h-[640px] rounded-full pointer-events-none ${festive ? 'diya-glow blur-2xl' : 'bg-accent/15 blur-3xl'}`}
      />
      <div aria-hidden className="absolute bottom-[-20%] left-[-10%] w-[480px] h-[480px] rounded-full bg-sage/15 blur-3xl pointer-events-none" />
      {festive && (
        <>
          {/* Hung just below the floating navbar */}
          <Toran className="absolute left-0 top-[84px] w-full h-14 pointer-events-none" />
          <Embers className="absolute inset-0 w-full h-full pointer-events-none" />
        </>
      )}

      <div className="relative max-w-7xl mx-auto px-page grid lg:grid-cols-12 gap-12 lg:gap-14 items-center">
        {/* Copy */}
        <div ref={copyRef} className="lg:col-span-6 relative z-10">
          <HeroIntro
            play={intro}
            container={copyRef}
            from={labelRef}
            to={hostRef}
            proof={proofRef}
            hasProof={travellerCount(upcoming) > 0}
            ready={tripsReady}
          />
          <span ref={labelRef} className="inline-flex items-center gap-2 text-label text-muted mb-5 animate-fade-in">
            <Compass className="w-3.5 h-3.5 text-accent-text" /> Group getaways from Bengaluru
          </span>

          <SplitHeading
            as="h1"
            onMount
            delay={0.15}
            className="text-display text-ink"
            style={{ fontSize: 'clamp(2.75rem, 5.4vw, 5.25rem)', textWrap: 'balance' }}
            parts={[{ text: 'Where to this' }, { text: 'weekend?', accent: true }]}
          />

          <p className="text-body text-lg leading-relaxed mt-4 max-w-md animate-fade-up delay-500">
            Treks, cafés and road trips near Bengaluru, with a group.
          </p>

          {/* The one primary action: search */}
          <form
            onSubmit={handleSearch}
            role="search"
            className="mt-8 max-w-xl flex items-center gap-3 h-16 pl-6 pr-2 bg-paper border border-line-strong rounded-full card-shadow focus-within:border-ink focus-within:shadow-[0_0_0_4px_rgba(16,42,46,0.08)] transition-all animate-fade-up delay-500"
          >
            <Search className="w-5 h-5 text-muted shrink-0" />
            <input
              id="home-search"
              type="text"
              placeholder="Trails, waterfalls, cafés…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="flex-1 min-w-0 bg-transparent text-ink placeholder:text-muted text-base sm:text-lg font-medium focus:outline-none"
              aria-label="Search places"
            />
            <button type="submit" className="btn-accent h-12 !py-0 !px-4 sm:!px-6" aria-label="Search">
              <span className="hidden sm:inline">Search</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Until places arrive, grey chips hold the space so the buttons below don't jump */}
          {topCategories.length === 0 && !tripsReady && (
            <div className="flex flex-wrap gap-2 mt-4 max-w-xl" aria-hidden>
              {CHIP_PLACEHOLDERS.map((w, i) => (
                <span key={i} className="h-[34px] sm:h-[38px] rounded-full bg-line/60 animate-pulse" style={{ width: w }} />
              ))}
            </div>
          )}

          {/* Categories as one-tap filters, right under the search */}
          {topCategories.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-4 max-w-xl animate-fade-up delay-600">
              {topCategories.map(({ name, count, Icon }) => (
                <Link
                  key={name}
                  to={`/explore?category=${encodeURIComponent(name)}`}
                  className="group inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 rounded-full bg-paper border border-line text-xs sm:text-sm font-semibold text-ink hover:border-ink hover:-translate-y-0.5 transition-all"
                >
                  <Icon className="w-3.5 h-3.5 text-accent-text" />
                  {name}
                  <span className="min-w-5 h-5 px-1.5 rounded-full bg-stone text-[11px] font-bold text-muted flex items-center justify-center tabular-nums transition-colors group-hover:bg-ink group-hover:text-sand">
                    {count}
                  </span>
                </Link>
              ))}
            </div>
          )}

          {/* Trips: the second path. Phones: two equal halves on one row */}
          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:gap-3 mt-9 animate-fade-up delay-600">
            <Link to="/groups" className="btn-ghost group h-[52px] sm:h-14 !px-3 sm:!px-7 !py-0 !text-[15px] sm:!text-base whitespace-nowrap">
              <Users className="w-4 h-4" /> Find a trip
            </Link>
            {/* Remounts once trips load, so its pop lands after they arrive (or as the intro's car parks) */}
            <span ref={hostRef} className="flex min-w-0 sm:inline-flex">
              <motion.span
                key={groupsLoaded ? 'loaded' : 'loading'}
                className="flex w-full sm:inline-flex sm:w-auto"
                animate={hostPop ? { scale: [1, 1.07, 1] } : undefined}
                transition={hostPop ? { duration: 0.6, delay: hostPop, ease: EASE } : undefined}
              >
                <LiquidMetalButton
                  label="Host a trip"
                  icon={<Plus className="w-4 h-4" />}
                  width={hostWidth ?? 176}
                  height={hostWidth ? 52 : 56}
                  fontSize={hostWidth ? 15 : 16}
                  onClick={() => navigate('/groups?host=1')}
                />
              </motion.span>
            </span>
          </div>

          {/* Who's going, and the live numbers, as one quiet line */}
          <div ref={proofRef} className="flex flex-wrap items-center gap-x-5 gap-y-3 mt-5 animate-fade-up delay-600">
            <TravellersProof trips={upcoming} delay={intro ? INTRO_POP - 0.3 : undefined} />
            {stats.length > 0 && (
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-muted tabular-nums">
                {stats.map((st, i) => (
                  <React.Fragment key={st.label}>
                    {i > 0 && <span aria-hidden>·</span>}
                    <span className="inline-flex items-center gap-1.5">
                      {st.live && <span className="live-dot" />}
                      {st.label}
                    </span>
                  </React.Fragment>
                ))}
              </p>
            )}
          </div>
        </div>

        {/* Destination grid */}
        <div className="lg:col-span-6 relative">
          <div className="grid grid-cols-2 grid-rows-6 grid-flow-col gap-3 sm:gap-4 h-[400px] sm:h-[500px] lg:h-[560px]">
            {heroTiles.map((t, i) => (
              <motion.div key={i} {...rise(i)} className={t.className}>
                <HeroTile slides={t.slides} index={i} />
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

/* ════════════════════════════════════════
   NAME MARQUEE — real place names drifting past
   ════════════════════════════════════════ */
const NameMarquee: React.FC<{ names: string[] }> = ({ names }) => {
  if (names.length < 4) return null;
  const row = [...names, ...names];
  return (
    <div className="band-night py-6 overflow-hidden" aria-hidden>
      <div className="flex w-max animate-marquee">
        {row.map((n, i) => (
          <span key={i} className="flex items-center font-display italic text-2xl sm:text-3xl text-sand/90 whitespace-nowrap px-6">
            {n}
            <Sparkles className="w-4 h-4 text-on-night-accent ml-12" />
          </span>
        ))}
      </div>
    </div>
  );
};

/* ════════════════════════════════════════
   ACTIVE GROUPS — the departure board, right under the hero
   ════════════════════════════════════════ */
const diwaliTag = (g: Group) => (isDiwaliTrip(g.trip_date) ? 'DIWALI' : undefined);

const ActiveGroups: React.FC<{ groups: Group[]; boardGroups: Group[]; places: Place[]; loaded: boolean; festive: boolean }> = ({
  groups,
  boardGroups,
  places,
  loaded,
  festive,
}) => (
  <section className="py-16 lg:py-20 px-page max-w-7xl mx-auto w-full">
    <div className="flex items-center justify-between gap-6 mb-6">
      <Reveal>
        <p className="section-label">Leaving soon</p>
      </Reveal>
      <Reveal delay={0.1}>
        <Link to="/groups" className="btn-ghost shrink-0 !py-2.5 !px-4">
          See all <ArrowRight className="w-4 h-4" />
        </Link>
      </Reveal>
    </div>

    <Reveal>
      <DepartureBoard groups={boardGroups} places={places} loaded={loaded} tagFor={festive ? diwaliTag : undefined} />
    </Reveal>
  </section>
);

/* ════════════════════════════════════════
   HOME PAGE
   ════════════════════════════════════════ */
const PLACE_COUNT_KEY = 'home:placeCount';
const TOP_PLACES = 5;

export const HomePage: React.FC = () => {
  const [featuredPlaces, setFeaturedPlaces] = useState<Place[]>([]);
  const [activeGroups, setActiveGroups] = useState<Group[]>([]);
  const [groupsLoaded, setGroupsLoaded] = useState(false);
  const [placesLoaded, setPlacesLoaded] = useState(false);
  const [allPlaces, setAllPlaces] = useState<Place[]>([]);
  // Last known count, so the places header has a number before the places request returns
  const [cachedCount, setCachedCount] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(PLACE_COUNT_KEY)) || 0;
    } catch {
      return 0;
    }
  });

  useEffect(() => {
    // Each section fills in as soon as its own request lands; one failing
    // (or slow) request shouldn't hold back or blank the others
    const onError = (err: unknown) => console.error('Failed to load home data:', err);
    placesApi.getPopularWeekend().then((v) => setFeaturedPlaces(v || [])).catch(onError);
    // Dev-only preview: `?demo=1` swaps in sample trips so every trip nudge can be seen without real data
    const demo = import.meta.env.DEV && new URLSearchParams(window.location.search).has('demo');
    groupsApi
      .getGroups()
      .then((v) => setActiveGroups(demo ? demoTrips() : v || []))
      .catch(onError)
      .finally(() => setGroupsLoaded(true));
    placesApi
      .getPlaces()
      .then((v) => {
        const places = v || [];
        setAllPlaces(places);
        if (places.length) {
          setCachedCount(places.length);
          try {
            localStorage.setItem(PLACE_COUNT_KEY, String(places.length));
          } catch {
            /* storage unavailable */
          }
        }
      })
      .catch(onError)
      .finally(() => setPlacesLoaded(true));
  }, []);

  const upcoming = useMemo(
    () => activeGroups.filter((g) => !isPastTrip(g) && g.status !== 'cancelled' && g.status !== 'completed'),
    [activeGroups]
  );
  const upcomingCount = upcoming.length;

  // Sample trips top up the board, the travellers row (where the intro's crew lands) and the "new trip"
  // pop-up while the site is new. The next-trip card, stats, place badges and phone bar stay on real trips.
  // Waits for both trips and places (samples are built from places), so samples never flash in ahead of
  // real trips and the intro's crew knows whether there's a travellers row to land on
  const tripsReady = groupsLoaded && placesLoaded;
  const boardGroups = useMemo(
    () => (tripsReady ? withSamples(activeGroups, allPlaces) : activeGroups),
    [tripsReady, activeGroups, allPlaces]
  );
  const boardUpcoming = useMemo(
    () => boardGroups.filter((g) => !isPastTrip(g) && g.status !== 'cancelled' && g.status !== 'completed'),
    [boardGroups]
  );

  const topPlaces: PlaceCardData[] = useMemo(() => (featuredPlaces.length > 0 ? featuredPlaces.slice(0, TOP_PLACES) : SEED_PLACES), [featuredPlaces]);
  const marqueeNames = useMemo(() => allPlaces.slice(0, 14).map((p) => p.name), [allPlaces]);
  // Decided once per visit, so the festive layer never flickers mid-page
  const [festive] = useState(() => isDiwaliSeason());

  return (
    <div className="flex flex-col w-full bg-sand min-h-screen">
      <Hero
        upcoming={boardUpcoming}
        places={allPlaces}
        groupsLoaded={groupsLoaded}
        tripsReady={tripsReady}
        placeCount={allPlaces.length || cachedCount}
        tripCount={upcomingCount}
        festive={festive}
      />
      {/* Trips are the USP: the live board, then how a trip works */}
      <ActiveGroups groups={activeGroups} boardGroups={boardGroups} places={allPlaces} loaded={groupsLoaded} festive={festive} />
      {/* This week's picks */}
      <TopPlaces places={topPlaces} trips={upcoming} />
      <NameMarquee names={marqueeNames} />
      {/* Nudges that keep a trip one tap away */}
      <TripActivityToast trips={boardUpcoming} places={allPlaces} />
      <TripNudgeBar trips={upcoming} />
    </div>
  );
};
