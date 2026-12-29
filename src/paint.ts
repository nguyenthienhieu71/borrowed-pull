import { rng } from './seed.ts';
import type { Body } from './sim.ts';

const TAU = Math.PI * 2;
type Pen = CanvasRenderingContext2D;
// ground, detail, shade, air
const SKINS: Record<string, [string, string, string, string]> = {
  rock: ['#b08d74', '#8a6652', '#3b2633', '#ffb27a'], ocean: ['#2f7fd6', '#74c69a', '#0f2a63', '#8fdcff'], gas: ['#e8b98a', '#c7805a', '#5b2d3d', '#ffd2a0'],
  ice: ['#bfe6f5', '#7fb6d9', '#2c4a80', '#d8f5ff'], lava: ['#5a2730', '#ff7a35', '#1e0d18', '#ff8a3d'], leaf: ['#d9743a', '#f0ab4a', '#5a1f2a', '#ffc36b'],
  candy: ['#c78bf0', '#ff9fd0', '#4a2a78', '#e6c4ff'], moon: ['#cfd0da', '#9c9db0', '#3d3f58', '#eef0ff'], paper: ['#f1e4cb', '#d9593a', '#7d6a5c', '#fff3dd'],
};
export const air = (skin: string) => SKINS[skin]?.[3] ?? '#ffffff';

/** Planets are painted once, large, then only copied. */
const shelf = new Map<string, HTMLCanvasElement>();
export function planet(b: Body): HTMLCanvasElement {
  const key = `${b.skin}|${b.r}|${b.x}`, had = shelf.get(key);
  if (had) return had;
  const S = 2.2, R = b.r * S, c = document.createElement('canvas'), g = c.getContext('2d')!, rnd = rng(b.r * 7919 + Math.round(b.x) * 31 + 7), [ground, detail, shade] = SKINS[b.skin] ?? SKINS.rock;
  c.width = c.height = Math.ceil(R * 2 + 12);
  g.translate(c.width / 2, c.height / 2);
  g.save();
  g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fillStyle = ground; g.fill(); g.clip();
  g.fillStyle = detail; g.strokeStyle = detail;
  const spot = (k = 0.9) => { const a = rnd() * TAU, d = Math.sqrt(rnd()) * R * k; return [Math.cos(a) * d, Math.sin(a) * d]; };
  if (b.skin === 'gas' || b.skin === 'candy') {
    g.rotate(-0.35);
    for (let y = -R; y < R;) { const h = R * (0.08 + rnd() * 0.16); g.globalAlpha = 0.25 + rnd() * 0.6; g.beginPath(); g.moveTo(-R, y); for (let x = -R; x <= R; x += R / 12) g.lineTo(x, y + Math.sin(x / R * 5 + y) * R * 0.022); for (let x = R; x >= -R; x -= R / 12) g.lineTo(x, y + h + Math.sin(x / R * 4 + y * 2) * R * 0.028); g.fill(); y += h * (1.4 + rnd()); }
    g.globalAlpha = 0.85; g.beginPath(); g.ellipse(R * 0.3, R * 0.32, R * 0.2, R * 0.11, 0, 0, TAU); g.fill(); g.globalAlpha = 1; g.rotate(0.35);
  } else if (b.skin === 'ocean' || b.skin === 'leaf') {
    for (let i = 0; i < 9; i++) { const [x, y] = spot(); g.beginPath(); for (let k = 0; k < 14; k++) { const a = k / 14 * TAU, q = R * (0.14 + rnd() * 0.16); g.lineTo(x + Math.cos(a) * q * 1.4, y + Math.sin(a) * q); } g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineCap = 'round';
    for (let i = 0; i < 7; i++) { const [x, y] = spot(0.8); g.lineWidth = R * 0.05; g.beginPath(); g.moveTo(x, y); g.lineTo(x + R * (0.2 + rnd() * 0.3), y - R * 0.05); g.stroke(); }
  } else if (b.skin === 'lava' || b.skin === 'ice') {
    g.lineCap = g.lineJoin = 'round';
    for (let i = 0; i < 11; i++) { let [x, y] = spot(1), a = rnd() * TAU; g.lineWidth = R * (0.025 + rnd() * 0.05); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { a += (rnd() - 0.5) * 1.5; x += Math.cos(a) * R * 0.2; y += Math.sin(a) * R * 0.2; g.lineTo(x, y); } g.stroke(); }
  } else if (b.skin === 'paper') {
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.3, q = a + TAU / 9; g.fillStyle = ['#f7edda', '#e6d5b8', '#d9c4a2'][i % 3]; g.beginPath(); g.moveTo(R * 0.15, -R * 0.12); g.lineTo(Math.cos(a) * R * 1.1, Math.sin(a) * R * 1.1); g.lineTo(Math.cos(q) * R * 1.1, Math.sin(q) * R * 1.1); g.fill(); }
    g.strokeStyle = detail; g.lineWidth = R * 0.05; g.beginPath(); g.moveTo(-R, R * 0.25); g.lineTo(R, -R * 0.2); g.stroke();
  } else {
    for (let i = 0; i < 13; i++) { const [x, y] = spot(), q = R * (0.05 + rnd() * 0.14); g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill(); g.save(); g.clip(); g.fillStyle = shade; g.globalAlpha = 0.45; g.beginPath(); g.arc(x + q * 0.35, y + q * 0.35, q, 0, TAU); g.arc(x, y, q * 1.6, 0, TAU, true); g.fill('evenodd'); g.restore(); }
  }
  // one hard shadow, the way the portfolio draws its worlds
  g.fillStyle = shade; g.globalAlpha = 0.78; g.beginPath(); g.arc(0, 0, R * 1.05, 0, TAU); g.arc(-R * 0.4, -R * 0.38, R * 1.06, 0, TAU, true); g.fill('evenodd'); g.globalAlpha = 1;
  g.restore();
  g.lineWidth = 2.6 * S; g.strokeStyle = '#05040c'; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke();
  g.lineWidth = 1.8 * S; g.strokeStyle = air(b.skin); g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, R - 2.6 * S, Math.PI * 0.86, Math.PI * 1.62); g.stroke();
  shelf.set(key, c);
  return c;
}

