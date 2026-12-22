// The floating heart travels with the page from top to bottom:
//  - at the top it sits in the hero, large;
//  - as the hero scrolls away it lifts off and shrinks onto a rail beside the
//    content (wide screens) or into the bottom corner (narrower screens);
//  - from there it rides the rail down as you read, landing at the bottom of the
//    page when you reach the end. The rail's fill shows how far you've read.
// The 3D scene (three.js) loads once the page is idle; until then a CSS glow
// stands in. Reduced motion: the heart stays still in the hero.
import { prefersReducedMotion } from './motion';
import type { Heart } from './heart3d';

const SIZE = 520; // CSS px of the canvas; smaller placements are scaled from this.

export function initFloatingOrb() {
  const slot = document.querySelector<HTMLElement>('[data-orb-slot]');
  const orb = document.querySelector<HTMLElement>('[data-orb]');
  const rail = document.querySelector<HTMLElement>('[data-orb-rail]');
  if (!slot || !orb || !rail) return;
  const canvas = orb.querySelector('canvas')!;
  const reduced = prefersReducedMotion();
  const header = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 72;

  let heart: Heart | null = null;
  let docked = 0;
  let spin = 0;
  let lastY = scrollY;
  let velocity = 0;
  let quality = 1;
  let visible = true;

  const smooth = (x: number) => x * x * (3 - 2 * x);
  const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

  function place() {
    const vw = innerWidth;
    const vh = innerHeight;
    const r = slot!.getBoundingClientRect();
    const inHero = r.width > 0;
    const max = Math.max(1, document.documentElement.scrollHeight - vh);
    const p = clamp(scrollY / max);
    // Where it docks: a rail in the right-hand margin when there is room for it,
    // otherwise the bottom corner.
    const cw = slot!.closest('.container')?.getBoundingClientRect().width ?? vw;
    const margin = (vw - cw) / 2;
    const railMode = vw > 900 && margin >= 104;
    const d = railMode ? 116 : vw > 600 ? 76 : 62;
    const top = header() + 20;
    const bottom = vh - 20;
    const dx = railMode ? vw - margin / 2 : vw - 14 - d / 2;
    const dy = railMode ? top + d / 2 + (bottom - top - d) * p : vh - 14 - d / 2;
    // Lift-off: starts when the hero artwork reaches the header, done 55% of its height later.
    const k = reduced ? 0 : inHero ? smooth(clamp((top - r.top) / (r.height * 0.55))) : 1;
    docked = k;
    const hx = r.left + r.width / 2;
    const hy = r.top + r.height / 2;
    const hs = Math.min(r.width, r.height) || d;
    const cx = hx + (dx - hx) * k;
    const cy = hy + (dy - hy) * k;
    const s = hs + (d - hs) * k;
    orb!.style.transform = `translate3d(${cx - s / 2}px, ${cy - s / 2}px, 0) scale(${s / SIZE})`;
    orb!.classList.toggle('is-docked', k > 0.98);
    // Hidden while the test is running (it has its own orbit), and for reduced motion once the hero is gone.
    const testing = slot!.closest<HTMLElement>('[data-quiz-state]')?.dataset.quizState !== 'start';
    orb!.classList.toggle('is-hidden', testing || (reduced && !inHero));
    if (testing) { rail!.classList.remove('is-on'); visible = false; return; }
    rail!.classList.toggle('is-on', railMode && k > 0.6);
    rail!.style.setProperty('--x', `${dx}px`);
    rail!.style.setProperty('--p', String(p));
    orb!.style.setProperty('--p', String(p));
    orb!.classList.toggle('is-corner', !railMode);
    // Out of view in the hero (scrolled way back up past it can't happen; but the
    // quiz may hide the hero artwork) – keep rendering only while it's on screen.
    visible = cy + s / 2 > 0 && cy - s / 2 < vh;
    const q = s > 200 ? 1 : 0.45;
    if (heart && q !== quality) heart.setQuality((quality = q));
  }

  let scheduled = false;
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      place();
      if (reduced) heart?.frame(0.6, 0, docked);
    });
  };
  addEventListener('scroll', () => {
    velocity += scrollY - lastY;
    lastY = scrollY;
    schedule();
  }, { passive: true });
  addEventListener('resize', schedule);
  new ResizeObserver(schedule).observe(document.body);
  const hero = slot.closest('[data-quiz-state]');
  if (hero) new MutationObserver(schedule).observe(hero, { attributes: true, attributeFilter: ['data-quiz-state'] });
  place();
  orb.classList.add('is-ready');

  if (!reduced && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    addEventListener('pointermove', (e) => heart?.setPointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1), { passive: true });
  }

  const start = () =>
    import('./heart3d').then(({ createHeart }) => {
      try {
        heart = createHeart(canvas, SIZE);
      } catch {
        return; // No WebGL: the CSS glow stays.
      }
      quality = 1;
      place();
      orb!.classList.add('is-live');
      if (reduced) return heart.frame(0.6, 0, docked);
      const t0 = performance.now();
      const loop = (now: number) => {
        requestAnimationFrame(loop);
        if (!visible || document.hidden) return;
        // Scrolling spins the heart; the spin eases out after you stop.
        spin += velocity * 0.0035;
        velocity *= 0.85;
        heart!.frame((now - t0) / 1000, spin, docked);
      };
      requestAnimationFrame(loop);
    });
  const idle = (cb: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(cb, { timeout: 2000 }) : setTimeout(cb, 800));
  if (document.readyState === 'complete') idle(start);
  else addEventListener('load', () => idle(start), { once: true });
}
