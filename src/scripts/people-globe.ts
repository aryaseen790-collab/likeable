// The homepage hero object: a slowly turning globe made of hundreds of dots, one
// per "person", coloured by the nine likeability dimensions (each dimension owns
// a slice of the globe). It answers the visitor:
//  - move the pointer near it and the nearest people lean towards you and light up;
//  - drag (or swipe sideways) to spin it;
//  - click or tap to send a ripple across it, like a first impression spreading.
// On load the dots fly in from scattered positions and gather into the globe.
// Plain 2D canvas (no WebGL): crisp, light, and it pauses when off screen.
// Same palette as the quiz's orbit (scripts/orbit.ts), copied so this file doesn't pull in three.js.
const DIMENSION_COLORS = ['#22b8e6', '#4f73ff', '#f5b301', '#ec4899', '#8b5cf6', '#10b981', '#3b82f6', '#f76a0c', '#d946ef'];

type Dot = { x: number; y: number; z: number; c: number; sx: number; sy: number; sz: number; delay: number; ox: number; oy: number; glow: number };
type Ripple = { x: number; y: number; t: number };

export type Globe = { setScroll(p: number): void; destroy(): void };

export function createGlobe(canvas: HTMLCanvasElement, { reduced = false } = {}): Globe {
  const ctx = canvas.getContext('2d')!;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const N = coarse ? 340 : 560;
  const rgb = DIMENSION_COLORS.map((h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);

  // Fibonacci sphere: evenly spread points. Colour by longitude slice, softly
  // jittered so the slices read as regions rather than hard stripes.
  const dots: Dot[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const a = golden * i;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const lon = (Math.atan2(z, x) + Math.PI) / (Math.PI * 2);
    const c = Math.floor((lon * 9 + (Math.random() - 0.5) * 0.7 + 9) % 9);
    // Where it flies in from: scattered well outside the globe.
    // (kept inside the canvas: its edge is ~1.39 globe radii from the centre)
    const s = 1.05 + Math.random() * 0.3;
    const sa = Math.random() * Math.PI * 2;
    const sb = Math.acos(Math.random() * 2 - 1);
    dots.push({ x, y, z, c, sx: Math.sin(sb) * Math.cos(sa) * s, sy: Math.cos(sb) * s, sz: Math.sin(sb) * Math.sin(sa) * s, delay: Math.random() * 0.55, ox: 0, oy: 0, glow: 0 });
  }

  let w = 0;
  let h = 0;
  let dpr = 1;
  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = rect.width;
    h = rect.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  // Interaction state.
  let rotY = 0.6;
  let velY = 0;
  let tiltX = -0.38;
  let px = -1e4;
  let py = -1e4;
  let hover = 0; // eased 0..1 while the pointer is over the canvas
  let pointerIn = false;
  let dragging = false;
  let lastX = 0;
  let lastMove = 0;
  let downX = 0;
  let downY = 0;
  let scrollP = 0;
  const ripples: Ripple[] = [];

  const local = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const onMove = (e: PointerEvent) => {
    [px, py] = local(e);
    pointerIn = true;
    if (dragging) {
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      velY = dx * 0.006;
      rotY += velY;
    }
    lastMove = performance.now();
  };
  const onDown = (e: PointerEvent) => {
    dragging = true;
    lastX = downX = e.clientX;
    downY = e.clientY;
    [px, py] = local(e);
    pointerIn = true;
    if (e.pointerType === 'mouse') canvas.setPointerCapture(e.pointerId);
  };
  const onUp = (e: PointerEvent) => {
    if (dragging && Math.hypot(e.clientX - downX, e.clientY - downY) < 8 && !reduced) {
      const [x, y] = local(e);
      ripples.push({ x, y, t: performance.now() });
      if (ripples.length > 4) ripples.shift();
    }
    dragging = false;
    if (e.pointerType !== 'mouse') pointerIn = false;
  };
  const onLeave = () => {
    pointerIn = false;
    dragging = false;
  };
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onLeave);
  canvas.addEventListener('pointerleave', onLeave);

  const dark = () => document.documentElement.dataset.theme === 'dark';
  const t0 = performance.now();
  let raf = 0;
  let onScreen = true;
  const io = new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting;
    if (onScreen && !raf) raf = requestAnimationFrame(frame);
  });
  io.observe(canvas);

  const ease = (x: number) => 1 - Math.pow(1 - x, 3);

  function frame(now: number) {
    raf = 0;
    if (!onScreen || document.hidden) return;
    const t = (now - t0) / 1000;
    const isDark = dark();

    // Spin: slow drift, drag inertia, a little extra while scrolling away.
    if (!dragging) {
      velY *= 0.94;
      rotY += velY + (reduced ? 0 : 0.0022 + scrollP * 0.01);
    }
    // When the pointer isn't on it, an invisible "visitor" wanders slowly around
    // the globe so it never looks static (and hints that it reacts).
    const idle = !pointerIn || now - lastMove > 2600;
    const R = Math.min(w, h) * 0.36;
    const cx = w / 2;
    const cy = h / 2;
    const ax = idle ? cx + Math.cos(t * 0.45) * R * 0.75 : px;
    const ay = idle ? cy + Math.sin(t * 0.7) * R * 0.55 : py;
    hover += ((idle ? (reduced ? 0 : 0.45) : 1) - hover) * 0.08;
    const tilt = tiltX + (pointerIn && !idle ? ((py - cy) / h) * 0.25 : 0);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // A quiet glow behind the globe.
    const g = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 1.35);
    g.addColorStop(0, isDark ? 'rgba(124,77,255,0.28)' : 'rgba(124,77,255,0.14)');
    g.addColorStop(1, 'rgba(124,77,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    const cosX = Math.cos(tilt);
    const sinX = Math.sin(tilt);
    const focal = 3.2;
    const intro = reduced ? 1 : t / 1.9;
    const reach = R * 0.62;

    // Project, then draw back-facing dots first.
    const back: number[] = [];
    const front: number[] = [];
    const P = projected;
    for (let i = 0; i < N; i++) {
      const d = dots[i];
      const k = ease(Math.min(1, Math.max(0, (intro - d.delay) / (1 - d.delay * 0.6))));
      // Fly-in from the scattered start towards the sphere.
      let x = d.sx + (d.x - d.sx) * k;
      let y = d.sy + (d.y - d.sy) * k;
      let z = d.sz + (d.z - d.sz) * k;
      // Rotate (Y then X).
      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;
      const y1 = y * cosX - z1 * sinX;
      const z2 = y * sinX + z1 * cosX;
      x = x1;
      y = y1;
      z = z2;
      const scale = focal / (focal - z);
      let sx = cx + x * R * scale;
      let sy = cy + y * R * scale;
      // People lean towards the visitor (front half only), with a springy ease.
      let tx = 0;
      let ty = 0;
      let glow = 0;
      if (z > -0.2) {
        const dx = ax - sx;
        const dy = ay - sy;
        const dist = Math.hypot(dx, dy);
        const f = Math.exp(-((dist / reach) ** 2)) * hover * Math.min(1, z + 0.6);
        tx = dx * f * 0.32;
        ty = dy * f * 0.32;
        glow = f;
      }
      // Ripples push dots outward from where you clicked.
      for (const rp of ripples) {
        const age = (now - rp.t) / 1000;
        const dx = sx - rp.x;
        const dy = sy - rp.y;
        const dist = Math.hypot(dx, dy) || 1;
        const wave = Math.exp(-(((dist - age * R * 1.6) / (R * 0.18)) ** 2)) * Math.max(0, 1 - age / 1.6);
        tx += (dx / dist) * wave * R * 0.12;
        ty += (dy / dist) * wave * R * 0.12;
        glow = Math.max(glow, wave * 0.8);
      }
      d.ox += (tx - d.ox) * 0.14;
      d.oy += (ty - d.oy) * 0.14;
      d.glow += (glow - d.glow) * 0.14;
      sx += d.ox;
      sy += d.oy;
      P[i * 4] = sx;
      P[i * 4 + 1] = sy;
      P[i * 4 + 2] = z;
      P[i * 4 + 3] = scale;
      (z < 0 ? back : front).push(i);
    }
    while (ripples.length && now - ripples[0].t > 1700) ripples.shift();

    ctx.globalCompositeOperation = isDark ? 'lighter' : 'source-over';
    for (const list of [back, front]) {
      for (const i of list) {
        const d = dots[i];
        const z = P[i * 4 + 2];
        const s = P[i * 4 + 3];
        const depth = (z + 1) / 2; // 0 back .. 1 front
        const [r, gg, b] = rgb[d.c];
        const size = (1.1 + depth * 2.1) * s * (1 + d.glow * 1.5) * (Math.min(w, h) / 520);
        const alpha = (0.18 + depth * 0.72) * Math.min(1, intro * 1.5) + d.glow * 0.3;
        ctx.fillStyle = `rgba(${r},${gg},${b},${Math.min(1, alpha)})`;
        ctx.beginPath();
        ctx.arc(P[i * 4], P[i * 4 + 1], Math.max(0.6, size), 0, Math.PI * 2);
        ctx.fill();
        if (d.glow > 0.25) {
          ctx.fillStyle = `rgba(${r},${gg},${b},${d.glow * 0.18})`;
          ctx.beginPath();
          ctx.arc(P[i * 4], P[i * 4 + 1], size * 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.globalCompositeOperation = 'source-over';

    // Reduced motion: draw until the pointer settles, then stop.
    if (reduced && !pointerIn && now - lastMove > 600 && ripples.length === 0) return;
    raf = requestAnimationFrame(frame);
  }
  const projected = new Float32Array(N * 4);
  raf = requestAnimationFrame(frame);
  const wake = () => {
    if (!raf) raf = requestAnimationFrame(frame);
  };
  canvas.addEventListener('pointermove', wake);
  document.addEventListener('visibilitychange', wake);
  addEventListener('themechange', wake);

  return {
    setScroll(p) {
      scrollP = p;
    },
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    },
  };
}
