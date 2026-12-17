import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight, Bath, BedDouble, CalendarClock, ChevronLeft, ChevronRight,
  Layers, MapPin, Maximize, TrendingUp, X,
} from 'lucide-react';
import type { PropertyItem } from './PropertyCompareModal';

/**
 * The Selection v2 — light, quiet, Porsche-grade.
 * One focal element per viewport. Off-white canvas, black ink, one brand-red accent.
 * Fan = 5 featured. Three rows below; every property appears exactly once
 * in this section (featured excluded from rows, each row assigned by priority).
 * Explore opens a glass detail sheet in Rock Deals style.
 * Motion: transform/opacity only, 500–800ms, cubic-bezier(0.22,1,0.36,1).
 */

const EASE = [0.22, 1, 0.36, 1] as const;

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
  if (/dorchester|missoni|franck muller|branded|armani|bulgari|ritz|four seasons|kempinski/.test(t)) return 'Branded';
  if (p.handover.toLowerCase().includes('ready') || p.category === 'Ready to Move') return 'Ready';
  return 'Off-Plan';
};

const shortName = (title: string) => title.split('|')[0].trim();

/** Short, unbreakable payment label: "60/40", "Cash / Mortgage", "Post-handover". */
const shortPlan = (plan: string): string => {
  if (/1% monthly/i.test(plan)) return '1% monthly';
  if (/cash|mortgage|bank/i.test(plan)) return 'Cash / Mortgage';
  const ratio = plan.match(/\d+\s*\/\s*\d+/);
  if (ratio) return ratio[0].replace(/\s/g, '');
  if (/post/i.test(plan)) return 'Post-handover';
  if (/flexible/i.test(plan)) return 'Flexible terms';
  return plan.split(' ').slice(0, 2).join(' ');
};

/** Price on one line: "AED 45,000,000" -> "AED 45M" only when very long. */
const shortPrice = (price: string): string => {
  const num = Number(price.replace(/[^0-9]/g, ''));
  if (num >= 10_000_000) {
    const m = num / 1_000_000;
    return `AED ${Number.isInteger(m) ? m : m.toFixed(1)}M`;
  }
  return price;
};

const Tag: React.FC<{ children: React.ReactNode; light?: boolean }> = ({ children, light }) => (
  <span
    className={`inline-flex items-center rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] ${
      light
        ? 'bg-white/85 text-[#111111] backdrop-blur-md'
        : 'bg-[#111111]/[0.06] text-[#111111]/70'
    }`}
  >
    {children}
  </span>
);

const ExploreButton: React.FC<{
  onClick: () => void;
  label?: string;
  solid?: boolean;
}> = ({ onClick, label = 'Explore', solid }) => (
  <button
    type="button"
    onClick={onClick}
    className={`group inline-flex min-h-[46px] items-center gap-3 rounded-full py-1.5 pl-6 pr-1.5 text-sm font-semibold tracking-wide transition-all duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D5001C] focus-visible:ring-offset-2 active:scale-[0.98] ${
      solid
        ? 'bg-[#111111] text-white shadow-[0_16px_36px_rgba(17,17,17,0.28)] hover:shadow-[0_20px_44px_rgba(17,17,17,0.34)]'
        : 'border border-[#111111]/20 bg-white/70 text-[#111111] backdrop-blur-md hover:border-[#111111]/50'
    }`}
  >
    {label}
    <span
      className={`flex h-8 w-8 items-center justify-center rounded-full transition-transform duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 ${
        solid ? 'bg-[#D5001C] text-white' : 'bg-[#111111] text-white'
      }`}
    >
      <ArrowRight className="h-4 w-4" />
    </span>
  </button>
);

/* ---------------- Fanned featured stage (light) ---------------- */

