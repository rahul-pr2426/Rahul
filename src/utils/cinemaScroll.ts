import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export { gsap, ScrollTrigger };

let lenisInstance: Lenis | null = null;
let tickerFn: ((time: number) => void) | null = null;

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function initCinemaScroll(): Lenis | null {
  if (typeof window === 'undefined' || prefersReducedMotion()) return null;
  if (lenisInstance) return lenisInstance;

  const lenis = new Lenis({
    lerp: 0.085,
    smoothWheel: true,
    wheelMultiplier: 0.92,
    touchMultiplier: 1.1,
    prevent: (node) =>
      Boolean(
        node.closest(
          '[data-lenis-prevent], [role="dialog"], [role="menu"]'
        )
      ),
  });

  lenis.on('scroll', ScrollTrigger.update);

  const tick = (time: number) => {
    lenis.raf(time * 1000);
  };
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  lenisInstance = lenis;
  tickerFn = tick;
  return lenis;
}

export function destroyCinemaScroll(): void {
  if (tickerFn) {
    gsap.ticker.remove(tickerFn);
    tickerFn = null;
  }
  if (lenisInstance) {
    lenisInstance.destroy();
    lenisInstance = null;
  }
}

export function setCinemaScrollPaused(paused: boolean): void {
  if (!lenisInstance) return;
  if (paused) {
    lenisInstance.stop();
  } else {
    lenisInstance.start();
  }
}

export function smoothScrollTo(
  target: string | HTMLElement | number,
  options?: { immediate?: boolean; offset?: number }
): void {
  const immediate = options?.immediate ?? prefersReducedMotion();
  const offset = options?.offset ?? 0;

  const resolved =
    typeof target === 'string'
      ? document.getElementById(target.replace(/^#/, '')) || target
      : target;

  if (lenisInstance) {
    lenisInstance.scrollTo(resolved, {
      offset,
      immediate,
      duration: immediate ? 0 : 1.15,
    });
    return;
  }

  if (typeof resolved === 'number') {
    window.scrollTo({ top: resolved, behavior: immediate ? 'auto' : 'smooth' });
    return;
  }

  const el =
    typeof resolved === 'string'
      ? document.getElementById(resolved.replace(/^#/, ''))
      : resolved;
  if (el) {
    const top = el.getBoundingClientRect().top + window.scrollY + offset;
    window.scrollTo({ top: Math.max(0, top), behavior: immediate ? 'auto' : 'smooth' });
  }
}

export function refreshCinemaTriggers(): void {
  ScrollTrigger.refresh();
}
