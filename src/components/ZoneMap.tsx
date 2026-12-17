import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { ArrowRight, Compass } from 'lucide-react';
import { DUBAI_MAP_POSTER } from '../assets/dubaiMap';

/* Zone data — carried over unchanged from the existing Zone Explorer.
   ROI / price figures are the site's existing published numbers. */
type Zone = {
  id: string;
  name: string;
  tagline: string;
  areas: string[];
  yield: string;
  pricePerSqft: string;
  description: string;
  /** pin position on the stylised map, % of panel */
  pin: { x: number; y: number };
  /** label side so pills never collide */
  side: 'left' | 'right';
  lat: string;
  lng: string;
  waterfront: boolean;
};

const ZONES: Zone[] = [
  {
    id: 'palm-jumeirah', name: 'Palm Jumeirah', tagline: 'Iconic Waterfront Living',
    areas: ['The Fronds', 'The Crescent', 'Golden Mile', 'Atlantis', 'Palm Tower'],
    yield: '7.2%', pricePerSqft: '3,200 AED',
    description: 'Iconic waterfront living. Ultra-luxury villas and branded residences on the Arabian Gulf. Scarcity is the thesis; the supply cannot be repeated.',
    pin: { x: 66, y: 26 }, side: 'left', lat: '25.1124° N', lng: '55.1390° E', waterfront: true,
  },
  {
    id: 'marina', name: 'Dubai Marina', tagline: 'Riviera High-Rise Living',
    areas: ['Dubai Marina Promenade', 'JBR Beach', 'Bluewaters Island', 'Marsa Dubai'],
    yield: '7.8%', pricePerSqft: '2,100 AED',
    description: 'A vibrant waterfront community known for its high-rise towers, luxury yachts, and a bustling promenade with world-class dining and high rental demand.',
    pin: { x: 73, y: 35 }, side: 'right', lat: '25.0805° N', lng: '55.1403° E', waterfront: true,
  },
  {
    id: 'downtown', name: 'Downtown Dubai', tagline: 'The Center of Now',
    areas: ['Burj Khalifa', 'Dubai Mall', 'Opera District', 'Old Town', 'The Address'],
    yield: '6.5%', pricePerSqft: '2,800 AED',
    description: 'The prestigious epicenter of Dubai, home to the Burj Khalifa and Dubai Mall. Offers premium urban living with iconic skyline views and unmatched global prestige.',
    pin: { x: 83, y: 42 }, side: 'left', lat: '25.1951° N', lng: '55.2796° E', waterfront: false,
  },
  {
    id: 'business-bay', name: 'Business Bay', tagline: 'Metropolitan Canal Enclave',
    areas: ['Executive Towers', 'Bay Square', 'Marasi Drive', 'Canal Front Residences'],
    yield: '7.4%', pricePerSqft: '1,850 AED',
    description: "Dubai's central commercial and luxury residential artery running alongside the Dubai Water Canal, bordering Downtown with exceptional capital growth.",
    pin: { x: 84, y: 48 }, side: 'left', lat: '25.1880° N', lng: '55.2630° E', waterfront: true,
  },
  {
    id: 'creek-harbour', name: 'Creek Harbour', tagline: 'Future Waterfront Masterpiece',
    areas: ['Creek Island', 'The Island District', 'Creek Beach', 'Address Grand'],
    yield: '8.1%', pricePerSqft: '1,950 AED',
    description: 'A forward-looking waterfront master development by Emaar, offering modern luxury residences overlooking the Ras Al Khor sanctuary and Dubai skyline.',
    pin: { x: 93, y: 31 }, side: 'left', lat: '25.2050° N', lng: '55.3470° E', waterfront: true,
  },
  {
    id: 'hills-estate', name: 'Dubai Hills Estate', tagline: 'Green Heart of Dubai',
    areas: ['Sidra Villas', 'Maple', 'Park Heights', 'Golf Grove', 'Park Point'],
    yield: '6.8%', pricePerSqft: '1,650 AED',
    description: 'A master-planned family golf community centered around an 18-hole championship course, Dubai Hills Mall, and vast rolling green parks.',
    pin: { x: 76, y: 55 }, side: 'left', lat: '25.1100° N', lng: '55.2400° E', waterfront: false,
  },
  {
    id: 'arabian-ranches', name: 'Arabian Ranches', tagline: 'Premier Desert Oasis',
    areas: ['Ranches 1', 'Ranches 2', 'Ranches 3', 'Polo Club'],
    yield: '6.2%', pricePerSqft: '1,450 AED',
    description: "Dubai's benchmark gated villa community offering spacious family villas, world-class polo club, golf facilities, and tranquil suburban security.",
    pin: { x: 64, y: 64 }, side: 'right', lat: '25.0550° N', lng: '55.2700° E', waterfront: false,
  },
  {
    id: 'jumeirah-beach', name: 'Jumeirah Beach', tagline: 'Exclusive Coastal Strip',
    areas: ['La Mer', 'Pearl Jumeirah', 'Jumeirah Bay Island', 'Kite Beach'],
    yield: '7.0%', pricePerSqft: '2,400 AED',
    description: 'Prestigious low-rise coastal strip featuring private mansions, five-star resorts, and ultra-prime waterfront branded residences.',
    pin: { x: 57, y: 41 }, side: 'left', lat: '25.2200° N', lng: '55.2600° E', waterfront: true,
  },
  {
    id: 'bur-dubai', name: 'Bur Dubai', tagline: 'Heritage & Trade Corridor',
    areas: ['Al Mankhool', 'Al Karama', 'Oud Metha', 'Al Fahidi'],
    yield: '7.9%', pricePerSqft: '1,250 AED',
    description: 'A historic district known for diplomatic missions, cultural landmarks, high rental occupancy, and traditional trading proximity.',
    pin: { x: 89, y: 23 }, side: 'left', lat: '25.2630° N', lng: '55.2970° E', waterfront: false,
  },
  {
    id: 'deira', name: 'Deira & Waterfront', tagline: 'Historic Commercial Gateway',
    areas: ['Dubai Islands', 'Gold Souk District', 'Al Rigga', 'Deira Corniche'],
    yield: '8.5%', pricePerSqft: '1,100 AED',
    description: "Dubai's historic trading capital with new master developments at Dubai Islands, yielding some of the highest gross rental returns across the city.",
    pin: { x: 95, y: 15 }, side: 'left', lat: '25.2700° N', lng: '55.3200° E', waterfront: true,
  },
];

