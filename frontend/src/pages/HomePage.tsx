import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { Search, ArrowRight, Users, Compass, Plus, Sparkles, ArrowUpRight } from 'lucide-react';
import { placesApi, groupsApi } from '../api/client';
import type { Place, Group } from '../types';
import { type PlaceCardData } from '../components/places/PlaceCard';
import { CategoryTiles } from '../components/home/CategoryTiles';
import { useLiveCount } from '../context/PresenceContext';
import { Reveal } from '../components/motion/Reveal';
import { SplitHeading } from '../components/motion/SplitHeading';
import { fallbackPhoto, optimizeImageUrl, photoSrc } from '../utils/images';
import { groupsForPlace, isPastTrip, travellerCount, withSamples } from '../utils/groups';
import { DepartureBoard } from '../components/groups/DepartureBoard';
import { TravellersProof } from '../components/home/TravellersProof';
import { HeroIntro } from '../components/home/HeroIntro';
import { INTRO_POP, useIntroOnce } from '../hooks/useIntroOnce';
import { TripActivityToast } from '../components/home/TripActivityToast';
import { TripNudgeBar } from '../components/home/TripNudgeBar';
import { demoTrips } from '../mock/demoTrips';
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

/* ════════════════════════════════════════
   TOP PLACES TILE — one of this week's five, ranked, in the hero's photo grid
   ════════════════════════════════════════ */
const RankChip: React.FC<{ i: number }> = ({ i }) => (
  <span className="inline-flex items-center justify-center shrink-0 h-[26px] px-2.5 rounded-full bg-accent text-white text-[11px] font-bold tabular-nums shadow-[0_6px_16px_-6px_rgba(224,86,31,0.8)]">
    {String(i + 1).padStart(2, '0')}
  </span>
);

const HeroPlaceTile: React.FC<{ place: PlaceCardData; rank: number; tripCount: number; big?: boolean }> = ({ place, rank, tripCount, big }) => {
  const fallback = fallbackPhoto(place.id);
  const src = optimizeImageUrl(place.image_url, big ? 1000 : 700) || fallback;
  return (
    <Link
      to={`/places/${place.id || place.slug}`}
      className="group relative block w-full h-full rounded-[28px] overflow-hidden bg-stone card-shadow-hover"
    >
      <img
        src={src}
        srcSet={place.image_url ? `${optimizeImageUrl(place.image_url, 600)} 600w, ${optimizeImageUrl(place.image_url, 1200)} 1200w` : undefined}
        sizes={big ? '(min-width: 1024px) 24vw, 48vw' : '(min-width: 1024px) 22vw, 45vw'}
        alt={place.name}
        referrerPolicy="no-referrer"
        loading={rank === 0 ? 'eager' : 'lazy'}
        fetchPriority={rank === 0 ? 'high' : undefined}
        decoding="async"
        onError={(e) => {
          const img = e.currentTarget;
          img.removeAttribute('srcset');
          if (!img.src.endsWith(fallback)) img.src = fallback;
        }}
        className="absolute inset-0 w-full h-full object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.07]"
      />
      <span className="absolute inset-0 bg-gradient-to-t from-night/75 via-night/0 to-night/15" />
      <span className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
        <RankChip i={rank} />
        {tripCount > 0 && (
          <span className="badge glass-dark !text-[11px] shrink-0">
            <Users className="w-3 h-3" /> {tripCount} {tripCount === 1 ? 'trip' : 'trips'}
          </span>
        )}
      </span>
      <span className="absolute left-4 right-4 bottom-4 flex items-end justify-between gap-2 text-sand">
        <span className={`font-display leading-tight drop-shadow line-clamp-2 ${big ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg'}`}>{place.name}</span>
        <span className="w-9 h-9 shrink-0 rounded-full glass-dark flex items-center justify-center lg:opacity-0 lg:translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
          <ArrowUpRight className="w-4 h-4" />
        </span>
      </span>
    </Link>
  );
};

/* Grid spots for the picks: #1 tall on the left with #4 under it, #2, #3 and #5 down the right.
   With fewer picks the tiles stretch, so the grid never has a hole. Written out in full for Tailwind. */
const TOP_PLACE_SPOTS: Record<number, string[]> = {
  1: ['col-span-2 row-span-6'],
  2: ['col-start-1 row-start-1 row-span-6', 'col-start-2 row-start-1 row-span-6'],
  3: ['col-start-1 row-start-1 row-span-6', 'col-start-2 row-start-1 row-span-3', 'col-start-2 row-start-4 row-span-3'],
  4: ['col-start-1 row-start-1 row-span-4', 'col-start-2 row-start-1 row-span-3', 'col-start-2 row-start-4 row-span-3', 'col-start-1 row-start-5 row-span-2'],
  5: [
    'col-start-1 row-start-1 row-span-4',
    'col-start-2 row-start-1 row-span-2',
    'col-start-2 row-start-3 row-span-2',
    'col-start-1 row-start-5 row-span-2',
    'col-start-2 row-start-5 row-span-2',
  ],
};

const TOP_CATEGORIES = 6;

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
  /** This week's five picks (seeds until the real ones load) */
  topPlaces: PlaceCardData[];
  /** Real upcoming trips, for the "N trips" badge on each pick */
  trips: Group[];
}> = ({ upcoming, places, groupsLoaded, tripsReady, placeCount, tripCount, festive, topPlaces, trips }) => {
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
      .map(([name]) => ({ name }));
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
  const picks = topPlaces.slice(0, 5);
  const spots = TOP_PLACE_SPOTS[picks.length] ?? [];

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

          {/* Categories as picture tiles, right under the search */}
          <CategoryTiles categories={topCategories} loading={!tripsReady} />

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

        {/* This week's top five, where they're seen without scrolling */}
        {picks.length > 0 && (
          <div className="lg:col-span-6 relative">
            {/* A real heading, so the picks read as their own section rather than a caption */}
            <div className="flex items-center justify-between gap-4 mb-4">
              <h2 className="flex items-center gap-3 font-display text-ink leading-none" style={{ fontSize: 'clamp(1.6rem, 2.6vw, 2.25rem)' }}>
                <span className="live-dot shrink-0" aria-hidden />
                <span>
                  Top places <span className="accent-word">this week</span>
                </span>
              </h2>
              <Link to="/explore" className="btn-ghost group shrink-0 !py-2 !px-4 !text-sm">
                See all <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
            {/* Restart the rise-in if the seeds are swapped for the real picks */}
            <div key={picks.map((p) => p.id).join('|')} className="grid grid-cols-2 grid-rows-6 gap-3 sm:gap-4 h-[420px] sm:h-[500px] lg:h-[540px]">
              {picks.map((place, i) => (
                <motion.div key={place.id} {...rise(i)} className={spots[i]}>
                  <HeroPlaceTile place={place} rank={i} big={i === 0} tripCount={groupsForPlace(trips, place.id).length} />
                </motion.div>
              ))}
            </div>
          </div>
        )}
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
        topPlaces={topPlaces}
        trips={upcoming}
      />
      {/* Trips are the USP: the live board, then how a trip works */}
      <ActiveGroups groups={activeGroups} boardGroups={boardGroups} places={allPlaces} loaded={groupsLoaded} festive={festive} />
      <NameMarquee names={marqueeNames} />
      {/* Nudges that keep a trip one tap away */}
      <TripActivityToast trips={boardUpcoming} places={allPlaces} />
      <TripNudgeBar trips={upcoming} />
    </div>
  );
};
