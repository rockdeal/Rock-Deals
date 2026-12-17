import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, ChevronLeft, ChevronRight, Layers, MapPin } from 'lucide-react';
import type { PropertyItem } from './PropertyCompareModal';

/**
 * Cinematic property selection — fanned hero carousel + Netflix-style rows.
 * Design language: dark stage, one category tag, clean name, one descriptor
 * line, single "Explore" CTA (model-selector restraint), Rock Deals
 * navy / orange / cream. Motion is transform/opacity only.
 */

interface NetflixSelectionProps {
  properties: PropertyItem[];
  daily: PropertyItem[];
  compareList: number[];
  onToggleCompare: (id: number) => void;
  onEnquire: (propertyTitle: string) => void;
  onExploreAll: () => void;
  onOpenOffPlan: () => void;
  onOpenNewLaunches: () => void;
}

const tagFor = (p: PropertyItem): string => {
  const t = `${p.title} ${p.type} ${p.developer}`.toLowerCase();
  if (/dorchester|missoni|franck muller|branded|armani|bulgari|ritz|four seasons/.test(t)) return 'Branded';
  if (p.category === 'Off-Plan') return 'Off-Plan';
  if (p.handover.toLowerCase().includes('ready')) return 'Ready';
  return p.category;
};

const shortName = (title: string) => title.split('|')[0].trim();

/* ---------------- Fanned hero carousel ---------------- */