const FanStage: React.FC<{
  items: PropertyItem[];
  onExplore: (p: PropertyItem) => void;
}> = ({ items, onExplore }) => {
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
    const id = window.setInterval(() => go(1), 6000);
    return () => window.clearInterval(id);
  }, [paused, reduceMotion, count, go, index]);

  const offsetOf = (i: number) => {
    let d = i - index;
    if (d > count / 2) d -= count;
    if (d < -count / 2) d += count;
    return d;
  };

  const active = items[index];
  if (!active) return null;

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div
        className="relative mx-auto h-[440px] max-w-6xl rounded-[2rem] [perspective:1600px] touch-pan-y select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D5001C] sm:h-[520px] lg:h-[580px]"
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
        {/* soft ground shadow / light pool */}
        <div className="pointer-events-none absolute left-1/2 top-[86%] h-24 w-[70%] -translate-x-1/2 rounded-[100%] bg-[#111111]/15 blur-3xl" />
        {items.map((p, i) => {
          const d = offsetOf(i);
          const abs = Math.abs(d);
          if (abs > 2) return null;
          const isActive = d === 0;
          return (
            <motion.article
              key={p.id}
              aria-hidden={!isActive}
              className="absolute left-1/2 top-1/2 aspect-[4/5] w-[80vw] max-w-[350px] overflow-hidden rounded-[1.75rem] bg-white shadow-[0_30px_70px_rgba(17,17,17,0.22)] ring-1 ring-[#111111]/10 will-change-transform sm:max-w-[410px] lg:max-w-[450px]"
              initial={false}
              animate={{
                x: `calc(-50% + ${d * 64}%)`,
                y: '-50%',
                rotate: reduceMotion ? 0 : d * 5,
                scale: isActive ? 1 : abs === 1 ? 0.87 : 0.74,
                opacity: isActive ? 1 : abs === 1 ? 0.82 : 0.45,
                zIndex: 10 - abs,
                filter: isActive ? 'saturate(1) brightness(1)' : 'saturate(0.82) brightness(0.94)',
              }}
              transition={reduceMotion ? { duration: 0 } : { duration: 0.8, ease: EASE }}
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
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/55 via-transparent to-transparent" />
              <div className="absolute left-5 top-5">
                <Tag light>{tagFor(p)}</Tag>
              </div>
              {/* Side cards: image + tag only. Centre card: glass caption. */}
              {isActive && (
                <div className="absolute inset-x-4 bottom-4 rounded-3xl border border-white/35 bg-white/75 p-5 shadow-[0_18px_44px_rgba(10,10,10,0.28)] backdrop-blur-xl sm:inset-x-5 sm:bottom-5 sm:p-6">
                  <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.28em] text-[#111111]/55">
                    <MapPin className="h-3.5 w-3.5 text-[#D5001C]" /> {p.location}
                  </p>
                  <h3 className="mt-2 font-display text-[1.65rem] font-semibold leading-[1.08] tracking-tight text-[#111111] sm:text-3xl">
                    {shortName(p.title)}
                  </h3>
                  <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                    <span className="whitespace-nowrap font-display text-xl font-semibold tracking-tight text-[#111111]">
                      {shortPrice(p.price)}
                    </span>
                    <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#111111]/55">
                      {p.bedrooms} · {p.builtUpArea}
                    </span>
                  </div>
                </div>
              )}
            </motion.article>
          );
        })}
      </div>

      <div className="relative z-20 mx-auto mt-2 max-w-2xl px-4 text-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={active.id}
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.55, ease: EASE }}
          >
            <p className="text-[15px] font-light leading-relaxed text-[#111111]/70 sm:text-base">
              {active.developer}. {active.paymentPlan}. Handover {active.handover}.
            </p>
            <div className="mt-5">
              <ExploreButton solid onClick={() => onExplore(active)} />
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="mt-8 flex items-center justify-center gap-6">
          <button
            type="button"
            aria-label="Previous property"
            onClick={() => go(-1)}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-[#111111]/15 bg-white/70 text-[#111111] backdrop-blur-md transition-all duration-500 hover:border-[#111111]/45 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D5001C]"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-1" aria-label="Choose featured property">
            {items.map((p, i) => (
              <button
                key={p.id}
                type="button"
                aria-current={i === index || undefined}
                aria-label={shortName(p.title)}
                onClick={() => setIndex(i)}
                className="flex h-11 items-center justify-center rounded-full px-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D5001C]"
              >
                <span
                  className={`h-1.5 rounded-full transition-all duration-700 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] ${
                    i === index ? 'w-10 bg-[#D5001C]' : 'w-3 bg-[#111111]/20 hover:bg-[#111111]/40'
                  }`}
                />
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-label="Next property"
            onClick={() => go(1)}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-[#111111]/15 bg-white/70 text-[#111111] backdrop-blur-md transition-all duration-500 hover:border-[#111111]/45 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D5001C]"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- Row (light, equal-height cards) ---------------- */

const PropertyRow: React.FC<{
  title: string;
  statement: string;
  items: PropertyItem[];
  compareList: number[];
  onToggleCompare: (id: number) => void;
  onExplore: (p: PropertyItem) => void;
}> = ({ title, statement, items, compareList, onToggleCompare, onExplore }) => {
  const scroller = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  if (items.length === 0) return null;

  const scrollBy = (dir: number) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  return (
    <motion.div
      className="relative mt-20 sm:mt-28"
      initial={reduceMotion ? false : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.8, ease: EASE }}
    >
      <div className="mx-auto flex max-w-[1440px] items-end justify-between gap-6 px-5 sm:px-10 lg:px-16">
        <div>
          <h3 className="font-display text-[1.7rem] font-semibold leading-none tracking-tight text-[#111111] sm:text-4xl">
            {title}
          </h3>
          <p className="mt-2.5 text-sm font-light text-[#111111]/60">{statement}</p>
        </div>
        <div className="hidden shrink-0 gap-2 sm:flex">
          <button
            type="button" aria-label={`Scroll ${title} back`} onClick={() => scrollBy(-1)}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-[#111111]/15 bg-white/70 text-[#111111] backdrop-blur-md transition-all duration-500 hover:border-[#111111]/45 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D5001C]"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button" aria-label={`Scroll ${title} forward`} onClick={() => scrollBy(1)}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-[#111111]/15 bg-white/70 text-[#111111] backdrop-blur-md transition-all duration-500 hover:border-[#111111]/45 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D5001C]"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="relative mx-auto mt-8 max-w-[1440px]">
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-[#F7F7F5] to-transparent sm:w-24" />
        <div
          ref={scroller}
          className="no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-pl-5 px-5 pb-6 pt-1 sm:scroll-pl-10 sm:px-10 lg:scroll-pl-16 lg:px-16"
        >
          {items.map((p) => {
            const comparing = compareList.includes(p.id);
            return (
              <article
                key={p.id}
                className="group flex w-[78vw] max-w-[320px] shrink-0 snap-start flex-col overflow-hidden rounded-[1.6rem] bg-white shadow-[0_14px_40px_rgba(17,17,17,0.10)] ring-1 ring-[#111111]/[0.07] transition-all duration-700 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 hover:shadow-[0_28px_60px_rgba(17,17,17,0.16)] focus-within:ring-2 focus-within:ring-[#D5001C]/70 sm:w-[340px] sm:max-w-none"
              >
                <div className="relative aspect-[16/10] shrink-0 overflow-hidden">
                  <img
                    src={p.image}
                    alt={shortName(p.title)}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-[900ms] [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                  />
                  <div className="absolute left-4 top-4">
                    <Tag light>{tagFor(p)}</Tag>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleCompare(p.id)}
                    aria-pressed={comparing}
                    aria-label={comparing ? `Remove ${shortName(p.title)} from comparison` : `Compare ${shortName(p.title)}`}
                    className={`absolute right-4 top-4 flex min-h-[44px] items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] backdrop-blur-md transition-all duration-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D5001C] ${
                      comparing
                        ? 'bg-[#D5001C] text-white'
                        : 'bg-white/80 text-[#111111]/80 hover:bg-white hover:text-[#111111]'
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" /> {comparing ? 'Comparing' : 'Compare'}
                  </button>
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.26em] text-[#111111]/50">
                    <MapPin className="h-3 w-3 shrink-0 text-[#D5001C]" />
                    <span className="truncate">{p.location}</span>
                  </p>
                  {/* 2-line title reserve keeps every card the same height */}
                  <h4 className="mt-2.5 line-clamp-2 min-h-[3.4rem] font-display text-[1.3rem] font-semibold leading-[1.15] tracking-tight text-[#111111]">
                    {shortName(p.title)}
                  </h4>
                  <p className="mt-1 truncate text-sm font-light text-[#111111]/60">{p.type}</p>

                  <div className="mt-5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <span className="whitespace-nowrap font-display text-[1.35rem] font-semibold tracking-tight text-[#111111]">
                      {shortPrice(p.price)}
                    </span>
                    <span className="whitespace-nowrap text-[11px] font-medium uppercase tracking-[0.14em] text-[#111111]/50">
                      {p.bedrooms} · {p.builtUpArea}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-[#111111]/[0.08] pt-4 text-[11px] font-medium uppercase tracking-[0.14em] text-[#111111]/55">
                    <span className="whitespace-nowrap">{shortPlan(p.paymentPlan)} plan</span>
                    <span className="whitespace-nowrap">{p.handover}</span>
                  </div>

                  <div className="mt-auto pt-6">
                    <ExploreButton onClick={() => onExplore(p)} />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
};

/* ---------------- Detail sheet (glass, Rock Deals style) ---------------- */

const DetailSheet: React.FC<{
  property: PropertyItem | null;
  comparing: boolean;
  onClose: () => void;
  onToggleCompare: (id: number) => void;
  onEnquire: (t: string) => void;
}> = ({ property: p, comparing, onClose, onToggleCompare, onEnquire }) => {
  const reduceMotion = useReducedMotion();
  const sheetRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!p) return;
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && sheetRef.current) {
        const focusables = sheetRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
      opener?.focus?.({ preventScroll: true });
    };
  }, [p, onClose]);

  const specs = p
    ? [
        { icon: BedDouble, label: 'Bedrooms', value: p.bedrooms },
        { icon: Bath, label: 'Bathrooms', value: p.bathrooms },
        { icon: Maximize, label: 'Built-up area', value: p.builtUpArea },
        { icon: TrendingUp, label: 'Price / sq.ft', value: p.pricePerSqFt },
        { icon: CalendarClock, label: 'Handover', value: p.handover },
        { icon: Layers, label: 'Payment plan', value: p.paymentPlan },
      ]
    : [];

  return (
    <AnimatePresence>
      {p && (
        <div
          className="fixed inset-0 z-[250] flex items-end justify-center p-0 sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`${shortName(p.title)} details`}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
            onClick={onClose}
            className="absolute inset-0 bg-[#0A0A0A]/55 backdrop-blur-md"
          />
          <motion.div
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 48, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 32, scale: 0.99 }}
            transition={{ duration: 0.65, ease: EASE }}
            ref={sheetRef}
            className="relative max-h-[92dvh] w-full max-w-4xl overflow-y-auto rounded-t-[2rem] border border-white/50 bg-[#FAFAF8]/90 shadow-[0_50px_120px_rgba(10,10,10,0.45)] backdrop-blur-2xl sm:rounded-[2rem]"
          >
            <div className="relative aspect-[16/9] overflow-hidden sm:aspect-[21/9]">
              <img
                src={p.image}
                alt={shortName(p.title)}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/45 via-transparent to-transparent" />
              <div className="absolute left-5 top-5 sm:left-7 sm:top-7">
                <Tag light>{tagFor(p)}</Tag>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Close details"
                className="absolute right-5 top-5 flex h-11 w-11 items-center justify-center rounded-full border border-white/40 bg-white/80 text-[#111111] backdrop-blur-md transition-all duration-500 hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D5001C] sm:right-7 sm:top-7"
              >
                <X className="h-5 w-5" />
              </button>
              <div className="absolute bottom-5 left-5 right-5 sm:bottom-7 sm:left-7">
                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.28em] text-white/85">
                  <MapPin className="h-3.5 w-3.5 text-[#D5001C]" /> {p.location}
                </p>
                <h3 className="mt-2 font-display text-3xl font-semibold leading-[1.05] tracking-tight text-white sm:text-[2.6rem]">
                  {shortName(p.title)}
                </h3>
              </div>
            </div>

            <div className="px-5 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-7 sm:px-9 sm:pb-[max(2.25rem,env(safe-area-inset-bottom))] sm:pt-9">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                <p className="whitespace-nowrap font-display text-[clamp(1.5rem,7vw,1.9rem)] font-semibold tracking-tight text-[#111111] sm:text-4xl">
                  {p.price}
                </p>
                <p className="text-sm font-light text-[#111111]/60">
                  {p.developer} · {p.type}
                </p>
              </div>

              <p className="mt-5 max-w-2xl text-[15px] font-light leading-relaxed text-[#111111]/75">
                Selected on evidence: developer standing, payment structure, and exit.
                Estimated return {p.estimatedROI}. Terms are stated as they are — confirm
                current availability before you commit.
              </p>

              <div className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-3xl bg-[#111111]/[0.08] ring-1 ring-[#111111]/[0.08] sm:grid-cols-3">
                {specs.map(({ icon: Icon, label, value }) => (
                  <div key={label} className="bg-white/80 px-5 py-5 backdrop-blur-md">
                    <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.22em] text-[#111111]/45">
                      <Icon className="h-3.5 w-3.5 text-[#D5001C]" /> {label}
                    </p>
                    <p className="mt-2 break-words text-[15px] font-semibold leading-snug text-[#111111]">
                      {value}
                    </p>
                  </div>
                ))}
              </div>

              {p.amenities.length > 0 && (
                <div className="mt-8">
                  <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#111111]/45">
                    In the file
                  </p>
                  <div className="mt-3.5 flex flex-wrap gap-2">
                    {p.amenities.map((a) => (
                      <span
                        key={a}
                        className="rounded-full border border-[#111111]/12 bg-white/70 px-3.5 py-1.5 text-[13px] font-light text-[#111111]/80 backdrop-blur-md"
                      >
                        {a}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-[#111111]/[0.08] pt-7">
                <ExploreButton
                  solid
                  label="Request the file"
                  onClick={() => { onClose(); onEnquire(p.title); }}
                />
                <button
                  type="button"
                  onClick={() => onToggleCompare(p.id)}
                  aria-pressed={comparing}
                  className={`inline-flex min-h-[46px] items-center gap-2 rounded-full border px-6 text-sm font-semibold transition-all duration-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D5001C] ${
                    comparing
                      ? 'border-[#D5001C] bg-[#D5001C]/10 text-[#111111]'
                      : 'border-[#111111]/20 bg-white/70 text-[#111111] backdrop-blur-md hover:border-[#111111]/50'
                  }`}
                >
                  <Layers className="h-4 w-4" /> {comparing ? 'In comparison' : 'Compare'}
                </button>
                <p className="ml-auto hidden text-[10px] font-bold uppercase tracking-[0.32em] text-[#111111]/40 sm:block">
                  Find <span className="text-[#D5001C]">•</span> Invest{' '}
                  <span className="text-[#D5001C]">•</span> Grow
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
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
  const reduceMotion = useReducedMotion();
  const [detail, setDetail] = useState<PropertyItem | null>(null);

  const { featured, rows } = useMemo(() => {
    const featured = daily.slice(0, 5);
    const used = new Set(featured.map((p) => p.id));
    const take = (pred: (p: PropertyItem) => boolean) => {
      const items = properties.filter((p) => !used.has(p.id) && pred(p));
      items.forEach((p) => used.add(p.id));
      return items;
    };
    // Priority assignment: each property lands in exactly one row.
    const branded = take((p) => tagFor(p) === 'Branded');
    const ready = take((p) => tagFor(p) === 'Ready');
    const offPlan = take(() => true);
    return {
      featured,
      rows: [
        {
          title: 'Branded Residences',
          statement: 'The premium is not the brand. It is the management.',
          items: branded,
        },
        {
          title: 'Ready to Move',
          statement: 'Keys now. Income from day one.',
          items: ready,
        },
        {
          title: 'Off-Plan Allocations',
          statement: 'Early positions, before the open market prices them.',
          items: offPlan,
        },
      ],
    };
  }, [properties, daily]);

  if (featured.length === 0) return null;

  return (
    <section
      id="selection"
      aria-label="Property selection"
      className="relative overflow-hidden bg-[#F7F7F5] pb-24 pt-20 sm:pt-28"
    >
      {/* Canvas light: one warm source, very quiet */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_65%_40%_at_50%_6%,rgba(213,0,28,0.10),transparent_65%)]" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#111111]/15 to-transparent" />
      </div>

      <motion.div
        className="relative mx-auto max-w-3xl px-5 text-center"
        initial={reduceMotion ? false : { opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 0.8, ease: EASE }}
      >
        <p className="text-[11px] font-bold uppercase tracking-[0.42em] text-[#D5001C]">
          The Selection
        </p>
        <h2 className="mt-5 font-display text-[2.6rem] font-semibold leading-[1.04] tracking-tight text-[#111111] sm:text-6xl">
          Choose deliberately.
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-base font-light leading-relaxed text-[#111111]/65 sm:text-lg">
          Access is the advantage. We curate it daily — five positions on stage,
          the rest in order. Nothing repeated.
        </p>
      </motion.div>

      <div className="relative mt-10 sm:mt-14">
        <FanStage items={featured} onExplore={setDetail} />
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
            onExplore={setDetail}
          />
        ))}
      </div>

      <motion.div
        className="relative mt-24 flex flex-col items-center gap-6 px-5 text-center"
        initial={reduceMotion ? false : { opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 0.8, ease: EASE }}
      >
        <p className="font-display text-2xl font-semibold tracking-tight text-[#111111] sm:text-3xl">
          The file is open. Read it properly.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <ExploreButton solid label="View today's curation" onClick={onExploreAll} />
          <button
            type="button"
            onClick={onOpenNewLaunches}
            className="inline-flex min-h-[46px] items-center rounded-full border border-[#111111]/20 bg-white/70 px-7 text-sm font-semibold text-[#111111] backdrop-blur-md transition-all duration-500 hover:border-[#111111]/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D5001C]"
          >
            New launches
          </button>
          <button
            type="button"
            onClick={onOpenOffPlan}
            className="inline-flex min-h-[46px] items-center rounded-full border border-[#111111]/20 bg-white/70 px-7 text-sm font-semibold text-[#111111] backdrop-blur-md transition-all duration-500 hover:border-[#111111]/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D5001C]"
          >
            Off-plan registry
          </button>
        </div>
        <p className="text-[10px] font-bold uppercase tracking-[0.36em] text-[#111111]/40">
          Find <span className="text-[#D5001C]">•</span> Invest{' '}
          <span className="text-[#D5001C]">•</span> Grow
        </p>
      </motion.div>

      <DetailSheet
        property={detail}
        comparing={detail ? compareList.includes(detail.id) : false}
        onClose={() => setDetail(null)}
        onToggleCompare={onToggleCompare}
        onEnquire={onEnquire}
      />
    </section>
  );
};
