// Homepage motion, built on Motion (motion.dev):
//  - one entrance sequence for the hero copy, while the globe's dots gather;
//  - a magnetic "Start" button that leans towards the pointer;
//  - the globe spins faster and drifts as you scroll away from the hero;
//  - a section rail on wide screens: it follows you down the page, fills as you
//    read and marks the section you're in (each mark links to its section).
import { animate, scroll, stagger } from 'motion';
import { prefersReducedMotion } from './motion';
import { createGlobe } from './people-globe';

export function initHeroMotion() {
  const reduced = prefersReducedMotion();
  const hero = document.querySelector<HTMLElement>('.hero');
  const canvas = document.querySelector<HTMLCanvasElement>('[data-globe]');
  if (!hero) return;

  // Entrance: chip, headline, intro, button, links — one staggered spring.
  const parts = [...hero.querySelectorAll<HTMLElement>('.hero__intro > *, .hero__ways, .hero__more')];
  if (document.documentElement.classList.contains('hero-anim')) {
    animate(parts, { opacity: [0, 1], y: [28, 0], filter: ['blur(6px)', 'blur(0px)'] }, { delay: stagger(0.09, { startDelay: 0.05 }), type: 'spring', stiffness: 120, damping: 20 }).then(() =>
      parts.forEach((p) => p.style.removeProperty('filter')),
    );
    document.documentElement.classList.remove('hero-anim');
  }

  // The globe.
  const globe = canvas ? createGlobe(canvas, { reduced }) : null;
  if (canvas && !reduced) animate(canvas, { opacity: [0, 1], scale: [0.92, 1] }, { duration: 1.2, ease: [0.22, 1, 0.36, 1] });

  if (!reduced) {
    // Scrolling away from the hero: the globe spins up, rises and fades a little.
    scroll(
      (p: number) => {
        globe?.setScroll(p);
        const art = canvas?.parentElement;
        if (art) {
          art.style.transform = `translateY(${p * -60}px) scale(${1 - p * 0.12})`;
          art.style.opacity = String(1 - p * 0.55);
        }
      },
      { target: hero, offset: ['start start', 'end start'] },
    );

    // Magnetic button (mouse only).
    const btn = hero.querySelector<HTMLElement>('.hero-cta__start');
    if (btn && matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const zone = btn.parentElement!;
      zone.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        if (Math.abs(dx) > r.width || Math.abs(dy) > r.height * 1.6) return;
        animate(btn, { x: dx * 0.18, y: dy * 0.3 }, { type: 'spring', stiffness: 260, damping: 18 });
      });
      zone.addEventListener('pointerleave', () => animate(btn, { x: 0, y: 0 }, { type: 'spring', stiffness: 200, damping: 14 }));
    }
  }

  initSectionRail(reduced);
}

function initSectionRail(reduced: boolean) {
  const rail = document.querySelector<HTMLElement>('[data-srail]');
  if (!rail) return;
  const list = rail.querySelector('ol')!;
  const fill = rail.querySelector<HTMLElement>('.srail__fill')!;
  const sections = [...document.querySelectorAll<HTMLElement>('main section[id]')].filter((s) => !s.classList.contains('hero'));
  const items = sections.map((s) => {
    const label = (s.getAttribute('aria-label') || s.querySelector('h2')?.textContent || '').replace(/\s+/g, ' ').trim();
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = `#${s.id}`;
    a.innerHTML = '<span class="srail__dot" aria-hidden="true"></span>';
    const span = document.createElement('span');
    span.className = 'srail__label';
    span.textContent = label;
    a.append(span);
    li.append(a);
    list.append(li);
    return { s, a };
  });
  if (!items.length) return;

  // Only where there's a free margin to the right of the content.
  const fits = () => {
    const c = document.querySelector('.container')?.getBoundingClientRect();
    return !!c && innerWidth - c.right >= 120;
  };
  const hero = document.querySelector('.hero');
  const update = () => {
    const testing = hero?.getAttribute('data-quiz-state') !== 'start';
    rail.hidden = !fits() || testing;
  };
  update();
  addEventListener('resize', update);
  if (hero) new MutationObserver(update).observe(hero, { attributes: true, attributeFilter: ['data-quiz-state'] });

  // Show it once the hero is behind you.
  const heroIO = new IntersectionObserver(([e]) => rail.classList.toggle('is-on', !e.isIntersecting), { rootMargin: '-30% 0px 0px 0px' });
  if (hero) heroIO.observe(hero);

  // Current section: the one crossing the middle of the screen.
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        items.forEach(({ s, a }) => {
          const on = s === e.target;
          a.classList.toggle('is-current', on);
          if (on) a.setAttribute('aria-current', 'location');
          else a.removeAttribute('aria-current');
        });
      }
    },
    { rootMargin: '-50% 0px -50% 0px' },
  );
  items.forEach(({ s }) => io.observe(s));

  // Reading progress along the rail.
  scroll((p: number) => {
    fill.style.transform = `scaleY(${p})`;
  });
  if (!reduced) {
    const reveal = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      animate(list.querySelectorAll('li'), { opacity: [0, 1], x: [12, 0] }, { delay: stagger(0.05), duration: 0.4 });
      reveal.disconnect();
    });
    reveal.observe(items[0].s);
  }
}
