import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { ArrowRight, Compass, Minus, Plus, RotateCcw } from 'lucide-react';
import { DUBAI_MAP_POSTER } from '../assets/dubaiMap';

/* Zone data — carried over unchanged from the existing Zone Explorer.
   ROI / price figures are the site's existing published numbers. */
type Zone = {
  id: string;
  name: string;
  /** short pin label so pills never clip or collide */
  short: string;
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
    id: 'palm-jumeirah', name: 'Palm Jumeirah', short: 'Palm', tagline: 'Iconic Waterfront Living',
    areas: ['The Fronds', 'The Crescent', 'Golden Mile', 'Atlantis', 'Palm Tower'],
    yield: '7.2%', pricePerSqft: '3,200 AED',
    description: 'Iconic waterfront living. Ultra-luxury villas and branded residences on the Arabian Gulf. Scarcity is the thesis; the supply cannot be repeated.',
    pin: { x: 66.5, y: 24 }, side: 'left', lat: '25.1124° N', lng: '55.1390° E', waterfront: true,
  },
  {
    id: 'marina', name: 'Dubai Marina', short: 'Marina', tagline: 'Riviera High-Rise Living',
    areas: ['Dubai Marina Promenade', 'JBR Beach', 'Bluewaters Island', 'Marsa Dubai'],
    yield: '7.8%', pricePerSqft: '2,100 AED',
    description: 'A vibrant waterfront community known for its high-rise towers, luxury yachts, and a bustling promenade with world-class dining and high rental demand.',
    pin: { x: 75.5, y: 35 }, side: 'right', lat: '25.0805° N', lng: '55.1403° E', waterfront: true,
  },
  {
    id: 'downtown', name: 'Downtown Dubai', short: 'Downtown', tagline: 'The Center of Now',
    areas: ['Burj Khalifa', 'Dubai Mall', 'Opera District', 'Old Town', 'The Address'],
    yield: '6.5%', pricePerSqft: '2,800 AED',
    description: 'The prestigious epicenter of Dubai, home to the Burj Khalifa and Dubai Mall. Offers premium urban living with iconic skyline views and unmatched global prestige.',
    pin: { x: 88, y: 38.5 }, side: 'left', lat: '25.1951° N', lng: '55.2796° E', waterfront: false,
  },
  {
    id: 'business-bay', name: 'Business Bay', short: 'Business Bay', tagline: 'Metropolitan Canal Enclave',
    areas: ['Executive Towers', 'Bay Square', 'Marasi Drive', 'Canal Front Residences'],
    yield: '7.4%', pricePerSqft: '1,850 AED',
    description: "Dubai's central commercial and luxury residential artery running alongside the Dubai Water Canal, bordering Downtown with exceptional capital growth.",
    pin: { x: 85.5, y: 45 }, side: 'left', lat: '25.1880° N', lng: '55.2630° E', waterfront: true,
  },
  {
    id: 'creek-harbour', name: 'Creek Harbour', short: 'Creek', tagline: 'Future Waterfront Masterpiece',
    areas: ['Creek Island', 'The Island District', 'Creek Beach', 'Address Grand'],
    yield: '8.1%', pricePerSqft: '1,950 AED',
    description: 'A forward-looking waterfront master development by Emaar, offering modern luxury residences overlooking the Ras Al Khor sanctuary and Dubai skyline.',
    pin: { x: 93, y: 22.5 }, side: 'left', lat: '25.2050° N', lng: '55.3470° E', waterfront: true,
  },
  {
    id: 'hills-estate', name: 'Dubai Hills Estate', short: 'Dubai Hills', tagline: 'Green Heart of Dubai',
    areas: ['Sidra Villas', 'Maple', 'Park Heights', 'Golf Grove', 'Park Point'],
    yield: '6.8%', pricePerSqft: '1,650 AED',
    description: 'A master-planned family golf community centered around an 18-hole championship course, Dubai Hills Mall, and vast rolling green parks.',
    pin: { x: 79, y: 52 }, side: 'left', lat: '25.1100° N', lng: '55.2400° E', waterfront: false,
  },
  {
    id: 'arabian-ranches', name: 'Arabian Ranches', short: 'Ranches', tagline: 'Premier Desert Oasis',
    areas: ['Ranches 1', 'Ranches 2', 'Ranches 3', 'Polo Club'],
    yield: '6.2%', pricePerSqft: '1,450 AED',
    description: "Dubai's benchmark gated villa community offering spacious family villas, world-class polo club, golf facilities, and tranquil suburban security.",
    pin: { x: 68, y: 62 }, side: 'right', lat: '25.0550° N', lng: '55.2700° E', waterfront: false,
  },
  {
    id: 'jumeirah-beach', name: 'Jumeirah Beach', short: 'Jumeirah', tagline: 'Exclusive Coastal Strip',
    areas: ['La Mer', 'Pearl Jumeirah', 'Jumeirah Bay Island', 'Kite Beach'],
    yield: '7.0%', pricePerSqft: '2,400 AED',
    description: 'Prestigious low-rise coastal strip featuring private mansions, five-star resorts, and ultra-prime waterfront branded residences.',
    pin: { x: 82, y: 28.5 }, side: 'left', lat: '25.2200° N', lng: '55.2600° E', waterfront: true,
  },
  {
    id: 'bur-dubai', name: 'Bur Dubai', short: 'Bur Dubai', tagline: 'Heritage & Trade Corridor',
    areas: ['Al Mankhool', 'Al Karama', 'Oud Metha', 'Al Fahidi'],
    yield: '7.9%', pricePerSqft: '1,250 AED',
    description: 'A historic district known for diplomatic missions, cultural landmarks, high rental occupancy, and traditional trading proximity.',
    pin: { x: 89, y: 15.5 }, side: 'left', lat: '25.2630° N', lng: '55.2970° E', waterfront: false,
  },
  {
    id: 'deira', name: 'Deira & Waterfront', short: 'Deira', tagline: 'Historic Commercial Gateway',
    areas: ['Dubai Islands', 'Gold Souk District', 'Al Rigga', 'Deira Corniche'],
    yield: '8.5%', pricePerSqft: '1,100 AED',
    description: "Dubai's historic trading capital with new master developments at Dubai Islands, yielding some of the highest gross rental returns across the city.",
    pin: { x: 94, y: 9 }, side: 'left', lat: '25.2700° N', lng: '55.3200° E', waterfront: true,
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


  /* ---- pan / zoom camera ---- */
  type Cam = { scale: number; x: number; y: number };
  const MIN_SCALE = 1;
  const MAX_SCALE = 3.5;
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [cam, setCam] = useState<Cam>({ scale: 1, x: 0, y: 0 });
  const camRef = useRef(cam);
  const [grabbing, setGrabbing] = useState(false);
  const [interacted, setInteracted] = useState(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ mode: 'pan' | 'pinch' | null; startX: number; startY: number; startCam: Cam; moved: number; pinchDist: number; pinchMid: { x: number; y: number } }>(
    { mode: null, startX: 0, startY: 0, startCam: { scale: 1, x: 0, y: 0 }, moved: 0, pinchDist: 0, pinchMid: { x: 0, y: 0 } },
  );
  const velocity = useRef({ x: 0, y: 0, t: 0, lastX: 0, lastY: 0 });
  const dragGuardUntil = useRef(0);
  const animRef = useRef<number>(0);
  const lastTap = useRef(0);

  const applyCam = useCallback((next: Cam) => {
    const el = viewportRef.current;
    const w = el?.clientWidth ?? 0;
    const h = el?.clientHeight ?? 0;
    const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, next.scale));
    const clamped: Cam = {
      scale,
      x: w ? Math.min(0, Math.max(w * (1 - scale), next.x)) : next.x,
      y: h ? Math.min(0, Math.max(h * (1 - scale), next.y)) : next.y,
    };
    camRef.current = clamped;
    setCam(clamped);
    return clamped;
  }, []);

  const animateCam = useCallback((target: Cam, duration = 850) => {
    cancelAnimationFrame(animRef.current);
    if (reduce || duration <= 0) { applyCam(target); return; }
    const from = { ...camRef.current };
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const e = 1 - Math.pow(1 - t, 4); /* easeOutQuart ~ Porsche curve */
      applyCam({
        scale: from.scale + (target.scale - from.scale) * e,
        x: from.x + (target.x - from.x) * e,
        y: from.y + (target.y - from.y) * e,
      });
      if (t < 1) animRef.current = requestAnimationFrame(tick);
    };
    animRef.current = requestAnimationFrame(tick);
  }, [applyCam, reduce]);

  const zoomAt = useCallback((cx: number, cy: number, factor: number, animate = false) => {
    const cur = camRef.current;
    const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, cur.scale * factor));
    const ratio = scale / cur.scale;
    const target: Cam = { scale, x: cx - (cx - cur.x) * ratio, y: cy - (cy - cur.y) * ratio };
    if (animate) animateCam(target, 550); else applyCam(target);
  }, [animateCam, applyCam]);

  const glideToZone = useCallback((zone: Zone) => {
    const el = viewportRef.current;
    if (!el) return;
    const w = el.clientWidth; const h = el.clientHeight;
    const scale = Math.max(camRef.current.scale, 1.55);
    animateCam({
      scale,
      x: w / 2 - (zone.pin.x / 100) * w * scale,
      y: h / 2 - (zone.pin.y / 100) * h * scale,
    });
  }, [animateCam]);

  const select = useCallback((id: string, glide = true) => {
    setActiveId(id);
    const zone = ZONES.find((z) => z.id === id);
    if (zone && glide) glideToZone(zone);
  }, [glideToZone]);

  const resetView = useCallback(() => animateCam({ scale: 1, x: 0, y: 0 }, 700), [animateCam]);

  /* wheel zoom toward cursor (non-passive so page doesn't scroll) */
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      cancelAnimationFrame(animRef.current);
      setInteracted(true);
      const rect = el.getBoundingClientRect();
      zoomAt(e.clientX - rect.left, e.clientY - rect.top, Math.exp(-e.deltaY * 0.0016));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoomAt]);

  useEffect(() => () => cancelAnimationFrame(animRef.current), []);

  const localPoint = (e: React.PointerEvent) => {
    const rect = viewportRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('[data-map-control]')) return;
    cancelAnimationFrame(animRef.current);
    viewportRef.current?.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, localPoint(e));
    const pts = [...pointers.current.values()];
    if (pts.length === 2) {
      gesture.current = {
        mode: 'pinch', startX: 0, startY: 0, startCam: { ...camRef.current }, moved: 10,
        pinchDist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y),
        pinchMid: { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 },
      };
    } else {
      const pt = localPoint(e);
      gesture.current = { mode: 'pan', startX: pt.x, startY: pt.y, startCam: { ...camRef.current }, moved: 0, pinchDist: 0, pinchMid: pt };
      velocity.current = { x: 0, y: 0, t: performance.now(), lastX: pt.x, lastY: pt.y };
    }
    setGrabbing(true);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    const pt = localPoint(e);
    pointers.current.set(e.pointerId, pt);
    const g = gesture.current;
    if (g.mode === 'pinch' && pointers.current.size === 2) {
      const pts = [...pointers.current.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      if (g.pinchDist > 0) {
        const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, g.startCam.scale * (dist / g.pinchDist)));
        const ratio = scale / g.startCam.scale;
        applyCam({
          scale,
          x: mid.x - (g.pinchMid.x - g.startCam.x) * ratio,
          y: mid.y - (g.pinchMid.y - g.startCam.y) * ratio,
        });
      }
      setInteracted(true);
      return;
    }
    if (g.mode === 'pan') {
      const dx = pt.x - g.startX; const dy = pt.y - g.startY;
      g.moved = Math.max(g.moved, Math.hypot(dx, dy));
      if (g.moved > 4) setInteracted(true);
      const now = performance.now();
      const dt = Math.max(1, now - velocity.current.t);
      velocity.current = {
        x: ((pt.x - velocity.current.lastX) / dt) * 16,
        y: ((pt.y - velocity.current.lastY) / dt) * 16,
        t: now, lastX: pt.x, lastY: pt.y,
      };
      applyCam({ scale: g.startCam.scale, x: g.startCam.x + dx, y: g.startCam.y + dy });
    }
  };

  const endPointer = (e: React.PointerEvent) => {
    const wasPinch = gesture.current.mode === 'pinch';
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 1) {
      /* pinch -> pan transition without jump */
      const pt = [...pointers.current.values()][0];
      gesture.current = { mode: 'pan', startX: pt.x, startY: pt.y, startCam: { ...camRef.current }, moved: 10, pinchDist: 0, pinchMid: pt };
      return;
    }
    if (pointers.current.size > 0) return;
    setGrabbing(false);
    const g = gesture.current;
    gesture.current.mode = null;
    if (g.moved > 6 || wasPinch) dragGuardUntil.current = performance.now() + 250;
    /* double-tap zoom / reset */
    if (g.moved <= 6 && e.type === 'pointerup') {
      const now = performance.now();
      if (now - lastTap.current < 320) {
        const pt = localPoint(e);
        if (camRef.current.scale > 1.6) resetView(); else zoomAt(pt.x, pt.y, 1.9, true);
        dragGuardUntil.current = now + 350;
        lastTap.current = 0;
        return;
      }
      lastTap.current = now;
    }
    /* inertia */
    if (!reduce && g.mode === 'pan' && g.moved > 6) {
      let vx = velocity.current.x; let vy = velocity.current.y;
      const step = () => {
        vx *= 0.94; vy *= 0.94;
        if (Math.hypot(vx, vy) < 0.4) return;
        const before = { ...camRef.current };
        const after = applyCam({ scale: before.scale, x: before.x + vx, y: before.y + vy });
        if (after.x === before.x) vx = 0;
        if (after.y === before.y) vy = 0;
        animRef.current = requestAnimationFrame(step);
      };
      animRef.current = requestAnimationFrame(step);
    }
  };

  const onMapKeyDown = (e: React.KeyboardEvent) => {
    const el = viewportRef.current; if (!el) return;
    const cx = el.clientWidth / 2; const cy = el.clientHeight / 2;
    if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomAt(cx, cy, 1.35, true); }
    else if (e.key === '-') { e.preventDefault(); zoomAt(cx, cy, 1 / 1.35, true); }
    else if (e.key === '0') { e.preventDefault(); resetView(); }
  };

  return (
    <div className="space-y-6">
      {/* filter + telemetry */}
      <div className="flex flex-col gap-4 border-b border-[#111111]/10 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="text-[10px] font-bold uppercase tracking-[0.35em] text-[#111111]/70">Filter by category</span>
          <div className="inline-flex rounded-full border border-[#111111]/12 bg-white/70 p-1 backdrop-blur" role="group" aria-label="Zone filter">
            {([
              ['all', `All zones (${ZONES.length})`],
              ['waterfront', 'Waterfront'],
              ['highYield', 'High yield ≥7.2%'],
            ] as const).map(([mode, label]) => (
              <button
                key={mode}
                onClick={() => setFilterMode(mode)}
                aria-pressed={filterMode === mode}
                className={`rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider transition-all duration-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D5001C] ${
                  filterMode === mode ? 'bg-[#111111] text-white shadow' : 'text-[#111111]/60 hover:text-[#111111]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="hidden items-center gap-3 font-mono text-[10px] tracking-wider text-[#111111]/70 md:flex" aria-live="polite">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#D5001C]" />
          <span>{active.name.toUpperCase()}</span>
          <span className="text-[#111111]/25">|</span>
          <span>{active.lat} • {active.lng}</span>
        </div>
      </div>

      {/* chips */}
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0 lg:flex-wrap lg:overflow-visible" role="group" aria-label="Select area">
        {ZONES.map((zone) => {
          const isActive = zone.id === activeId;
          return (
            <button
              key={zone.id}
              onClick={() => select(zone.id)}
              onMouseEnter={() => setHoverId(zone.id)}
              onMouseLeave={() => setHoverId(null)}
              aria-pressed={isActive}
              className={`flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider transition-all duration-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D5001C] ${
                isActive
                  ? 'border-[#d5001c] bg-[#d5001c] text-white shadow-[0_10px_28px_rgba(213,0,28,0.35)]'
                  : 'border-[#111111]/15 bg-white/80 text-[#111111]/70 backdrop-blur hover:border-[#111111]/40 hover:text-[#111111]'
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${isActive ? 'bg-white' : 'bg-[#d5001c]'}`} />
              {zone.name}
              <span className={`rounded px-1.5 py-0.5 font-mono text-[9px] ${isActive ? 'bg-black/25 text-white' : 'bg-[#F0F0EE] text-[#111111]'}`}>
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
          className="relative mx-auto aspect-[857/1200] w-full max-w-[540px] overflow-hidden rounded-3xl border border-[#111111]/12 bg-white shadow-[0_30px_80px_rgba(17,17,17,0.16)] lg:col-span-5"
        >
          <div
            ref={viewportRef}
            role="application"
            aria-label="Dubai investment map. Drag to explore, pinch or scroll to zoom."
            tabIndex={0}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endPointer}
            onPointerCancel={endPointer}
            onKeyDown={onMapKeyDown}
            className={`absolute inset-0 touch-none outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D5001C] ${grabbing ? 'cursor-grabbing' : 'cursor-grab'}`}
          >
          <div
            className="absolute inset-0 will-change-transform"
            style={{ transform: `translate3d(${cam.x}px, ${cam.y}px, 0) scale(${cam.scale})`, transformOrigin: '0 0' }}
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
                  onClick={() => { if (performance.now() < dragGuardUntil.current) return; select(zone.id); }}
                  onMouseEnter={() => setHoverId(zone.id)}
                  onMouseLeave={() => setHoverId(null)}
                  onFocus={() => setHoverId(zone.id)}
                  onBlur={() => setHoverId(null)}
                  aria-pressed={isActive}
                  aria-label={`${zone.name}, ${zone.yield} net ROI`}
                  className={`group absolute -translate-x-1/2 -translate-y-1/2 focus:outline-none ${isActive ? 'z-30' : 'z-20'}`}
                  style={{ left: `${zone.pin.x}%`, top: `${zone.pin.y}%` }}
                >
                  {isActive && !reduce && (
                    <motion.span
                      className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#d5001c]"
                      animate={{ scale: [0.55, 1.5], opacity: [0.8, 0] }}
                      transition={{ duration: 1.9, repeat: Infinity, ease: 'easeOut' }}
                    />
                  )}
                  <span
                    style={{ transform: `translateX(${zone.side === 'left' ? -86 : -14}%) scale(${1 / Math.sqrt(cam.scale)})` }}
                    className={`relative flex items-center gap-2 whitespace-nowrap rounded-full border px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider backdrop-blur-md transition-all duration-500 group-focus-visible:ring-2 group-focus-visible:ring-[#D5001C] sm:px-3.5 sm:py-2 sm:text-[11px] ${
                      zone.side === 'left' ? 'flex-row-reverse' : ''
                    } ${
                      isActive
                        ? 'scale-110 border-white bg-[#d5001c] text-white shadow-[0_14px_36px_rgba(213,0,28,0.45)]'
                        : isHover
                          ? 'scale-105 border-[#111111]/50 bg-white/95 text-[#111111] shadow-lg'
                          : 'border-white/50 bg-[#111111]/85 text-white shadow-md'
                    }`}
                  >
                    <span className={`h-2 w-2 shrink-0 rounded-full ${isActive ? 'bg-white' : 'bg-[#D5001C]'}`} />
                    <span className={isActive ? '' : 'hidden sm:inline'}>{zone.short}</span>
                    {isActive && <span className="hidden font-mono text-[9px] text-white/90 sm:inline">{zone.yield}</span>}
                  </span>
                </button>
              );
            })}
          </div>
          </div>

          {/* zoom controls */}
          <div data-map-control className="absolute bottom-24 right-4 z-30 flex flex-col overflow-hidden rounded-2xl border border-white/40 bg-white/60 shadow-lg backdrop-blur-md">
            <button type="button" data-map-control aria-label="Zoom in" onClick={() => { const el = viewportRef.current; if (el) zoomAt(el.clientWidth / 2, el.clientHeight / 2, 1.45, true); }} className="flex h-10 w-10 items-center justify-center text-[#111111] transition hover:bg-white/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D5001C]"><Plus className="h-4 w-4" aria-hidden="true" /></button>
            <button type="button" data-map-control aria-label="Zoom out" onClick={() => { const el = viewportRef.current; if (el) zoomAt(el.clientWidth / 2, el.clientHeight / 2, 1 / 1.45, true); }} className="flex h-10 w-10 items-center justify-center border-t border-[#111111]/10 text-[#111111] transition hover:bg-white/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D5001C]"><Minus className="h-4 w-4" aria-hidden="true" /></button>
            <button type="button" data-map-control aria-label="Reset map view" onClick={resetView} className="flex h-10 w-10 items-center justify-center border-t border-[#111111]/10 text-[#111111] transition hover:bg-white/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D5001C]"><RotateCcw className="h-4 w-4" aria-hidden="true" /></button>
          </div>

          {/* hint */}
          <div aria-hidden="true" className={`pointer-events-none absolute left-1/2 top-4 z-30 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/40 bg-[#111111]/75 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-white shadow-lg backdrop-blur-md transition-opacity duration-700 ${interacted ? 'opacity-0' : 'opacity-100'}`}>
            Drag to explore · Pinch to zoom
          </div>

          {/* compass */}
          <div className="absolute right-4 top-4 z-30 flex flex-col items-center gap-1 rounded-2xl border border-white/40 bg-white/55 px-2.5 py-2 text-[#111111] backdrop-blur-md">
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span className="text-[9px] font-black tracking-[0.25em]">N</span>
          </div>

          {/* legend */}
          <div className="absolute left-4 top-16 z-30 rounded-2xl border border-white/25 bg-[#111111]/80 px-4 py-3 text-white shadow-xl backdrop-blur-md">
            <p className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.3em]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#D5001C]" /> Dubai — Investment Map
            </p>
            <p className="mt-1.5 flex items-center gap-4 text-[10px] text-white/85">
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[#D5001C]" /> Zone</span>
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[#d5001c]" /> Active zone</span>
            </p>
          </div>

          <div className="absolute bottom-4 right-4 z-30 hidden rounded-full border border-white/40 bg-white/55 px-3 py-1.5 font-mono text-[9px] tracking-widest text-[#111111]/70 backdrop-blur-md sm:block" aria-live="polite">
            {active.lat}, {active.lng}
          </div>
        </motion.div>

        {/* intelligence report */}
        <div className="lg:col-span-7 lg:h-full">
          <AnimatePresence mode="wait">
            <motion.article
              key={active.id}
              initial={{ opacity: 0, y: reduce ? 0 : 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reduce ? 0 : -10 }}
              transition={{ duration: 0.55, ease: EASE }}
              className="flex h-full flex-col rounded-3xl border border-[#111111]/10 bg-white/75 p-6 shadow-[0_24px_60px_rgba(17,17,17,0.12)] backdrop-blur-xl sm:p-8"
            >
              <div className="flex items-center justify-between gap-4">
                <p className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.35em] text-[#111111]/55">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#d5001c]" /> Zone Intelligence Report
                </p>
                <span className="rounded-full border border-[#111111]/15 bg-[#F0F0EE] px-3 py-1 font-mono text-[11px] font-bold text-[#d5001c]">
                  {active.yield} NET ROI
                </span>
              </div>

              <h3 className="mt-5 text-4xl font-black uppercase leading-[0.95] tracking-tight text-[#111111] sm:text-5xl">
                {active.name}
              </h3>
              <p className="mt-2 text-sm font-semibold uppercase tracking-[0.18em] text-[#D5001C]">{active.tagline}</p>
              <p className="mt-4 text-[15px] font-light leading-relaxed text-[#111111]/70">{active.description}</p>

              <dl className="mt-7 grid grid-cols-3 divide-x divide-[#111111]/10 rounded-2xl border border-[#111111]/10 bg-[#F5F5F4]/80 py-4 text-center">
                <div className="px-2">
                  <dt className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#111111]/65">Net ROI</dt>
                  <dd className="mt-1 text-xl font-black text-[#111111]">{active.yield}</dd>
                </div>
                <div className="px-2">
                  <dt className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#111111]/65">Price / sq ft</dt>
                  <dd className="mt-1 text-xl font-black text-[#111111]">{active.pricePerSqft.replace(' AED', '')}<span className="ml-1 text-[10px] font-bold text-[#111111]/65">AED</span></dd>
                </div>
                <div className="px-2">
                  <dt className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#111111]/65">Communities</dt>
                  <dd className="mt-1 text-xl font-black text-[#111111]">{active.areas.length}</dd>
                </div>
              </dl>

              <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.3em] text-[#111111]/65">Prime sub-communities</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {active.areas.map((sub) => (
                  <li key={sub} className="rounded-full border border-[#111111]/12 bg-white px-3 py-1.5 text-[11px] font-semibold text-[#111111]/75">
                    {sub}
                  </li>
                ))}
              </ul>

              <div className="mt-auto flex flex-col gap-3 pt-8 sm:flex-row">
                <button
                  onClick={() => onSearch?.(active.name)}
                  className="group flex flex-1 items-center justify-center gap-2 rounded-full bg-[#111111] px-6 py-3.5 text-[11px] font-black uppercase tracking-[0.12em] text-white transition-all duration-500 hover:bg-[#d5001c] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D5001C]"
                >
                  Explore {active.name}
                  <ArrowRight className="h-4 w-4 transition-transform duration-500 group-hover:translate-x-1" aria-hidden="true" />
                </button>
                <a
                  href={`https://wa.me/971529178630?text=${encodeURIComponent(`Hello Rock Deals, I would like the file on ${active.name}.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-1 items-center justify-center rounded-full border border-[#111111]/20 bg-white/70 px-6 py-3.5 text-[11px] font-black uppercase tracking-[0.12em] text-[#111111] backdrop-blur transition-all duration-500 hover:border-[#111111] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D5001C]"
                >
                  Request the file
                </a>
              </div>
              <p className="mt-5 font-mono text-[9px] tracking-widest text-[#111111]/65">
                {active.lat} • {active.lng} — FIGURES AS PUBLISHED. VERIFY BEFORE COMMITTING CAPITAL.
              </p>
            </motion.article>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};
