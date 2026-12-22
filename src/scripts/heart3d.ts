// The homepage's floating 3D artifact: a glossy gradient heart (liking) with the
// nine likeability dimensions orbiting it as emojis. Loaded lazily by
// scripts/floating-orb.ts, which owns where the canvas sits on the page.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { DIMENSION_COLORS, DIMENSION_EMOJI, emojiTexture, glowTexture } from './orbit';

export type Heart = {
  /** Render one frame. `spin` adds extra rotation (from scrolling), `docked` 0..1. */
  frame(t: number, spin: number, docked: number): void;
  /** Lower the drawing-buffer resolution while the canvas is shown small. */
  setQuality(q: number): void;
  setPointer(x: number, y: number): void;
  destroy(): void;
};

function heartGeometry() {
  // Classic heart outline from two cubic curves, then extruded with a soft bevel.
  const s = new THREE.Shape();
  s.moveTo(0, -1.05);
  s.bezierCurveTo(-0.35, -0.72, -1.25, -0.25, -1.25, 0.38);
  s.bezierCurveTo(-1.25, 0.95, -0.72, 1.22, -0.32, 1.12);
  s.bezierCurveTo(-0.12, 1.07, 0, 0.92, 0, 0.78);
  s.bezierCurveTo(0, 0.92, 0.12, 1.07, 0.32, 1.12);
  s.bezierCurveTo(0.72, 1.22, 1.25, 0.95, 1.25, 0.38);
  s.bezierCurveTo(1.25, -0.25, 0.35, -0.72, 0, -1.05);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.32, bevelSize: 0.26, bevelSegments: 12, curveSegments: 48 });
  g.center();
  g.computeVertexNormals();
  // Brand gradient (blue → violet → magenta) as vertex colours, diagonal across the heart.
  const stops = [new THREE.Color('#2d4fe0'), new THREE.Color('#6236d8'), new THREE.Color('#c026d3')];
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const k = THREE.MathUtils.clamp((pos.getX(i) * 0.55 - pos.getY(i) * 0.45 + 1.1) / 2.2, 0, 1);
    if (k < 0.5) c.copy(stops[0]).lerp(stops[1], k * 2);
    else c.copy(stops[1]).lerp(stops[2], (k - 0.5) * 2);
    c.toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

export function createHeart(canvas: HTMLCanvasElement, size: number): Heart {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setPixelRatio(dpr);
  renderer.setSize(size, size, false);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 0, 11.2);

  const world = new THREE.Group();
  scene.add(world);

  // Soft halo behind everything.
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0x8b5cf6, transparent: true, opacity: 0.55, depthWrite: false }));
  halo.scale.setScalar(6.4);
  halo.position.z = -1.5;
  world.add(halo);

  const heartMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.16,
    metalness: 0.05,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    iridescence: 0.55,
    iridescenceIOR: 1.4,
    sheen: 0.4,
    sheenColor: new THREE.Color('#f0abfc'),
    envMapIntensity: 1.25,
  });
  const heart = new THREE.Mesh(heartGeometry(), heartMat);
  heart.scale.setScalar(1.18);
  world.add(heart);

  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(3, 4, 6);
  scene.add(key);
  const rim = new THREE.PointLight(0x22d3ee, 18, 20);
  rim.position.set(-4, -1.5, 2);
  scene.add(rim);
  const warm = new THREE.PointLight(0xf472b6, 14, 20);
  warm.position.set(4, -2, 1);
  scene.add(warm);

  // The nine dimensions on a tilted orbit, with a faint path ring.
  const orbit = new THREE.Group();
  orbit.rotation.set(1.18, 0, -0.32);
  world.add(orbit);
  const R = 2.75;
  const path = new THREE.Mesh(
    new THREE.TorusGeometry(R, 0.012, 8, 160),
    new THREE.MeshBasicMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.45, depthWrite: false }),
  );
  orbit.add(path);
  const sprites = DIMENSION_EMOJI.map((e, i) => {
    const grp = new THREE.Group();
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: new THREE.Color(DIMENSION_COLORS[i]), transparent: true, opacity: 0.6, depthWrite: false }));
    glow.scale.setScalar(1.05);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTexture(e), transparent: true, depthWrite: false }));
    s.scale.setScalar(0.62);
    grp.add(glow, s);
    orbit.add(grp);
    return grp;
  });

  // Sparkles drifting around the scene.
  const N = 70;
  const pts = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const r = 2 + Math.random() * 2.4;
    const a = Math.random() * Math.PI * 2;
    pts.set([Math.cos(a) * r, (Math.random() - 0.5) * 4.2, Math.sin(a) * r * 0.6], i * 3);
  }
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  const sparks = new THREE.Points(
    sparkGeo,
    new THREE.PointsMaterial({ map: glowTexture(), color: 0xc4b5fd, size: 0.22, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  world.add(sparks);

  let px = 0;
  let py = 0;
  let qx = 0;
  let qy = 0;

  return {
    frame(t, spin, docked) {
      qx += (px - qx) * 0.06;
      qy += (py - qy) * 0.06;
      heart.rotation.y = Math.sin(t * 0.55) * 0.55 + spin;
      heart.rotation.x = Math.sin(t * 0.4) * 0.12 + qy * 0.25;
      heart.position.y = Math.sin(t * 1.1) * 0.12;
      const beat = 1 + Math.max(0, Math.sin(t * 2.4)) ** 8 * 0.05; // a gentle heartbeat
      heart.scale.setScalar(1.18 * beat * (1 + docked * 0.45));
      world.rotation.y = qx * 0.3;
      world.rotation.x = qy * 0.15;
      orbit.rotation.z = -0.32 + t * 0.22 + spin * 0.4;
      sprites.forEach((s, i) => {
        const a = (i / sprites.length) * Math.PI * 2;
        s.position.set(Math.cos(a) * R, Math.sin(a) * R, 0);
        s.scale.setScalar(1 - docked * 0.35);
      });
      // Docked (small): fewer distractions, a bigger heart.
      path.material.opacity = 0.45 * (1 - docked);
      sparks.material.opacity = 0.9 * (1 - docked * 0.8);
      sparks.rotation.y = t * 0.05;
      halo.material.opacity = 0.55 - docked * 0.2;
      renderer.render(scene, camera);
    },
    setQuality(q) {
      renderer.setPixelRatio(dpr * q);
      renderer.setSize(size, size, false);
    },
    setPointer(x, y) {
      px = x;
      py = y;
    },
    destroy() {
      renderer.dispose();
      env.dispose();
    },
  };
}
