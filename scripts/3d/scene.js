/* The 3D models behind Daybloom's art. Runs in a browser page; scripts/3d/render.js calls draw(). */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { TTFLoader } from 'three/addons/loaders/TTFLoader.js';
import { Font } from 'three/addons/loaders/FontLoader.js';

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const pmrem = new THREE.PMREMGenerator(renderer);
const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const C = (h) => new THREE.Color(h);
const mix = (a, b, t) => C(a).lerp(C(b), t);

/** Soft clay with a thin satin coat. */
const clay = (o = {}) => new THREE.MeshPhysicalMaterial({ roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.45, sheen: 0.35, sheenRoughness: 0.6, sheenColor: C('#ffffff'), ...o });
const mesh = (g, m) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; return x; };

/** A closed, puffy surface along +Y: half-width w(u), half-thickness h(u), lift z(u), cup across. */
function petal({ len, w, h, z = () => 0, cup = 0, from, to, mid = 0.45, nu = 36, nv = 24 }) {
  const pos = [], col = [], idx = [];
  const a = C(from), b = C(to), c = new THREE.Color();
  for (let i = 0; i <= nu; i++) {
    // Denser rows at both ends keep the tip round.
    const u = 0.5 - 0.5 * Math.cos((i / nu) * Math.PI);
    for (let j = 0; j <= nv; j++) {
      const p = (j / nv) * Math.PI * 2;
      const x = Math.cos(p) * w(u);
      pos.push(x, u * len, Math.sin(p) * h(u) + z(u) + cup * (x * x));
      c.copy(a).lerp(b, THREE.MathUtils.smoothstep(u, 0, mid * 2));
      col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const k = i * (nv + 1) + j, l = k + nv + 1;
    idx.push(k, k + 1, l, l, k + 1, l + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // Join the seam, which computeVertexNormals leaves as a crease.
  const n = g.attributes.normal;
  for (let i = 0; i <= nu; i++) {
    const k = i * (nv + 1), l = k + nv;
    const v = new THREE.Vector3(n.getX(k) + n.getX(l), n.getY(k) + n.getY(l), n.getZ(k) + n.getZ(l)).normalize();
    n.setXYZ(k, v.x, v.y, v.z); n.setXYZ(l, v.x, v.y, v.z);
  }
  return g;
}
const SHAPES = {
  round: (W) => (u) => W * Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(u, 0.8) * 0.985 + 0.012)), 0.62) * (0.55 + 0.45 * u),
  pointed: (W) => (u) => W * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.85)), 0.95) * 1.02 + 0.002,
  thin: (W) => (u) => W * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.98 + 0.015)), 0.5) * (0.7 + 0.3 * u),
};
function ring({ n, len, W, T, shape, rise, droop, from, to, cup = 0.25, turn = 0, base = 0.1, mat }) {
  const g = new THREE.Group();
  const geo = petal({ len, w: SHAPES[shape](W), h: (u) => T * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.97 + 0.02)), 0.6), z: (u) => rise * u - droop * u * u, cup, from, to });
  for (let i = 0; i < n; i++) {
    const p = mesh(geo, mat ?? clay({ vertexColors: true, side: THREE.DoubleSide }));
    p.position.y = base;
    const s = new THREE.Group();
    s.add(p);
    s.rotation.z = -((i + turn) / n) * Math.PI * 2;
    // Each petal sits a hair above the last, so neighbours never fight for the same depth.
    s.position.z = (i % 2) * T * 0.7;
    g.add(s);
  }
  return g;
}
function heart(r, color, seeds = 60) {
  const g = new THREE.Group();
  const d = mesh(new THREE.SphereGeometry(r, 40, 24), clay({ color: C(color), roughness: 0.7 }));
  d.scale.z = 0.62;
  g.add(d);
  const dot = new THREE.SphereGeometry(r * 0.105, 12, 8);
  const seed = (c) => clay({ color: c, roughness: 0.75, sheen: 0, clearcoat: 0.1 });
  const light = seed(mix(color, '#FFD79A', 0.2)), dark = seed(mix(color, '#3a1d08', 0.22));
  for (let i = 0; i < seeds; i++) {
    const t = (i + 0.5) / seeds, a = i * 2.39996, rr = Math.sqrt(t) * r * 0.93;
    const m = mesh(dot, i % 3 ? light : dark);
    m.position.set(Math.cos(a) * rr, Math.sin(a) * rr, 0.62 * Math.sqrt(Math.max(0, r * r - rr * rr)));
    g.add(m);
  }
  return g;
}
/** One of the twelve garden flowers, from its recipe in src/lib/flowers.ts. Radius about 1. */
function flowerHead(k) {
  const g = new THREE.Group();
  const white = k.petal === '#FFFFFF';
  const to = white ? '#FFFDF7' : k.petal, from = white ? mix(k.center, '#FFF6DF', 0.72) : k.petalInner;
  const n = k.petals, many = n > 10;
  const W = k.shape === 'thin' ? (many ? 0.135 : 0.2) : k.shape === 'pointed' ? (many ? 0.21 : n > 6 ? 0.29 : 0.33) : many ? 0.19 : n > 8 ? 0.25 : 0.43;
  const r = many && k.shape !== 'thin' ? 0.3 : n > 8 ? 0.27 : 0.2;
  g.add(ring({ n, len: 0.9, W, T: 0.07, shape: k.shape, rise: 0.34, droop: 0.42, from, to, base: 0.08 }));
  if (many || n >= 8 || k.rarity === 'legendary') {
    const inner = ring({ n, len: 0.68, W: W * 0.9, T: 0.065, shape: k.shape, rise: 0.5, droop: 0.3, from: mix(from, k.center, 0.15), to: mix(to, k.petalInner, 0.55), turn: 0.5, base: 0.06 });
    inner.position.z = 0.09;
    g.add(inner);
  }
  if (k.id === 'marigold' || k.id === 'golden-lotus' || k.id === 'lotus') {
    const core = ring({ n: k.id === 'marigold' ? 11 : 7, len: 0.46, W: W * 0.85, T: 0.06, shape: k.shape, rise: 0.62, droop: 0.1, from: k.petalInner, to: mix(k.petal, k.petalInner, 0.75), base: 0.04 });
    core.position.z = 0.17;
    g.add(core);
  }
  const h = heart(k.id === 'marigold' ? 0.17 : r, k.center, r > 0.25 ? 90 : 46);
  h.position.z = k.id === 'marigold' ? 0.34 : 0.17;
  g.add(h);
  return g;
}
const GREEN = ['#4E9560', '#86C17A'];
function tube(points, r0, r1, color) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, 48, 1, 16);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i <= 48; i++) {
    const c = curve.getPointAt(i / 48), r = r0 + (r1 - r0) * (i / 48);
    for (let j = 0; j <= 16; j++) { const k = i * 17 + j; v.fromBufferAttribute(p, k).sub(c).multiplyScalar(r).add(c); p.setXYZ(k, v.x, v.y, v.z); }
  }
  g.computeVertexNormals();
  return { mesh: mesh(g, clay({ color: C(color) })), curve };
}
function leaf(size, dark = 0) {
  const geo = petal({ len: size, w: SHAPES.pointed(size * 0.27), h: (u) => size * 0.05 * Math.sin(Math.PI * Math.min(1, u * 0.97 + 0.02)), z: (u) => size * (0.42 * u - 0.5 * u * u), cup: 0.9 / size, from: mix(GREEN[0], '#2f6a44', dark), to: mix(GREEN[1], GREEN[0], dark) });
  return mesh(geo, clay({ vertexColors: true, side: THREE.DoubleSide }));
}
function stemmed(k) {
  const g = new THREE.Group();
  const head = flowerHead(k);
  head.rotation.x = -0.32; head.rotation.y = 0.14;
  g.add(head);
  g.add(tube([[0, 0, -0.1], [-0.05, -0.7, -0.14], [0.05, -1.3, -0.05], [0, -1.72, 0]], 0.062, 0.075, GREEN[0]).mesh);
  const a = leaf(0.72); a.position.set(0.02, -1.42, 0); a.rotation.set(0.25, 0.2, 1.02); g.add(a);
  const b = leaf(0.6, 0.35); b.position.set(0.02, -1.18, 0); b.rotation.set(0.2, -0.2, -1.0); g.add(b);
  return g;
}
/** The hour flower: `h` petals of twelve are open and coloured, the rest wait as pale buds. */
function hourFlower(h, pal) {
  const g = new THREE.Group();
  for (let i = 0; i < 12; i++) {
    const on = i < h, now = i === h - 1;
    const s = new THREE.Group();
    const p = mesh(
      petal(on
        ? { len: now ? 1.0 : 0.92, w: SHAPES.round(0.27), h: (u) => 0.085 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.97 + 0.02)), 0.6), z: (u) => (now ? 0.5 : 0.3) * u - 0.34 * u * u, cup: 0.35, from: pal.inner, to: now ? pal.now : pal.petal }
        : { len: 0.74, w: SHAPES.round(0.2), h: (u) => 0.08 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.97 + 0.02)), 0.6), z: (u) => 0.02 * u - 0.16 * u * u, cup: 0.5, from: pal.budIn, to: pal.bud }),
      clay({ vertexColors: true, side: THREE.DoubleSide }));
    p.position.y = 0.12;
    s.add(p);
    // Petal 12 points up; petal 1 is the first after it, as on a clock.
    s.rotation.z = -((i + 1) / 12) * Math.PI * 2;
    s.position.z = on ? (i % 2) * 0.05 + (now ? 0.07 : 0) : -0.07 + (i % 2) * 0.03;
    g.add(s);
  }
  const c = heart(0.29, pal.center, 110); c.position.z = 0.14; g.add(c);
  return g;
}
function bee() {
  const g = new THREE.Group();
  const y = clay({ color: C('#FFC63A') }), k = clay({ color: C('#3A2A20') });
  // Bands of the body, back to front along +Y (the way it flies).
  const prof = (u) => 0.46 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.96 + 0.02)), 0.62);
  for (let b = 0; b < 5; b++) {
    const pts = []; for (let i = 0; i <= 14; i++) { const u = (b + i / 14) / 5; pts.push(new THREE.Vector2(prof(u) + (b % 2 ? 0.006 : 0), u * 1.35 - 0.7)); }
    g.add(mesh(new THREE.LatheGeometry(pts, 40), new THREE.MeshPhysicalMaterial({ ...{}, color: (b % 2 ? k : y).color, roughness: 0.5, clearcoat: 0.4, side: THREE.DoubleSide })));
  }
  const head = mesh(new THREE.SphereGeometry(0.3, 32, 24), k); head.position.y = 0.74; g.add(head);
  for (const s of [-1, 1]) {
    const e = mesh(new THREE.SphereGeometry(0.075, 16, 12), clay({ color: C('#ffffff') })); e.position.set(s * 0.14, 0.84, 0.21); g.add(e);
    g.add(tube([[s * 0.08, 0.95, 0.12], [s * 0.16, 1.12, 0.2], [s * 0.27, 1.2, 0.2]], 0.026, 0.034, '#3A2A20').mesh);
    const w = mesh(petal({ len: 0.95, w: SHAPES.round(0.36), h: (u) => 0.035 * Math.sin(Math.PI * Math.min(1, u * 0.97 + 0.02)), z: (u) => 0.25 * u, from: '#ffffff', to: '#DDEBFA' }), new THREE.MeshPhysicalMaterial({ vertexColors: true, transparent: true, opacity: 0.82, roughness: 0.2, clearcoat: 1, side: THREE.DoubleSide }));
    w.position.set(s * 0.12, 0.22, 0.32); w.rotation.z = -s * 1.95; g.add(w);
  }
  return g;
}
/** A potted plant at growth `s` (0 a bare sprout, 1 a bud about to open). */
function plant(s) {
  const g = new THREE.Group();
  const clayPot = clay({ color: C('#D9774E'), roughness: 0.8, clearcoat: 0.08 });
  const pot = [[0, 0], [0.4, 0], [0.46, 0.04], [0.6, 0.72], [0.6, 0.76], [0.68, 0.78], [0.72, 0.84], [0.72, 1.0], [0.69, 1.05], [0.62, 1.05], [0.58, 1.0], [0.56, 0.9], [0, 0.9]].map((p) => new THREE.Vector2(...p));
  const smooth = new THREE.SplineCurve(pot).getPoints(140);
  smooth.forEach((p) => (p.x = Math.max(0, p.x)));
  g.add(mesh(new THREE.LatheGeometry(smooth, 72), clayPot));
  const soil = mesh(new THREE.SphereGeometry(0.58, 48, 24), clay({ color: C('#5B4030'), roughness: 1, clearcoat: 0 })); soil.scale.y = 0.18; soil.position.y = 0.93; g.add(soil);
  const pebble = new THREE.SphereGeometry(0.04, 10, 8);
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.5 * Math.sqrt((i + 0.5) / 26); const m = mesh(pebble, clay({ color: mix('#7A5A44', '#4A3325', (i % 5) / 4), roughness: 1, clearcoat: 0 })); m.position.set(Math.cos(a) * r, 0.93 + 0.1 * Math.sqrt(1 - (r / 0.58) ** 2), Math.sin(a) * r); g.add(m); }
  const H = 0.22 + 1.5 * Math.pow(s, 0.85), y0 = 1.0;
  const st = tube([[0, y0 - 0.06, 0], [0.05 * s, y0 + H * 0.35, 0], [-0.05 * s, y0 + H * 0.7, 0.02], [0, y0 + H, 0.04]], 0.05 + 0.02 * s, 0.035 + 0.02 * s, GREEN[0]);
  g.add(st.mesh);
  // Seed leaves first, then pairs of leaves as the stem climbs.
  const put = (t, size, side, dark, turn = 0) => { if (size < 0.05) return; const p = st.curve.getPointAt(Math.min(0.98, t)); const l = leaf(size, dark); l.position.copy(p); l.rotation.set(0.35, turn, side * -1.0); g.add(l); };
  const grow = (a, b) => THREE.MathUtils.smoothstep(s, a, b);
  const seed = 0.34 + 0.12 * grow(0, 0.2);
  put(s < 0.1 ? 0.95 : 0.95 - 0.6 * grow(0.08, 0.55), seed, 1, 0, 0.15); put(s < 0.1 ? 0.95 : 0.95 - 0.6 * grow(0.08, 0.55), seed, -1, 0.15, -0.15);
  put(0.52, 0.66 * grow(0.22, 0.6), 1, 0.3, 0.3); put(0.58, 0.62 * grow(0.3, 0.68), -1, 0.1, -0.3);
  put(0.76, 0.46 * grow(0.5, 0.88), 1, 0, 0.5); put(0.8, 0.42 * grow(0.56, 0.92), -1, 0.25, -0.5);
  const b = grow(0.55, 1);
  if (b > 0) {
    const bud = new THREE.Group(), z = 0.16 + 0.3 * b;
    const open = 0.1 + 0.55 * grow(0.82, 1);
    for (const [n, len, W, lean, from, to, turn] of [[5, z * 1.75, z * 0.62, open * 0.35, '#F7B58E', '#EE6F57', 0], [5, z * 1.55, z * 0.6, open, '#F9C6A2', '#F28A6A', 0.5], [5, z * 0.95, z * 0.42, 0.28 + open * 0.7, GREEN[0], GREEN[1], 0]])
      for (let i = 0; i < n; i++) {
        const p = mesh(petal({ len, w: SHAPES.pointed(W), h: (u) => z * 0.1 * Math.sin(Math.PI * Math.min(1, u * 0.97 + 0.02)), z: (u) => z * (1.15 * Math.sin(u * Math.PI * 0.62) - 1.25 * u * (1 - lean)), cup: -0.7 / z, from, to }), clay({ vertexColors: true, side: THREE.DoubleSide }));
        const s2 = new THREE.Group(); p.rotation.x = 0; s2.add(p); s2.rotation.y = ((i + turn) / n) * Math.PI * 2 + 0.3; bud.add(s2);
      }
    bud.position.copy(st.curve.getPointAt(1)); bud.position.y -= 0.02; bud.rotation.x = 0.12; g.add(bud);
  }
  return g;
}
function moodBall(c0, c1, curve, face) {
  const g = new THREE.Group();
  const geo = new THREE.SphereGeometry(1, 96, 64), p = geo.attributes.position, col = [], a = C(c0), b = C(c1), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { c.copy(b).lerp(a, THREE.MathUtils.smoothstep(p.getY(i) - p.getX(i) * 0.5, -1.1, 0.9)); col.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.add(mesh(geo, clay({ vertexColors: true, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.25 })));
  if (face) {
    const ink = clay({ color: C('#33261F'), roughness: 0.35, clearcoat: 0.8 });
    const at = (x, y) => new THREE.Vector3(x, y, Math.sqrt(1 - x * x - y * y));
    for (const s of [-1, 1]) {
      const e = mesh(new THREE.SphereGeometry(0.105, 24, 16), ink); e.position.copy(at(s * 0.27, 0.16)).multiplyScalar(0.985); e.scale.y = 1.18; g.add(e);
      const gl = mesh(new THREE.SphereGeometry(0.03, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff' })); gl.position.copy(at(s * 0.27 - 0.03, 0.215)).multiplyScalar(1.09); g.add(gl);
    }
    const pts = []; for (let i = 0; i <= 20; i++) { const x = -0.27 + (0.54 * i) / 20, q = x / 0.27; pts.push(at(x, -0.17 - curve * 0.026 * (1 - q * q) + curve * 0.012).multiplyScalar(1.0)); }
    const cv = new THREE.CatmullRomCurve3(pts);
    g.add(mesh(new THREE.TubeGeometry(cv, 48, 0.042, 14), ink));
    for (const q of [pts[0], pts[20]]) { const e = mesh(new THREE.SphereGeometry(0.042, 14, 10), ink); e.position.copy(q); g.add(e); }
  }
  return g;
}
function cloud(tint) {
  const g = new THREE.Group(), m = clay({ color: C(tint), roughness: 0.9, clearcoat: 0 });
  for (const [x, y, z, r] of [[-0.95, -0.12, 0, 0.42], [-0.42, 0.14, 0.05, 0.6], [0.24, 0.26, 0, 0.7], [0.88, 0.0, 0.05, 0.5], [0.1, -0.16, 0.3, 0.5], [-0.5, -0.2, 0.3, 0.42], [0.62, -0.2, 0.25, 0.42]]) { const s = mesh(new THREE.SphereGeometry(r, 48, 32), m); s.position.set(x, y, z); g.add(s); }
  return g;
}
function sun() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.SphereGeometry(0.62, 64, 48), clay({ color: C('#FFC94A'), emissive: C('#FF9A2E'), emissiveIntensity: 0.18, roughness: 0.4 })));
  for (let i = 0; i < 12; i++) { const s = new THREE.Group(); const r = mesh(new THREE.CapsuleGeometry(0.065, i % 2 ? 0.1 : 0.2, 8, 16), clay({ color: C('#FFB347') })); r.position.y = i % 2 ? 0.84 : 0.88; s.add(r); s.rotation.z = (i / 12) * Math.PI * 2; g.add(s); }
  return g;
}
function moon() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.SphereGeometry(0.95, 96, 64), clay({ color: C('#F3EBD3'), roughness: 0.85, clearcoat: 0.05 })));
  for (const [x, y, r] of [[-0.3, 0.32, 0.2], [0.32, 0.05, 0.27], [-0.12, -0.38, 0.17], [0.38, 0.52, 0.11], [-0.58, -0.08, 0.12], [0.3, -0.52, 0.1]]) {
    const n = new THREE.Vector3(x, y, Math.sqrt(1 - x * x - y * y));
    const t = mesh(new THREE.TorusGeometry(r, 0.035, 12, 40), clay({ color: C('#FBF5E2'), roughness: 0.9 })); t.position.copy(n).multiplyScalar(0.945); t.lookAt(n.clone().multiplyScalar(3)); g.add(t);
    const d = mesh(new THREE.CircleGeometry(r, 32), clay({ color: C('#D9CDAE'), roughness: 1 })); d.position.copy(n).multiplyScalar(0.955); d.lookAt(n.clone().multiplyScalar(3)); g.add(d);
  }
  return g;
}
/** A struck coin with a ribbon; the badge's own symbol is drawn on its face by the app. */
function medal(f) {
  const g = new THREE.Group();
  const metal = (c, r = 0.28) => clay({ color: C(c), metalness: 0.55, roughness: r, clearcoat: 0.6, sheen: 0 });
  for (const s of [-1, 1]) {
    const sh = new THREE.Shape([[0, 0], [0.4, 0], [0.4, -1.0], [0.2, -0.8], [0, -1.0]].map((p) => new THREE.Vector2(...p)));
    const r = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 5 }), clay({ color: C(s < 0 ? f.ribbon : mix(f.ribbon, '#000000', 0.16)), roughness: 0.6 }));
    r.position.set(s < 0 ? -0.46 : 0.06, -0.42, -0.2); r.rotation.z = s * 0.3; g.add(r);
  }
  const pts = [[0, 0.02], [0.66, 0.02], [0.7, 0.06], [0.74, 0.16], [0.82, 0.19], [0.9, 0.15], [0.94, 0.04], [0.92, -0.08], [0.84, -0.14], [0, -0.14]].map((p) => new THREE.Vector2(...p));
  const coin = mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(80), 96), metal(f.ring)); coin.rotation.x = Math.PI / 2; g.add(coin);
  const face = mesh(new THREE.CircleGeometry(0.68, 64), metal(f.face, 0.42)); face.position.z = 0.045; g.add(face);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, d = mesh(new THREE.SphereGeometry(0.032, 14, 10), metal(f.face)); d.position.set(Math.cos(a) * 0.825, Math.sin(a) * 0.825, 0.19); g.add(d); }
  g.position.y = 0.2;
  const o = new THREE.Group(); o.add(g); return o;
}
/** The streak flame: three puffy tongues, one inside the other. */
function flame() {
  const g = new THREE.Group();
  for (const [s, z, lo, hi, y] of [[1, 0, '#E2411F', '#FF8A2A', 0], [0.66, 0.24, '#FF7A1C', '#FFB52E', -0.2], [0.36, 0.44, '#FFC23D', '#FFF0B0', -0.42]]) {
    const sh = new THREE.Shape();
    sh.moveTo(0, -1); sh.bezierCurveTo(-0.55, -1, -0.82, -0.62, -0.78, -0.2); sh.bezierCurveTo(-0.74, 0.16, -0.46, 0.3, -0.36, 0.62); sh.bezierCurveTo(-0.24, 0.42, -0.16, 0.36, -0.06, 0.3);
    sh.bezierCurveTo(-0.08, 0.62, 0.06, 0.92, 0.32, 1.12); sh.bezierCurveTo(0.3, 0.72, 0.52, 0.46, 0.66, 0.2); sh.bezierCurveTo(0.96, -0.36, 0.62, -1, 0, -1);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.12, bevelOffset: -0.08, bevelSegments: 14, curveSegments: 32 });
    const p = geo.attributes.position, col = [], a = C(lo), b = C(hi), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { c.copy(a).lerp(b, THREE.MathUtils.clamp((p.getY(i) + 1) / 2, 0, 1)); col.push(c.r, c.g, c.b); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const m = mesh(geo, clay({ vertexColors: true, roughness: 0.34, clearcoat: 0.7 })); m.scale.setScalar(s); m.position.set(0, y, z); g.add(m);
  }
  return g;
}
/** A soap bubble: clear in the middle, coloured at the rim, with two window reflections. */
function bubble(c0, c1) {
  const m = new THREE.ShaderMaterial({
    transparent: true, uniforms: { a: { value: C(c0) }, b: { value: C(c1) } },
    vertexShader: 'varying vec3 n; void main(){ n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 n; uniform vec3 a; uniform vec3 b;
      float spot(vec2 p, vec2 c, vec2 r){ return 1.0 - smoothstep(0.55, 1.0, length((p - c) / r)); }
      void main(){ vec3 v = normalize(n); float f = pow(1.0 - v.z, 1.6);
        vec3 col = mix(a, b, clamp(f * 1.25 + 0.25 - v.y * 0.3, 0.0, 1.0));
        col = mix(col, vec3(1.0, 0.86, 0.95), 0.35 * smoothstep(0.3, 0.9, f) * (0.5 + 0.5 * sin(v.x * 5.0 + v.y * 3.0)));
        float s = max(spot(v.xy, vec2(-0.4, 0.5), vec2(0.27, 0.17)), 0.7 * spot(v.xy, vec2(0.45, -0.55), vec2(0.12, 0.07)));
        s = max(s, 0.45 * (1.0 - smoothstep(0.0, 0.1, abs(length(v.xy) - 0.86))) * smoothstep(0.1, 0.8, -v.y));
        gl_FragColor = vec4(mix(col, vec3(1.0), s), max(mix(0.5, 0.97, f), s)); 
        #include <colorspace_fragment>
      }`,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), m);
}
let font, SIZE = 1;
async function loadFont() { font ??= new Font(new TTFLoader().parse(await (await fetch('/font.ttf')).arrayBuffer())); return font; }
/** A puffy numeral cut from Fraunces Black. */
async function numeral(ch, f) {
  const fnt = await loadFont(), g = new THREE.Group();
  if (SIZE === 1) { const y = fnt.generateShapes('0', 1).flatMap((x) => x.getPoints(8)).map((q) => q.y); SIZE = 1 / (Math.max(...y) - Math.min(...y)); }
  const shapes = ch === ':' ? [0.2, 0.62].map((y) => { const s = new THREE.Shape(); s.absarc(0.2, y, 0.085, 0, Math.PI * 2); return s; }) : fnt.generateShapes(ch, SIZE);
  const geo = new THREE.ExtrudeGeometry(shapes, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.15, bevelSize: 0.062, bevelOffset: -0.012, bevelSegments: 14, curveSegments: 28 });
  geo.computeBoundingBox();
  const b = geo.boundingBox, col = [], p = geo.attributes.position, lo = C(f.lo), hi = C(f.hi), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { c.copy(lo).lerp(hi, THREE.MathUtils.clamp(p.getY(i) / 1.05, 0, 1)); col.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.translate(-(b.min.x + b.max.x) / 2, 0, -0.06);
  g.add(mesh(geo, clay({ vertexColors: true, roughness: f.rough ?? 0.32, clearcoat: 0.8, clearcoatRoughness: 0.22 })));
  g.userData.w = b.max.x - b.min.x; g.userData.y = [b.min.y, b.max.y];
  return g;
}

/** Draws one job on a transparent canvas and returns a PNG data URL. */
window.draw = async (job) => {
  const scene = new THREE.Scene();
  scene.environment = env;
  scene.environmentIntensity = job.env ?? 0.62;
  let o;
  if (job.type === 'flower') { o = flowerHead(job.kind); o.rotation.x = -0.42; o.rotation.y = 0.2; }
  if (job.type === 'stem') o = stemmed(job.kind);
  if (job.type === 'hour') { o = hourFlower(job.hour, job.pal); o.rotation.x = -0.3; }
  if (job.type === 'bee') { o = bee(); o.rotation.x = 0; }
  if (job.type === 'plant') { o = plant(job.s); o.rotation.x = 0.2; }
  if (job.type === 'mood') o = moodBall(job.colors[0], job.colors[1], job.curve, job.face);
  if (job.type === 'cloud') o = cloud(job.tint);
  if (job.type === 'sun') o = sun();
  if (job.type === 'moon') o = moon();
  if (job.type === 'medal') { o = medal(job.finish); o.rotation.x = -0.12; o.rotation.y = 0.22; }
  if (job.type === 'flame') { o = flame(); o.rotation.y = -0.2; }
  if (job.type === 'bubble') o = bubble(...job.colors);
  if (job.type === 'digit') { o = await numeral(job.ch, job.finish); o.rotation.x = 0.1; o.rotation.y = -0.16; }
  scene.add(o);
  const key = new THREE.DirectionalLight(job.key ?? '#FFF1DC', job.keyI ?? 2.5);
  key.position.set(-3, 5, 5.5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 7; key.shadow.blurSamples = 25; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.025;
  Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 2.9, bottom: -2.6, near: 1, far: 16 });
  scene.add(key);
  const rim = new THREE.DirectionalLight(job.rim ?? '#BFD4FF', 1.1); rim.position.set(4, 1.5, -2); scene.add(rim);
  const fill = new THREE.DirectionalLight('#FFF6EC', job.fill ?? 0.55); fill.position.set(2.5, -2, 6); scene.add(fill);
  const [cx, cy] = job.at ?? [0, 0], span = job.span;
  const aspect = job.w / job.h, dist = 9;
  const cam = new THREE.PerspectiveCamera((2 * Math.atan(span / 2 / dist) * 180) / Math.PI, aspect, 0.1, 50);
  cam.position.set(cx, cy, dist); cam.lookAt(cx, cy, 0);
  renderer.setSize(job.w * 2, job.h * 2, false);
  renderer.setClearColor(0, 0);
  renderer.render(scene, cam);
  const url = renderer.domElement.toDataURL('image/png');
  scene.traverse((x) => { x.geometry?.dispose(); x.material?.dispose?.(); });
  return { url, w: o.userData.w, y: o.userData.y };
};
window.ready = true;