const EASE = [0.22, 1, 0.36, 1] as const;

export const ZoneExplorer = ({ onSearch }: { onSearch?: (filter: string) => void }) => {
  const [activeId, setActiveId] = useState(ZONES[0].id);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<'all' | 'highYield' | 'waterfront'>('all');
  const reduce = useReducedMotion();

  const active = ZONES.find((z) => z.id === activeId) ?? ZONES[0];
  const displayed = useMemo(
    () =>
      ZONES.filter((z) => {
        if (filterMode === 'highYield') return parseFloat(z.yield) >= 7.2;
        if (filterMode === 'waterfront') return z.waterfront;
        return true;
      }),
    [filterMode],
  );

  /* gentle pan/zoom toward the selected pin */
  const cam = reduce
    ? { scale: 1, x: '0%', y: '0%' }
    : {
        scale: 1.14,
        x: `${Math.max(-7, Math.min(7, (50 - active.pin.x) * 0.16))}%`,
        y: `${Math.max(-6, Math.min(6, (50 - active.pin.y) * 0.14))}%`,
      };

  const select = (id: string) => setActiveId(id);

  return (
    <div className="space-y-6">
      {/* filter + telemetry */}
      <div className="flex flex-col gap-4 border-b border-[#092634]/10 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="text-[10px] font-bold uppercase tracking-[0.35em] text-[#092634]/50">Filter by category</span>
          <div className="inline-flex rounded-full border border-[#092634]/12 bg-white/70 p-1 backdrop-blur" role="group" aria-label="Zone filter">
            {([
              ['all', `All zones (${ZONES.length})`],
              ['waterfront', 'Waterfront'],
              ['highYield', 'High yield ≥7.2%'],
            ] as const).map(([mode, label]) => (
              <button
                key={mode}
                onClick={() => setFilterMode(mode)}
                aria-pressed={filterMode === mode}
                className={`rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider transition-all duration-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff6e42] ${
                  filterMode === mode ? 'bg-[#092634] text-white shadow' : 'text-[#092634]/60 hover:text-[#092634]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="hidden items-center gap-3 font-mono text-[10px] tracking-wider text-[#092634]/50 md:flex" aria-live="polite">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
          <span>{active.name.toUpperCase()}</span>
          <span className="text-[#092634]/25">|</span>
          <span>{active.lat} • {active.lng}</span>
        </div>
      </div>

      {/* chips */}
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-none sm:mx-0 sm:px-0" role="group" aria-label="Select area">
        {ZONES.map((zone) => {
          const isActive = zone.id === activeId;
          return (
            <button
              key={zone.id}
              onClick={() => select(zone.id)}
              onMouseEnter={() => setHoverId(zone.id)}
              onMouseLeave={() => setHoverId(null)}
              aria-pressed={isActive}
              className={`flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider transition-all duration-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff6e42] ${
                isActive
                  ? 'border-[#d5001c] bg-[#d5001c] text-white shadow-[0_10px_28px_rgba(213,0,28,0.35)]'
                  : 'border-[#092634]/15 bg-white/80 text-[#092634]/70 backdrop-blur hover:border-[#092634]/40 hover:text-[#092634]'
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${isActive ? 'bg-white' : 'bg-[#d5001c]'}`} />
              {zone.name}
              <span className={`rounded px-1.5 py-0.5 font-mono text-[9px] ${isActive ? 'bg-black/25 text-white' : 'bg-emerald-500/10 text-emerald-700'}`}>
                {zone.yield}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-10">
        {/* map panel */}
        <motion.div
          initial={{ opacity: 0, y: reduce ? 0 : 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.9, ease: EASE }}
          className="relative mx-auto aspect-[857/1200] w-full max-w-[540px] overflow-hidden rounded-3xl border border-[#092634]/12 bg-white shadow-[0_30px_80px_rgba(9,38,52,0.16)] lg:col-span-5"
        >
          <motion.div
            className="absolute inset-0"
            animate={cam}
            transition={{ duration: reduce ? 0 : 0.85, ease: EASE }}
          >
            <img
              src={DUBAI_MAP_POSTER}
              alt="Dubai coastline map — Palm Jumeirah, Palm Jebel Ali and the Arabian Gulf shore"
              loading="lazy"
              decoding="async"
              draggable={false}
              className="absolute inset-0 h-full w-full select-none object-cover"
            />
            {/* pins */}
            {displayed.map((zone) => {
              const isActive = zone.id === activeId;
              const isHover = zone.id === hoverId;
              return (
                <button
                  key={zone.id}
                  onClick={() => select(zone.id)}
                  onMouseEnter={() => setHoverId(zone.id)}
                  onMouseLeave={() => setHoverId(null)}
                  onFocus={() => setHoverId(zone.id)}
                  onBlur={() => setHoverId(null)}
                  aria-pressed={isActive}
                  aria-label={`${zone.name}, ${zone.yield} net ROI`}
                  className="group absolute z-20 -translate-x-1/2 -translate-y-1/2 focus:outline-none"
                  style={{ left: `${zone.pin.x}%`, top: `${zone.pin.y}%` }}
                >
                  {isActive && !reduce && (
                    <motion.span
                      className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#d5001c]/60"
                      animate={{ scale: [0.55, 1.5], opacity: [0.8, 0] }}
                      transition={{ duration: 1.9, repeat: Infinity, ease: 'easeOut' }}
                    />
                  )}
                  <span
                    className={`relative flex items-center gap-2 whitespace-nowrap rounded-full border px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider backdrop-blur-md transition-all duration-500 group-focus-visible:ring-2 group-focus-visible:ring-[#ff6e42] sm:px-3.5 sm:py-2 sm:text-[11px] ${
                      zone.side === 'left' ? 'flex-row-reverse' : ''
                    } ${
                      isActive
                        ? 'scale-110 border-white bg-[#d5001c] text-white shadow-[0_14px_36px_rgba(213,0,28,0.45)]'
                        : isHover
                          ? 'scale-105 border-[#092634]/50 bg-white/95 text-[#092634] shadow-lg'
                          : 'border-white/50 bg-[#092634]/85 text-white shadow-md'
                    }`}
                  >
                    <span className={`h-2 w-2 shrink-0 rounded-full ${isActive ? 'bg-white' : 'bg-[#ff6e42]'}`} />
                    <span className={isActive ? '' : 'hidden sm:inline'}>{zone.name}</span>
                    <span className={`hidden font-mono text-[9px] sm:inline ${isActive ? 'text-white/90' : 'text-emerald-300'}`}>{zone.yield}</span>
                  </span>
                </button>
              );
            })}
          </motion.div>

          {/* compass */}
          <div className="absolute right-4 top-4 z-30 flex flex-col items-center gap-1 rounded-2xl border border-white/40 bg-white/55 px-2.5 py-2 text-[#092634] backdrop-blur-md">
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span className="text-[9px] font-black tracking-[0.25em]">N</span>
          </div>

          {/* legend */}
          <div className="absolute bottom-4 left-4 z-30 rounded-2xl border border-white/40 bg-[#092634]/80 px-4 py-3 text-white shadow-xl backdrop-blur-md">
            <p className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.3em]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#ff6e42]" /> Dubai — Investment Map
            </p>
            <p className="mt-1.5 flex items-center gap-4 text-[10px] text-white/65">
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[#ff6e42]" /> Zone</span>
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[#d5001c]" /> Active zone</span>
            </p>
            <div className="mt-2.5 flex items-center gap-2" aria-hidden="true">
              <span className="h-1 w-10 bg-white/80" /><span className="h-1 w-10 bg-white/35" />
              <span className="font-mono text-[9px] text-white/55">25.2048° N, 55.2708° E</span>
            </div>
          </div>

          <div className="absolute bottom-4 right-4 z-30 hidden rounded-full border border-white/40 bg-white/55 px-3 py-1.5 font-mono text-[9px] tracking-widest text-[#092634]/70 backdrop-blur-md sm:block" aria-live="polite">
            {active.lat}, {active.lng}
          </div>
        </motion.div>

        {/* intelligence report */}
        <div className="lg:col-span-7">
          <AnimatePresence mode="wait">
            <motion.article
              key={active.id}
              initial={{ opacity: 0, y: reduce ? 0 : 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reduce ? 0 : -10 }}
              transition={{ duration: 0.55, ease: EASE }}
              className="rounded-3xl border border-[#092634]/10 bg-white/75 p-6 shadow-[0_24px_60px_rgba(9,38,52,0.12)] backdrop-blur-xl sm:p-8"
            >
              <div className="flex items-center justify-between gap-4">
                <p className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.35em] text-[#092634]/55">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#d5001c]" /> Zone Intelligence Report
                </p>
                <span className="rounded-full border border-[#d5001c]/30 bg-[#d5001c]/5 px-3 py-1 font-mono text-[11px] font-bold text-[#d5001c]">
                  {active.yield} NET ROI
                </span>
              </div>

              <h3 className="mt-5 text-4xl font-black uppercase leading-[0.95] tracking-tight text-[#092634] sm:text-5xl">
                {active.name}
              </h3>
              <p className="mt-2 text-sm font-semibold uppercase tracking-[0.18em] text-[#ff6e42]">{active.tagline}</p>
              <p className="mt-4 text-[15px] font-light leading-relaxed text-[#092634]/70">{active.description}</p>

              <dl className="mt-7 grid grid-cols-3 divide-x divide-[#092634]/10 rounded-2xl border border-[#092634]/10 bg-[#faf6ec]/80 py-4 text-center">
                <div className="px-2">
                  <dt className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#092634]/45">Net ROI</dt>
                  <dd className="mt-1 text-xl font-black text-[#092634]">{active.yield}</dd>
                </div>
                <div className="px-2">
                  <dt className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#092634]/45">Price / sq ft</dt>
                  <dd className="mt-1 text-xl font-black text-[#092634]">{active.pricePerSqft.replace(' AED', '')}<span className="ml-1 text-[10px] font-bold text-[#092634]/45">AED</span></dd>
                </div>
                <div className="px-2">
                  <dt className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#092634]/45">Communities</dt>
                  <dd className="mt-1 text-xl font-black text-[#092634]">{active.areas.length}</dd>
                </div>
              </dl>

              <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.3em] text-[#092634]/45">Prime sub-communities</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {active.areas.map((sub) => (
                  <li key={sub} className="rounded-full border border-[#092634]/12 bg-white px-3 py-1.5 text-[11px] font-semibold text-[#092634]/75">
                    {sub}
                  </li>
                ))}
              </ul>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <button
                  onClick={() => onSearch?.(active.name)}
                  className="group flex flex-1 items-center justify-center gap-2 rounded-full bg-[#092634] px-6 py-3.5 text-[11px] font-black uppercase tracking-[0.2em] text-white transition-all duration-500 hover:bg-[#d5001c] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff6e42]"
                >
                  Explore {active.name}
                  <ArrowRight className="h-4 w-4 transition-transform duration-500 group-hover:translate-x-1" aria-hidden="true" />
                </button>
                <a
                  href={`https://wa.me/971529178630?text=${encodeURIComponent(`Hello Rock Deals, I would like the file on ${active.name}.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-1 items-center justify-center rounded-full border border-[#092634]/20 bg-white/70 px-6 py-3.5 text-[11px] font-black uppercase tracking-[0.2em] text-[#092634] backdrop-blur transition-all duration-500 hover:border-[#092634] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff6e42]"
                >
                  Request the file
                </a>
              </div>
              <p className="mt-5 font-mono text-[9px] tracking-widest text-[#092634]/40">
                {active.lat} • {active.lng} — FIGURES AS PUBLISHED. VERIFY BEFORE COMMITTING CAPITAL.
              </p>
            </motion.article>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};