const FanCarousel: React.FC<{
  items: PropertyItem[];
  onEnquire: (t: string) => void;
}> = ({ items, onEnquire }) => {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduceMotion = useReducedMotion();
  const touchX = useRef<number | null>(null);
  const count = items.length;

  const go = useCallback(
    (dir: number) => setIndex((i) => (i + dir + count) % count),
    [count],
  );

  useEffect(() => {
    if (paused || reduceMotion || count < 2) return;
    const id = window.setInterval(() => go(1), 5200);
    return () => window.clearInterval(id);
  }, [paused, reduceMotion, count, go, index]);

  const offsetOf = (i: number) => {
    let d = i - index;
    if (d > count / 2) d -= count;
    if (d < -count / 2) d += count;
    return d;
  };

  const active = items[index];

  return (
    <div
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div
        className="relative h-[430px] sm:h-[500px] lg:h-[560px] [perspective:1400px] touch-pan-y select-none"
        role="region"
        aria-roledescription="carousel"
        aria-label="Featured properties"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') go(1);
          if (e.key === 'ArrowLeft') go(-1);
        }}
        onTouchStart={(e) => { touchX.current = e.touches[0].clientX; setPaused(true); }}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(dx) > 48) go(dx < 0 ? 1 : -1);
          touchX.current = null;
          setPaused(false);
        }}
      >
        {items.map((p, i) => {
          const d = offsetOf(i);
          const abs = Math.abs(d);
          if (abs > 2) return null;
          const isActive = d === 0;
          return (
            <motion.article
              key={p.id}
              aria-hidden={!isActive}
              className="absolute left-1/2 top-1/2 w-[78vw] max-w-[340px] sm:max-w-[400px] lg:max-w-[440px] aspect-[4/5] sm:aspect-[5/6] rounded-[1.6rem] overflow-hidden bg-[#0d2f42] shadow-[0_40px_90px_rgba(0,0,0,0.55)] ring-1 ring-white/15 will-change-transform"
              initial={false}
              animate={{
                x: `calc(-50% + ${d * 62}%)`,
                y: '-50%',
                rotate: reduceMotion ? 0 : d * 7,
                scale: isActive ? 1 : abs === 1 ? 0.86 : 0.72,
                opacity: isActive ? 1 : abs === 1 ? 0.75 : 0.4,
                zIndex: 10 - abs,
                filter: isActive ? 'brightness(1)' : 'brightness(0.62)',
              }}
              transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 210, damping: 28, mass: 0.9 }}
              onClick={() => { if (!isActive) setIndex(i); }}
              style={{ cursor: isActive ? 'default' : 'pointer' }}
            >
              <img
                src={p.image}
                alt={shortName(p.title)}
                loading={abs <= 1 ? 'eager' : 'lazy'}
                referrerPolicy="no-referrer"
                draggable={false}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#04141f]/95 via-[#04141f]/25 to-transparent" />
              <div className="absolute left-5 top-5">
                <span className="rounded-full bg-[#faf3e2] px-3 py-1 text-[10px] font-black uppercase tracking-[0.22em] text-[#092634]">
                  {tagFor(p)}
                </span>
              </div>
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 text-left">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.25em] text-white/70">
                  <MapPin className="h-3.5 w-3.5 text-[#ff6e42]" /> {p.location}
                </p>
                <h3 className="mt-2 font-display text-2xl sm:text-3xl font-black leading-[1.05] text-white">
                  {shortName(p.title)}
                </h3>
                <p className="mt-1.5 text-sm font-light text-white/75 line-clamp-1">{p.type}</p>
                {isActive && (
                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                    <span className="font-display text-lg sm:text-xl font-black text-[#ff6e42]">{p.price}</span>
                    <span className="text-xs uppercase tracking-[0.18em] text-white/70">
                      {p.bedrooms} · {p.builtUpArea}
                    </span>
                  </div>
                )}
              </div>
            </motion.article>
          );
        })}
      </div>

      {/* Active descriptor + single CTA, model-selector style */}
      <div className="relative z-20 mx-auto -mt-2 max-w-2xl px-4 text-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={active.id}
            initial={reduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -10 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="text-base sm:text-lg font-light text-white/80">
              {active.developer}. {active.paymentPlan}. Handover {active.handover}.
            </p>
            <button
              type="button"
              onClick={() => onEnquire(active.title)}
              className="group mt-5 inline-flex min-h-[48px] items-center gap-3 rounded-full bg-white py-2 pl-7 pr-2 text-sm font-bold text-[#092634] shadow-[0_18px_40px_rgba(0,0,0,0.45)] transition-transform duration-300 hover:scale-[1.03] active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff6e42]"
            >
              Explore
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#092634] text-white transition-transform duration-300 group-hover:translate-x-0.5">
                <ArrowRight className="h-4 w-4" />
              </span>
            </button>
          </motion.div>
        </AnimatePresence>

        <div className="mt-7 flex items-center justify-center gap-5">
          <button
            type="button"
            aria-label="Previous property"
            onClick={() => go(-1)}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 text-white transition hover:border-[#ff6e42] hover:text-[#ff6e42] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff6e42]"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2" role="tablist" aria-label="Choose featured property">
            {items.map((p, i) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={shortName(p.title)}
                onClick={() => setIndex(i)}
                className={`h-1.5 rounded-full transition-all duration-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff6e42] ${
                  i === index ? 'w-9 bg-[#ff6e42]' : 'w-3 bg-white/30 hover:bg-white/60'
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            aria-label="Next property"
            onClick={() => go(1)}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 text-white transition hover:border-[#ff6e42] hover:text-[#ff6e42] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff6e42]"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- Netflix-style row ---------------- */

const PropertyRow: React.FC<{
  title: string;
  statement: string;
  items: PropertyItem[];
  compareList: number[];
  onToggleCompare: (id: number) => void;
  onEnquire: (t: string) => void;
}> = ({ title, statement, items, compareList, onToggleCompare, onEnquire }) => {
  const scroller = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  if (items.length === 0) return null;

  const scrollBy = (dir: number) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.82, behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  return (
    <div className="relative mt-14 sm:mt-20">
      <div className="flex items-end justify-between gap-6 px-4 sm:px-8 lg:px-16">
        <div>
          <h3 className="font-display text-2xl sm:text-4xl font-black tracking-tight text-white">{title}</h3>
          <p className="mt-1.5 text-sm font-light text-white/60">{statement}</p>
        </div>
        <div className="hidden sm:flex gap-2">
          <button
            type="button" aria-label={`Scroll ${title} back`} onClick={() => scrollBy(-1)}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 text-white transition hover:border-[#ff6e42] hover:text-[#ff6e42] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff6e42]"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button" aria-label={`Scroll ${title} forward`} onClick={() => scrollBy(1)}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 text-white transition hover:border-[#ff6e42] hover:text-[#ff6e42] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff6e42]"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="relative mt-6">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 sm:w-20 bg-gradient-to-r from-[#04141f] to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 sm:w-20 bg-gradient-to-l from-[#04141f] to-transparent" />
        <div
          ref={scroller}
          className="flex gap-4 sm:gap-5 overflow-x-auto no-scrollbar snap-x snap-mandatory px-4 sm:px-8 lg:px-16 pb-4 pt-2"
        >
          {items.map((p) => {
            const comparing = compareList.includes(p.id);
            return (
              <article
                key={p.id}
                className="group relative w-[76vw] max-w-[320px] sm:w-[340px] sm:max-w-none shrink-0 snap-start overflow-hidden rounded-3xl bg-[#0d2f42] ring-1 ring-white/10 transition-all duration-500 hover:-translate-y-2 hover:ring-[#ff6e42]/70 hover:shadow-[0_30px_60px_rgba(0,0,0,0.55)] focus-within:ring-[#ff6e42]/70"
              >
                <div className="relative aspect-[16/10] overflow-hidden">
                  <img
                    src={p.image}
                    alt={shortName(p.title)}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#04141f]/70 to-transparent" />
                  <span className="absolute left-4 top-4 rounded-full bg-[#faf3e2] px-2.5 py-1 text-[9px] font-black uppercase tracking-[0.22em] text-[#092634]">
                    {tagFor(p)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onToggleCompare(p.id)}
                    aria-pressed={comparing}
                    aria-label={comparing ? `Remove ${shortName(p.title)} from comparison` : `Compare ${shortName(p.title)}`}
                    className={`absolute right-4 top-4 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider backdrop-blur-md transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff6e42] ${
                      comparing ? 'bg-[#ff6e42] text-white' : 'bg-black/55 text-white/90 hover:bg-black/80'
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" /> {comparing ? 'Comparing' : 'Compare'}
                  </button>
                </div>
                <div className="p-5">
                  <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.25em] text-white/55">
                    <MapPin className="h-3 w-3 text-[#ff6e42]" /> {p.location}
                  </p>
                  <h4 className="mt-2 font-display text-xl font-black leading-tight text-white line-clamp-1">
                    {shortName(p.title)}
                  </h4>
                  <p className="mt-1 text-sm font-light text-white/65 line-clamp-1">{p.type}</p>
                  <div className="mt-4 flex items-baseline justify-between gap-3">
                    <span className="font-display text-lg font-black text-[#ff6e42]">{p.price}</span>
                    <span className="text-[11px] uppercase tracking-[0.15em] text-white/60">
                      {p.bedrooms} · {p.builtUpArea}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 text-[11px] uppercase tracking-[0.15em] text-white/55">
                    <span className="line-clamp-1">{p.paymentPlan}</span>
                    <span className="shrink-0 pl-3">{p.handover}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onEnquire(p.title)}
                    className="group/btn mt-4 inline-flex min-h-[44px] items-center gap-2.5 rounded-full border border-white/30 py-1.5 pl-5 pr-1.5 text-sm font-bold text-white transition hover:border-white hover:bg-white hover:text-[#092634] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff6e42]"
                  >
                    Explore
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#ff6e42] text-white transition-transform duration-300 group-hover/btn:translate-x-0.5">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ---------------- Section ---------------- */

export const NetflixSelection: React.FC<NetflixSelectionProps> = ({
  properties,
  daily,
  compareList,
  onToggleCompare,
  onEnquire,
  onExploreAll,
  onOpenOffPlan,
  onOpenNewLaunches,
}) => {
  const featured = useMemo(() => daily.slice(0, 7), [daily]);
  const rows = useMemo(
    () => [
      {
        title: "Today's Curation",
        statement: 'Nine units. Selected this morning. Gone tomorrow.',
        items: daily,
      },
      {
        title: 'Off-Plan Allocations',
        statement: 'Early positions, before the open market prices them.',
        items: properties.filter((p) => p.category === 'Off-Plan'),
      },
      {
        title: 'Branded Residences',
        statement: 'The premium is not the brand. It is the management.',
        items: properties.filter((p) => tagFor(p) === 'Branded'),
      },
      {
        title: 'Ready to Move',
        statement: 'Keys now. Income from day one.',
        items: properties.filter(
          (p) => p.handover.toLowerCase().includes('ready') || p.category === 'Ready to Move',
        ),
      },
      {
        title: 'Villas & Penthouses',
        statement: 'Scarcity is the thesis. The supply cannot be repeated.',
        items: properties.filter((p) => ['Luxury Villas', 'Penthouses', 'Townhouses'].includes(p.category)),
      },
    ],
    [properties, daily],
  );

  if (featured.length === 0) return null;

  return (
    <section
      id="selection"
      aria-label="Property selection"
      className="relative overflow-hidden bg-[#04141f] pb-20 pt-16 sm:pt-24"
    >
      {/* Cinematic backdrop: deep navy, one warm light source */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_45%_at_50%_18%,rgba(255,110,66,0.16),transparent_65%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_90%_60%_at_50%_0%,rgba(0,78,114,0.5),transparent_70%)]" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#ff6e42]/60 to-transparent" />
      </div>

      <div className="relative mx-auto max-w-4xl px-4 text-center">
        <p className="text-[11px] font-black uppercase tracking-[0.4em] text-[#ff6e42]">
          The Selection
        </p>
        <h2 className="mt-4 font-display text-4xl sm:text-6xl font-black leading-[1.02] tracking-tight text-white">
          Choose deliberately.
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-base sm:text-lg font-light text-white/70">
          Access is the advantage. We curate it daily — every unit checked against
          developer standing, payment structure, and exit.
        </p>
      </div>

      <div className="relative mt-6 sm:mt-10">
        <FanCarousel items={featured} onEnquire={onEnquire} />
      </div>

      <div className="relative">
        {rows.map((row) => (
          <PropertyRow
            key={row.title}
            title={row.title}
            statement={row.statement}
            items={row.items}
            compareList={compareList}
            onToggleCompare={onToggleCompare}
            onEnquire={onEnquire}
          />
        ))}
      </div>

      <div className="relative mt-16 flex flex-col items-center gap-5 px-4 text-center">
        <p className="font-display text-2xl sm:text-3xl font-black text-white">
          The file is open. Read it properly.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onExploreAll}
            className="group inline-flex min-h-[48px] items-center gap-3 rounded-full bg-white py-2 pl-7 pr-2 text-sm font-bold text-[#092634] transition-transform duration-300 hover:scale-[1.03] active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff6e42]"
          >
            View today&rsquo;s curation
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#ff6e42] text-white transition-transform duration-300 group-hover:translate-x-0.5">
              <ArrowRight className="h-4 w-4" />
            </span>
          </button>
          <button
            type="button"
            onClick={onOpenNewLaunches}
            className="inline-flex min-h-[48px] items-center rounded-full border border-white/30 px-7 text-sm font-bold text-white transition hover:border-[#ff6e42] hover:text-[#ff6e42] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff6e42]"
          >
            New launches
          </button>
          <button
            type="button"
            onClick={onOpenOffPlan}
            className="inline-flex min-h-[48px] items-center rounded-full border border-white/30 px-7 text-sm font-bold text-white transition hover:border-[#ff6e42] hover:text-[#ff6e42] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff6e42]"
          >
            Off-plan registry
          </button>
        </div>
        <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-white/45">
          Find <span className="text-[#ff6e42]">•</span> Invest <span className="text-[#ff6e42]">•</span> Grow
        </p>
      </div>
    </section>
  );
};
