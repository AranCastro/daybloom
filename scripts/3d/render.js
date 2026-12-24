/* Renders Daybloom's 3D art to WebP files. Usage: node render.js <out dir> [regex of names]
   Needs three@0.180 and Playwright's Chromium; see README. */
const http = require('http'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const out = process.argv[2], only = process.argv[3] ? new RegExp(process.argv[3]) : /./;
const APP = process.env.APP || path.resolve(__dirname, '../..');
const THREE = process.env.THREE_DIR || path.join(__dirname, 'node_modules/three');
const FONT = path.join(APP, 'node_modules/@expo-google-fonts/fraunces/900Black/Fraunces_900Black.ttf');
const src = fs.readFileSync(path.join(APP, 'src/lib/flowers.ts'), 'utf8');
const FLOWERS = [...src.matchAll(/^\s+(\{ id: .*\}),$/gm)].map((m) => new Function('return ' + m[1])());
const MOODS = { 5: ['#FFD27A', '#F0A04B', 7], 4: ['#B9DDA6', '#6FAE7C', 4.5], 3: ['#C9D8E2', '#8FA9BC', 0.5], 2: ['#C3BCE6', '#8C84C6', -3], 1: ['#9B92B5', '#5A506F', -5] };
/** Clock finishes, named after garden flowers. `ember` is the dim one for the night. */
const FINISH = {
  jasmine: { lo: '#EFDDBB', hi: '#FFFBF0' }, marigold: { lo: '#EE6A1F', hi: '#FFC23D' }, kurinji: { lo: '#5C4BC4', hi: '#B7A6FF' },
  leaf: { lo: '#2F8F68', hi: '#A6E3B4' }, ember: { lo: '#6E130C', hi: '#C2331F' },
};
const HOUR = { petal: '#F0653F', now: '#FFB52E', inner: '#FFD08A', bud: '#5E8A6E', budIn: '#3F6B53', center: '#7A4522' };
const HOUR_NIGHT = { petal: '#A92A1B', now: '#E0492B', inner: '#6E130C', bud: '#3A1512', budIn: '#2A0E0C', center: '#4A130D' };
const jobs = [];
for (const kind of FLOWERS) {
  jobs.push({ name: `flower-${kind.id}`, type: 'flower', kind, w: 240, h: 240, span: 2.2 });
  jobs.push({ name: `stem-${kind.id}`, type: 'stem', kind, w: 360, h: 360, span: 2.86, at: [0, -0.4] });
}
for (const [v, [a, b, curve]] of Object.entries(MOODS)) for (const face of [true, false]) jobs.push({ name: `mood-${v}${face ? '' : '-plain'}`, type: 'mood', colors: [a, b], curve, face, w: face ? 440 : 120, h: face ? 440 : 120, span: 2.05 });
for (let hour = 1; hour <= 12; hour++) jobs.push({ name: `hour-${hour}`, type: 'hour', hour, pal: HOUR, w: 640, h: 640, span: 2.42 });
for (let i = 0; i <= 12; i++) jobs.push({ name: `plant-${i}`, type: 'plant', s: i / 12, w: 480, h: 680, span: 3.95, at: [0, 1.72] });
for (const [f, finish] of Object.entries(FINISH)) for (const ch of '0123456789:') jobs.push({ name: `digit-${f}-${ch === ':' ? 'colon' : ch}`, type: 'digit', ch, finish, w: ch === ':' ? 180 : 400, h: 520, span: 1.34, at: [0, 0.5], env: f === 'ember' ? 0.3 : 0.62, keyI: f === 'ember' ? 1.6 : 2.5, rim: f === 'ember' ? '#FF5A3A' : undefined });
for (let hour = 1; hour <= 12; hour++) jobs.push({ name: `night-${hour}`, type: 'hour', hour, pal: HOUR_NIGHT, w: 560, h: 560, span: 2.42, env: 0.22, keyI: 1.5, rim: '#FF5A3A', fill: 0.15 });
jobs.push({ name: 'bee', type: 'bee', w: 200, h: 200, span: 2.5, at: [0, 0.15] });
jobs.push({ name: 'sun', type: 'sun', w: 360, h: 360, span: 2.3 }, { name: 'moon', type: 'moon', w: 320, h: 320, span: 2.05 });
jobs.push({ name: 'cloud', type: 'cloud', tint: '#FFFFFF', w: 480, h: 300, span: 1.9, at: [0, 0.1] }, { name: 'cloud-dark', type: 'cloud', tint: '#8C97AC', w: 480, h: 300, span: 1.9, at: [0, 0.1] });

const MEDAL = { bronze: { ring: '#C98445', face: '#F3CBA2', ribbon: '#C4543A' }, silver: { ring: '#A9B6C3', face: '#EEF3F7', ribbon: '#4F6FB5' }, gold: { ring: '#EDB02A', face: '#FFEDB0', ribbon: '#2F7A57' } };
for (const [k, finish] of Object.entries(MEDAL)) jobs.push({ name: `medal-${k}`, type: 'medal', finish, w: 300, h: 340, span: 2.62, at: [0, -0.14] });
jobs.push({ name: 'flame', type: 'flame', w: 240, h: 280, span: 2.6, at: [0, 0.05] });
/** Bubble Pop: six colours and the golden one. */
const BUBBLES = [['#FBE3A8', '#F2B84B'], ['#D3EDC6', '#86C17A'], ['#D6E6F1', '#86AFCB'], ['#E2DCF7', '#A69BDF'], ['#FAD4CB', '#EE9A86'], ['#CDEEE3', '#72C3A8'], ['#FFF1B8', '#E8A317']];
BUBBLES.forEach((colors, i) => jobs.push({ name: `bubble-${i}`, type: 'bubble', colors, w: 260, h: 260, span: 2.06 }));

const types = { '.js': 'text/javascript', '.html': 'text/html', '.ttf': 'font/ttf' };
const server = http.createServer((q, r) => {
  const u = q.url.split('?')[0];
  if (u === '/') { r.setHeader('content-type', 'text/html'); return r.end('<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script><script type="module" src="/scene.js"></script>'); }
  const f = u === '/font.ttf' ? FONT : u.startsWith('/three/') ? path.join(THREE, path.normalize(u.slice(7))) : path.join(__dirname, 'scene.js');
  if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', types[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(r);
});
(async () => {
  await new Promise((ok) => server.listen(0, ok));
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const todo = jobs.filter((j) => only.test(j.name));
  const run = async () => {
    const p = await b.newPage(); p.on('pageerror', (e) => console.error(e.message)); p.on('console', (m) => m.type() === 'error' && console.error(m.text()));
    await p.goto(`http://localhost:${server.address().port}/`); await p.waitForFunction(() => window.ready);
    for (let j; (j = todo.shift()); ) {
      const r = await p.evaluate((x) => window.draw(x), j);
      if (process.env.SIZES && r.w) console.log(j.name, r.w.toFixed(3), r.y.map((v) => v.toFixed(2)).join(' '));
      fs.writeFileSync(path.join(out, j.name + '.png'), Buffer.from(r.url.split(',')[1], 'base64'));
    }
  };
  await Promise.all(Array.from({ length: Number(process.env.PAGES || 3) }, run));
  await b.close(); server.close();
})();
