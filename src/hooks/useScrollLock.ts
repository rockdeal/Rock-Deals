import { useEffect } from 'react';

/**
 * Reference-counted background scroll lock for overlays (menu, modals, sheets).
 *
 * iOS Safari ignores `overflow: hidden` on body alone, so the first lock
 * pins the body with `position: fixed` at the current scroll offset and
 * restores the exact scroll position when the last overlay closes.
 * Nested/overlapping overlays share one lock via the counter.
 */
let lockCount = 0;
let savedScrollY = 0;
let savedStyles: {
  htmlOverflow: string;
  htmlOverscroll: string;
  bodyPosition: string;
  bodyTop: string;
  bodyLeft: string;
  bodyRight: string;
  bodyWidth: string;
  bodyOverflow: string;
  bodyOverscroll: string;
} | null = null;

const LOCK_CLASS = 'rd-scroll-locked';

function lockScroll() {
  if (typeof document === 'undefined') return;
  lockCount += 1;
  if (lockCount > 1) return;

  const html = document.documentElement;
  const body = document.body;
  savedScrollY = window.scrollY || window.pageYOffset || 0;
  savedStyles = {
    htmlOverflow: html.style.overflow,
    htmlOverscroll: html.style.overscrollBehavior,
    bodyPosition: body.style.position,
    bodyTop: body.style.top,
    bodyLeft: body.style.left,
    bodyRight: body.style.right,
    bodyWidth: body.style.width,
    bodyOverflow: body.style.overflow,
    bodyOverscroll: body.style.overscrollBehavior,
  };

  html.classList.add(LOCK_CLASS);
  body.classList.add(LOCK_CLASS);
  html.style.overflow = 'hidden';
  html.style.overscrollBehavior = 'none';
  body.style.position = 'fixed';
  body.style.top = `-${savedScrollY}px`;
  body.style.left = '0';
  body.style.right = '0';
  body.style.width = '100%';
  body.style.overflow = 'hidden';
  body.style.overscrollBehavior = 'none';
}

function unlockScroll() {
  if (typeof document === 'undefined') return;
  lockCount = Math.max(0, lockCount - 1);
  if (lockCount > 0 || !savedStyles) return;

  const html = document.documentElement;
  const body = document.body;
  html.classList.remove(LOCK_CLASS);
  body.classList.remove(LOCK_CLASS);
  html.style.overflow = savedStyles.htmlOverflow;
  html.style.overscrollBehavior = savedStyles.htmlOverscroll;
  body.style.position = savedStyles.bodyPosition;
  body.style.top = savedStyles.bodyTop;
  body.style.left = savedStyles.bodyLeft;
  body.style.right = savedStyles.bodyRight;
  body.style.width = savedStyles.bodyWidth;
  body.style.overflow = savedStyles.bodyOverflow;
  body.style.overscrollBehavior = savedStyles.bodyOverscroll;
  savedStyles = null;

  // Restore the exact position the page was at when the overlay opened.
  // `behavior: 'instant'` avoids the global smooth-scroll animating the jump.
  window.scrollTo({ top: savedScrollY, left: 0, behavior: 'instant' as ScrollBehavior });
}

export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    lockScroll();
    return unlockScroll;
  }, [active]);
}