export function glow(g: Pen, x: number, y: number, r: number, R: number, colour: string, a: number) {
  const q = g.createRadialGradient(x, y, r, x, y, R);
  q.addColorStop(0, colour); q.addColorStop(1, 'transparent');
  g.globalAlpha = a; g.fillStyle = q; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); g.globalAlpha = 1;
}
export function blackHole(g: Pen, x: number, y: number, r: number, t: number) {
  glow(g, x, y, r, r * 5.2, 'rgba(255,120,50,.55)', 1);
  const disc = (front: boolean) => {
    g.save(); g.translate(x, y); g.rotate(-0.28); g.scale(1, 0.26);
    for (let i = 0; i < 6; i++) { const q = r * (1.55 + i * 0.3); g.strokeStyle = ['#fff2d8', '#ffd08a', '#ffa552', '#ff7a35', '#c9482c', '#7a2430'][i]; g.lineWidth = r * 0.34; g.globalAlpha = 0.95 - i * 0.12; g.beginPath(); g.arc(0, 0, q, front ? 0 : Math.PI, front ? Math.PI : TAU); g.stroke(); }
    g.globalAlpha = 0.8; g.strokeStyle = '#fff'; g.lineWidth = r * 0.12;
    for (let i = 0; i < 5; i++) { const q = r * (1.6 + i * 0.31), a = (t * (3.4 - i * 0.5) + i * 1.9) % TAU, b = Math.min(front ? Math.PI : TAU, a + 0.5); if (a > (front ? 0 : Math.PI) && a < (front ? Math.PI : TAU)) { g.beginPath(); g.arc(0, 0, q, a, b); g.stroke(); } }
    g.restore();
  };
  disc(false);
  // light from behind the hole, bent up and over it
  g.lineWidth = r * 0.3; g.strokeStyle = '#ffb066'; g.globalAlpha = 0.75; g.beginPath(); g.arc(x, y, r * 1.24, 0, TAU); g.stroke();
  g.globalAlpha = 1; g.fillStyle = '#000'; g.beginPath(); g.arc(x, y, r * 1.12, 0, TAU); g.fill();
  g.lineWidth = 2; g.strokeStyle = '#fff6e6'; g.beginPath(); g.arc(x, y, r * 1.12, 0, TAU); g.stroke();
  disc(true);
}
export function antiMatter(g: Pen, x: number, y: number, r: number, t: number) {
  glow(g, x, y, r * 0.5, r * 3, 'rgba(120,120,255,.5)', 1);
  g.strokeStyle = '#a9b8ff';
  for (let i = 0; i < 4; i++) { const k = (t * 0.35 + i / 4) % 1; g.globalAlpha = (1 - k) * 0.7; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, r + k * r * 1.9, 0, TAU); g.stroke(); }
  g.globalAlpha = 1; g.fillStyle = '#14104a'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); g.strokeStyle = '#7f8cff'; g.lineWidth = 2;
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + t * 0.4; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.25, y + Math.sin(a) * r * 0.25); g.quadraticCurveTo(x + Math.cos(a + 0.5) * r * 0.7, y + Math.sin(a + 0.5) * r * 0.7, x + Math.cos(a + 0.35) * r, y + Math.sin(a + 0.35) * r); g.stroke(); }
  g.restore();
  g.lineWidth = 3; g.strokeStyle = '#dfe6ff'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r * 0.2 + Math.sin(t * 5) * 1.5, 0, TAU); g.fill();
}
export function wormhole(g: Pen, x: number, y: number, r: number, t: number, colour: string) {
  glow(g, x, y, r * 0.6, r * 2.2, colour, 0.5);
  g.fillStyle = '#0a0720'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip();
  for (let i = 0; i < 6; i++) { const k = 1 - (t * 0.4 + i / 6) % 1; g.strokeStyle = colour; g.globalAlpha = k; g.lineWidth = 3 * k + 0.5; g.beginPath(); g.ellipse(x, y, r * k, r * k * 0.9, t + i, 0.3, TAU - 0.5); g.stroke(); }
  g.restore();
  g.globalAlpha = 1; g.lineWidth = 3.5; g.strokeStyle = colour; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
}
export function crystal(g: Pen, x: number, y: number, t: number, taken: boolean) {
  const w = 10 * Math.max(0.25, Math.abs(Math.cos(t * 1.6 + x))), h = 16;
  if (!taken) glow(g, x, y, 0, 34, 'rgba(255,214,120,.55)', 1);
  g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + w, y); g.lineTo(x, y + h); g.lineTo(x - w, y); g.closePath();
  g.lineWidth = 2.4;
  if (taken) { g.globalAlpha = 0.35; g.strokeStyle = '#ffd98a'; g.stroke(); g.globalAlpha = 1; return; }
  g.strokeStyle = '#05040c'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#ffcf6b'; g.fill();
  g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + w, y); g.lineTo(x, y + h * 0.1); g.closePath(); g.fillStyle = '#fff0c4'; g.fill();
}
export function rock(g: Pen, x: number, y: number, r: number, t: number) {
  const rnd = rng(Math.round(x * 13 + y * 7));
  g.save(); g.translate(x, y); g.rotate(rnd() * 6 + t * (rnd() - 0.5) * 0.5);
  const pts = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * TAU, q = r * (0.82 + rnd() * 0.24); return [Math.cos(a) * q, Math.sin(a) * q]; });
  const trace = () => { g.beginPath(); pts.forEach(([a, b]) => g.lineTo(a, b)); g.closePath(); };
  trace(); g.lineWidth = 4; g.strokeStyle = '#05040c'; g.stroke(); g.fillStyle = '#7d6b78'; g.fill();
  g.save(); g.clip(); g.fillStyle = '#51435a'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc((rnd() - 0.5) * r * 1.3, (rnd() - 0.5) * r * 1.3, r * (0.12 + rnd() * 0.16), 0, TAU); g.fill(); } g.restore();
  g.lineWidth = 1.6; g.strokeStyle = 'rgba(255,215,190,.65)'; g.beginPath(); pts.slice(4, 8).forEach(([a, b]) => g.lineTo(a * 0.92, b * 0.92)); g.stroke();
  g.restore();
}
export function ship(g: Pen, x: number, y: number, a: number, flame: number, t: number) {
  g.save(); g.translate(x, y); g.rotate(a);
  if (flame > 0) { const l = 16 + flame * 26 + Math.sin(t * 60) * 4; g.fillStyle = '#ff8a3d'; g.beginPath(); g.moveTo(-9, -5); g.lineTo(-9 - l, 0); g.lineTo(-9, 5); g.fill(); g.fillStyle = '#fff2c9'; g.beginPath(); g.moveTo(-9, -2.6); g.lineTo(-9 - l * 0.55, 0); g.lineTo(-9, 2.6); g.fill(); }
  g.lineJoin = 'round'; g.lineWidth = 4.5; g.strokeStyle = '#05040c';
  const hull = () => { g.beginPath(); g.moveTo(17, 0); g.quadraticCurveTo(9, -8, -9, -7); g.lineTo(-9, 7); g.quadraticCurveTo(9, 8, 17, 0); g.closePath(); };
  const fins = () => { g.beginPath(); g.moveTo(-3, -6); g.lineTo(-13, -13); g.lineTo(-10, 0); g.lineTo(-13, 13); g.lineTo(-3, 6); g.closePath(); };
  fins(); g.stroke(); hull(); g.stroke(); fins(); g.fillStyle = '#ff8a3d'; g.fill(); hull(); g.fillStyle = '#f6efe6'; g.fill();
  g.fillStyle = '#2a6fb8'; g.beginPath(); g.arc(4, 0, 3.4, 0, TAU); g.fill();
  g.restore();
}
