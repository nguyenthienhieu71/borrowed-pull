import './style.css';
import LEVELS from './levels.json';
import { today } from './daily.ts';
import { air, antiMatter, blackHole, crystal, glow, planet, rock, ship, wormhole } from './paint.ts';
import { rng } from './seed.ts';
import { CATCH, DT, H, W, WORM, count, fly, gravity, launch, step, where, type Flight, type Level } from './sim.ts';
import * as sound from './sound.ts';
import { current, heading, num, setLang, t, type Key } from './words.ts';

const levels = LEVELS as unknown as Level[];
const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)), TAU = Math.PI * 2;
const canvas = $<HTMLCanvasElement>('#field'), g = canvas.getContext('2d')!;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// one colour for each universe's own spacetime
const TINT: Record<string, string> = { fall: '#ff9d5c', cat: '#ffc27a', diver: '#5fc4ff', pixel: '#b8a4ff', robot: '#ff8f5a', bones: '#d8c3a5', maple: '#ff9a4d', octo: '#f09ad6', paper: '#ffe2b8', anti: '#8fa2ff', dragon: '#ff6a3a', stars: '#a78bff', hyper: '#6ef0c8', free: '#ffd35c', daily: '#8fdcff' };

/* ---------- what is remembered ---------- */
interface Saved { best: Record<string, number>; daily: Record<string, { gems: number; throws: number }> }
let saved: Saved = { best: {}, daily: {} };
try { const s = JSON.parse(localStorage.getItem('muon-luc') ?? 'null') as Saved | null; if (s?.best && s.daily) saved = s; } catch { /* start afresh */ }
const save = () => { try { localStorage.setItem('muon-luc', JSON.stringify(saved)); } catch { /* fine */ } };
const reached = () => levels.reduce((n, l, i) => (l.id in saved.best ? i + 1 : n), 0);
const open = (i: number) => i <= reached() + 1;                      // one ahead, so nobody is ever stuck

/* ---------- state ---------- */
type Scene = 'map' | 'aim' | 'fly' | 'dead' | 'done';
let scene: Scene = 'map', level = levels[0], date = '';
let flight: Flight = launch(level, 0, 0), spots = new Float64Array(8), clock = 0, bank = 0, rate = 1, throws = 0, spent = 0, firstSpeed = 0, burnt = 0, flame = 0, shake = 0, since = 0, fast = false, hinted = false;
let trail: number[] = [], ghosts: number[][] = [], hint: number[] = [];
let aim: { vx: number; vy: number } | null = null, drag: { id: number; x: number; y: number } | null = null;
let sparks: { x: number; y: number; vx: number; vy: number; life: number; c: string; r: number }[] = [];
const faces = new Map<string, HTMLImageElement>();
const face = (id: string) => { let i = faces.get(id); if (!i) { i = new Image(); i.src = `./img/${id}.webp`; faces.set(id, i); } return i; };
const who = () => (level.id === 'daily' ? levels[[...date].reduce((n, c) => n * 31 + c.charCodeAt(0) >>> 0, 7) % levels.length].id : level.id);

/* ---------- the view: turned on its side on a tall screen ---------- */
let vw = 1, vh = 1, dpr = 1, k = 1, tall = false, ox = 0, oy = 0;
function fit() {
  vw = innerWidth; vh = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr);
  tall = vh > vw * 1.1;
  const top = 58, low = tall ? 76 : 20, w = tall ? H : W, h = tall ? W : H;
  k = Math.min(vw / w, (vh - top - low) / h); ox = (vw - w * k) / 2; oy = top + (vh - top - low - h * k) / 2;
  sky = null;
}
const view = () => (tall ? g.setTransform(0, -k * dpr, k * dpr, 0, ox * dpr, (oy + W * k) * dpr) : g.setTransform(k * dpr, 0, 0, k * dpr, ox * dpr, oy * dpr));
const toWorld = (x: number, y: number): [number, number] => (tall ? [W - (y - oy) / k, (x - ox) / k] : [(x - ox) / k, (y - oy) / k]);
const turnToWorld = (x: number, y: number): [number, number] => (tall ? [-y / k, x / k] : [x / k, y / k]);
/** draw something that must stay upright whichever way the field lies */
const upright = (x: number, y: number, f: () => void) => { g.save(); g.translate(x, y); if (tall) g.rotate(Math.PI / 2); f(); g.restore(); };

let sky: HTMLCanvasElement | null = null;
function backdrop() {
  if (sky) return sky;
  sky = document.createElement('canvas'); sky.width = canvas.width; sky.height = canvas.height;
  const s = sky.getContext('2d')!, rnd = rng(level.id.length * 99 + level.id.charCodeAt(0)), w = sky.width, h = sky.height, tint = TINT[level.id];
  s.fillStyle = '#07050f'; s.fillRect(0, 0, w, h);
  for (let i = 0; i < 5; i++) { const x = rnd() * w, y = rnd() * h, r = Math.max(w, h) * (0.25 + rnd() * 0.3), q = s.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, i % 2 ? tint : '#4a35a8'); q.addColorStop(1, 'transparent'); s.globalAlpha = 0.1; s.fillStyle = q; s.fillRect(0, 0, w, h); }
  for (let i = 0; i < w * h / 5200; i++) { const m = rnd() ** 5; s.globalAlpha = 0.25 + m * 0.75; s.fillStyle = ['#fff', '#ffdcb8', '#bcd4ff'][i % 3]; s.beginPath(); s.arc(rnd() * w, rnd() * h, (0.5 + m * 1.5) * dpr, 0, TAU); s.fill(); }
  s.globalAlpha = 1;
  return sky;
}
/** The rubber sheet. Every crossing is pulled toward what is heavy, and pushed from what repels. */
function sheet(time: number) {
  const { bodies } = level, at = bodies.map((_, i) => where(bodies, i, time)), gap = 50;
  const c = [toWorld(0, 0), toWorld(vw, vh)], x0 = Math.floor((Math.min(c[0][0], c[1][0]) - 60) / gap), x1 = Math.ceil((Math.max(c[0][0], c[1][0]) + 60) / gap), y0 = Math.floor((Math.min(c[0][1], c[1][1]) - 60) / gap), y1 = Math.ceil((Math.max(c[0][1], c[1][1]) + 60) / gap);
  const p: number[] = [], n = x1 - x0 + 1;
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
    let x = i * gap, y = j * gap, ax = 0, ay = 0;
    bodies.forEach((b, q) => { const dx = at[q][0] - x, dy = at[q][1] - y, d = Math.hypot(dx, dy) || 1, s = clamp(b.mu * 0.085 / (d * d + b.r * b.r * 0.6), -90, d * 0.72); ax += dx / d * s; ay += dy / d * s; });
    x += ax; y += ay; p.push(x, y);
  }
  g.strokeStyle = TINT[level.id]; g.lineWidth = 1.1; g.globalAlpha = 0.3; g.beginPath();
  for (let j = 0; j <= y1 - y0; j++) for (let i = 0; i < n; i++) { const q = (j * n + i) * 2; if (i) g.lineTo(p[q], p[q + 1]); else g.moveTo(p[q], p[q + 1]); }
  for (let i = 0; i < n; i++) for (let j = 0; j <= y1 - y0; j++) { const q = (j * n + i) * 2; if (j) g.lineTo(p[q], p[q + 1]); else g.moveTo(p[q], p[q + 1]); }
  g.stroke(); g.globalAlpha = 1;
}
const heat = (v: number) => { const q = clamp((v - 90) / 480), a = [143, 220, 255], b = [255, 138, 61]; return `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * q)).join()})`; };
function path(p: number[], from = 0, to = p.length) { g.beginPath(); for (let i = from; i < to; i += 2) { if (i > from && Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]) < 130) g.lineTo(p[i], p[i + 1]); else g.moveTo(p[i], p[i + 1]); } g.stroke(); }

function draw() {
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(backdrop(), 0, 0);
  view();
  if (shake > 0 && !calm) g.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  const time = flight.t, { bodies } = level;
  sheet(time);
  g.lineCap = g.lineJoin = 'round';

  // the rails that moving bodies run on
  bodies.forEach((b) => {
    if (!b.R || !b.T) return;
    const [cx, cy] = b.around === undefined ? [b.x, b.y] : where(bodies, b.around, time), a = (b.at ?? 0) + time * TAU / b.T, d = Math.sign(b.T);
    g.strokeStyle = 'rgba(246,239,230,.3)'; g.lineWidth = 1.6; g.setLineDash([4, 10]); g.beginPath(); g.arc(cx, cy, b.R, 0, TAU); g.stroke(); g.setLineDash([]);
    if (scene === 'aim') { const e = a + d * (b.r + 34) / b.R, x = cx + Math.cos(e) * b.R, y = cy + Math.sin(e) * b.R, h = e + d * Math.PI / 2; g.strokeStyle = '#f6efe6'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - Math.cos(h - 0.6) * 13, y - Math.sin(h - 0.6) * 13); g.lineTo(x, y); g.lineTo(x - Math.cos(h + 0.6) * 13, y - Math.sin(h + 0.6) * 13); g.stroke(); }
  });
  ghosts.forEach((p, i) => { g.strokeStyle = '#f6efe6'; g.globalAlpha = 0.1 + 0.16 * (i + 1) / ghosts.length; g.lineWidth = 1.8; path(p); const n = p.length; g.beginPath(); g.moveTo(p[n - 2] - 6, p[n - 1] - 6); g.lineTo(p[n - 2] + 6, p[n - 1] + 6); g.moveTo(p[n - 2] + 6, p[n - 1] - 6); g.lineTo(p[n - 2] - 6, p[n - 1] + 6); g.stroke(); });
  if (hint.length) { g.globalAlpha = 0.55 + 0.25 * Math.sin(clock * 4); g.strokeStyle = '#ffcf6b'; g.lineWidth = 5; path(hint); }
  g.globalAlpha = 1;

  level.worms.forEach(([ax, ay, bx, by], i) => {
    const c = ['#6ef0c8', '#ff9fd0'][i % 2];
    g.strokeStyle = c; g.globalAlpha = 0.28; g.lineWidth = 2; g.setLineDash([2, 12]); g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 - 130, bx, by); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    wormhole(g, ax, ay, WORM, clock, c); wormhole(g, bx, by, WORM, clock + 3, c);
  });
  level.rocks.forEach(([x, y, r]) => rock(g, x, y, r, clock));
  bodies.forEach((b, i) => {
    const [x, y] = where(bodies, i, time);
    if (b.kind === 'hole') blackHole(g, x, y, b.r, clock);
    else if (b.kind === 'anti') antiMatter(g, x, y, b.r, clock);
    else { glow(g, x, y, b.r * 0.9, b.r * 1.7, air(b.skin), 0.3); const c = planet(b), s = (c.width / 2.2); g.drawImage(c, x - s / 2, y - s / 2, s, s); }
  });
  level.crystals.forEach(([x, y], i) => upright(x, y, () => crystal(g, 0, 0, clock + x, !!(flight.got & 1 << i))));

  // the one waiting to be fetched, calling
  const [hx, hy] = level.goal, saved1 = flight.status === 'home';
  if (!saved1) for (let i = 0; i < 3; i++) { const q = (clock * 0.45 + i / 3) % 1; g.globalAlpha = (1 - q) * 0.6; g.strokeStyle = '#f6efe6'; g.lineWidth = 2; g.beginPath(); g.arc(hx, hy, CATCH + q * 46, 0, TAU); g.stroke(); }
  g.globalAlpha = 1; g.strokeStyle = TINT[level.id]; g.lineWidth = 2.5; g.setLineDash([9, 9]); g.lineDashOffset = -clock * 14; g.beginPath(); g.arc(hx, hy, CATCH, 0, TAU); g.stroke(); g.setLineDash([]);
  const img = face(who());
  if (img.complete && img.naturalWidth) upright(hx, hy + Math.sin(clock * 1.4) * 5, () => { g.rotate(Math.sin(clock * 0.7) * 0.22); const s = saved1 ? 136 : 122; g.drawImage(img, -s / 2, -s / 2, s, s); });

  // the trail remembers how fast it was
  if (trail.length > 6) { g.lineWidth = 4; for (let i = 3; i < trail.length; i += 3) { if (Math.hypot(trail[i] - trail[i - 3], trail[i + 1] - trail[i - 2]) > 130) continue; g.globalAlpha = scene === 'map' ? 0.6 * i / trail.length : 0.35 + 0.65 * i / trail.length; g.strokeStyle = heat(trail[i + 2]); g.beginPath(); g.moveTo(trail[i - 3], trail[i - 2]); g.lineTo(trail[i], trail[i + 1]); g.stroke(); } g.globalAlpha = 1; }

  // looking ahead, but only a little
  if (aim) {
    const f = { ...flight, vx: flight.vx + aim.vx, vy: flight.vy + aim.vy }, s = new Float64Array(bodies.length * 2), n = 200;
    g.fillStyle = '#ffcf6b';
    for (let i = 0; i < n && f.status === 'fly'; i++) { step(level, f, s); if (i % 11 === 5) { g.globalAlpha = 1 - i / n * 0.85; g.beginPath(); g.arc(f.x, f.y, 4 - 2 * i / n, 0, TAU); g.fill(); } }
    g.globalAlpha = 1;
    const v = Math.hypot(aim.vx, aim.vy), a = Math.atan2(aim.vy, aim.vx), l = 24 + v * 0.3, x = flight.x - Math.cos(a) * l, y = flight.y - Math.sin(a) * l;
    g.strokeStyle = '#ff8a3d'; g.lineWidth = 6 - 3 * v / level.tank; g.beginPath(); g.moveTo(flight.x - Math.sin(a) * 13, flight.y + Math.cos(a) * 13); g.lineTo(x, y); g.lineTo(flight.x + Math.sin(a) * 13, flight.y - Math.cos(a) * 13); g.stroke();
    upright(x, y, () => { const deg = (Math.round(-(a - (tall ? -Math.PI / 2 : 0)) * 180 / Math.PI) % 360 + 360) % 360, text = `${num(v)}  ${deg}°`; g.font = '600 19px "Be Vietnam Pro",sans-serif'; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = '#07050f'; g.strokeText(text, 0, 34); g.fillStyle = '#f6efe6'; g.fillText(text, 0, 34); });
  }
  if (scene === 'aim') { g.strokeStyle = 'rgba(255,138,61,.75)'; g.lineWidth = 2.5; g.beginPath(); g.arc(level.start[0], level.start[1], 30 + (drag || calm ? 0 : Math.sin(clock * 3) * 3), 0, TAU); g.stroke(); }
  if (flight.status === 'fly') {
    const a = aim && scene === 'aim' ? Math.atan2(aim.vy, aim.vx) : flight.vx || flight.vy ? Math.atan2(flight.vy, flight.vx) : Math.atan2(level.goal[1] - level.start[1], level.goal[0] - level.start[0]);
    ship(g, flight.x, flight.y, a, flame, clock);
    if (scene === 'fly' && (flight.x < 0 || flight.y < 0 || flight.x > W || flight.y > H)) {
      const x = clamp(flight.x, 24, W - 24), y = clamp(flight.y, 24, H - 24), q = Math.atan2(flight.y - y, flight.x - x);
      g.fillStyle = '#ff8a3d'; g.beginPath(); g.moveTo(x + Math.cos(q) * 16, y + Math.sin(q) * 16); g.lineTo(x + Math.cos(q + 2.4) * 13, y + Math.sin(q + 2.4) * 13); g.lineTo(x + Math.cos(q - 2.4) * 13, y + Math.sin(q - 2.4) * 13); g.fill();
    }
  }
  sparks.forEach((s) => { g.globalAlpha = clamp(s.life); g.fillStyle = s.c; g.beginPath(); g.arc(s.x, s.y, s.r * clamp(s.life), 0, TAU); g.fill(); });
  g.globalAlpha = 1;
}
function burst(x: number, y: number, n: number, colours: string[], push = 220) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = Math.random() ** 0.6 * push; sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + Math.random() * 0.8, c: colours[i % colours.length], r: 2 + Math.random() * 4 }); } }

/* ---------- words on the page ---------- */
const say = (s: string) => { $('#say').textContent = s; };
const gems = (n: number) => `${'◆'.repeat(n)}<s>${'◇'.repeat(3 - n)}</s>`;
const title = (id: string) => (id === 'daily' ? t('n.daily', { d: date.split('-').reverse().slice(0, 2).join('/') }) : t(`n.${id}` as Key));
function hud() {
  const left = Math.max(0, level.tank - spent - (aim ? Math.hypot(aim.vx, aim.vy) : 0));
  $('#fuel').style.transform = `scaleX(${left / level.tank})`;
  const n = count(flight.got), box = $('#gems');
  if (box.dataset.n !== String(n) + current()) { box.dataset.n = String(n) + current(); box.innerHTML = gems(n); box.setAttribute('aria-label', t('got', { n })); }
  if (level.bodies.some((b) => b.kind === 'hole')) { $('#own').textContent = t('sec', { n: num(flight.own, 1) }); $('#there').textContent = t('sec', { n: num(flight.t, 1) }); }
}
function map() {
  $('#start').textContent = t(reached() ? 'resume' : 'play'); $('#daily').textContent = t('daily');
  $('#worlds').replaceChildren(...levels.map((l, i) => {
    const li = document.createElement('li'), b = document.createElement('button'), n = saved.best[l.id] ?? 0;
    b.type = 'button'; b.className = 'world'; b.disabled = !open(i);
    const full = t(`n.${l.id}` as Key).split(', ')[1], short = i ? full.replace(/^vũ trụ |^the | universe$/g, '') : full;
    b.innerHTML = `<img src="./img/${l.id}.webp" width="420" height="420" alt="" loading="lazy"><b></b><i aria-hidden="true">${l.id in saved.best ? gems(n) : '&nbsp;'}</i>`;
    b.querySelector('b')!.textContent = short[0].toUpperCase() + short.slice(1);
    b.setAttribute('aria-label', `${t(`n.${l.id}` as Key)}, ${open(i) ? t('got', { n }) : t('locked')}`);
    b.onclick = () => play(l);
    li.append(b);
    return li;
  }));
}
function words() {
  document.documentElement.lang = current(); document.title = t('title'); { const [a, b] = heading(), h = $('#title'); h.firstChild!.textContent = a; h.lastElementChild!.textContent = b; }
  document.querySelectorAll<HTMLElement>('[data-t]').forEach((e) => { e.textContent = t(e.dataset.t as Key); });
  $('#lang').setAttribute('aria-label', t('lang')); $('#sound').setAttribute('aria-label', t('sound')); $('#sound').setAttribute('aria-pressed', String(sound.audible()));
  canvas.setAttribute('aria-label', t('field')); $('#worlds').setAttribute('aria-label', t('worlds'));
  $('#name').textContent = title(level.id); $('#throws').textContent = t('throws', { n: throws + 1 });
  map(); if (scene === 'done') finish(); else if (scene === 'aim') say(t(hinted ? 'hint.on' : `h.${level.id}` as Key));
}

/* ---------- playing ---------- */
function ready() {
  scene = 'aim'; flight = launch(level, 0, 0); spots = new Float64Array(level.bodies.length * 2); trail = []; aim = null; drag = null; bank = spent = burnt = flame = 0; rate = 1; aimed = null;
  $('#done').hidden = true; $('#throws').textContent = t('throws', { n: throws + 1 }); $('#hint').hidden = throws < 4 || hinted;
  sound.flight(0, 0); hud();
}
function play(l: Level) {
  sound.wake();
  level = l; throws = 0; ghosts = []; hint = []; hinted = false; sky = null; sparks = [];
  document.body.classList.remove('on-map'); $('#clocks').hidden = !l.bodies.some((b) => b.kind === 'hole');
  ready(); words(); canvas.focus({ preventScroll: true });
}
function toMap() { scene = 'map'; document.body.classList.add('on-map'); $('#done').hidden = true; aim = null; drag = null; ghosts = []; hint = []; sound.flight(0, 0); say(''); map(); attract(); }
let tour = 0;
function attract() { level = levels[tour++ % Math.max(1, Math.min(levels.length, reached() + 3))]; sky = null; flight = launch(level, ...level.solve); spots = new Float64Array(level.bodies.length * 2); trail = []; bank = 0; since = 0; }
function go(v: { vx: number; vy: number }) {
  const s = Math.hypot(v.vx, v.vy);
  if (scene === 'aim') { throws++; flight = launch(level, v.vx, v.vy); scene = 'fly'; firstSpeed = s; say(''); trail = [flight.x, flight.y, s]; }
  else { flight.vx += v.vx; flight.vy += v.vy; burnt += s; }
  spent += s; flame = 1; aim = null; sound.wake(); sound.fire(s / level.tank);
}
function over() {
  since = 0;
  if (flight.status === 'home') { scene = 'done'; sound.flight(0, 0); sound.win(count(flight.got)); burst(flight.x, flight.y, 70, ['#ffcf6b', '#f6efe6', TINT[level.id]], 320);
    const n = count(flight.got);
    if (level.id === 'daily') { const was = saved.daily[date]; if (!was || n > was.gems || (n === was.gems && throws < was.throws)) saved.daily = { [date]: { gems: n, throws } }; }
    else saved.best[level.id] = Math.max(saved.best[level.id] ?? 0, n);
    save(); setTimeout(() => { if (scene === 'done') finish(); }, calm ? 200 : 900); return; }
  scene = 'dead'; sound.flight(0, 0);
  const p: number[] = []; for (let i = 0; i < trail.length; i += 3) p.push(trail[i], trail[i + 1]);
  p.push(flight.x, flight.y); ghosts = [...ghosts.slice(-4), p];
  if (flight.status === 'swallowed') { sound.swallow(); shake = 14; say(t('swallowed', { n: num(flight.own, 1) })); }
  else if (flight.status === 'crash') { sound.crash(); shake = 18; burst(flight.x, flight.y, 46, ['#ff8a3d', '#ffcf6b', '#f6efe6', '#7d6b78']); say(t(flight.hit < 0 ? 'rock' : 'crash')); }
  else say(t('lost'));
}
function finish() {
  const n = count(flight.got), id = who(), last = level.id === levels[levels.length - 1].id && levels.every((l) => l.id in saved.best);
  $<HTMLImageElement>('#face').src = `./img/${id}.webp`;
  $('#done-h').textContent = last ? t('all') : title(level.id); $('#quote').textContent = last ? t('allText') : level.id === 'daily' ? t('dailyText') : t(`q.${id}` as Key);
  const gain = Math.hypot(flight.vx, flight.vy) - firstSpeed - burnt, rows: [Key, string][] = [['r.crystals', `<span class="gem">${gems(n)}</span>`], ['r.throws', num(throws)], ['r.fuel', `${num(spent / level.tank * 100)}%`]];
  if (gain > 5) rows.push(['r.gain', `+${num(gain)}`]);
  if (flight.t - flight.own > 0.05) rows.push(['r.young', t('sec', { n: num(flight.t - flight.own, 2) })]);
  $('#facts').innerHTML = rows.map(([key, v]) => `<div><dt>${t(key)}</dt><dd>${v}</dd></div>`).join('');
  $('#next').textContent = t(level.id === 'daily' ? 'share' : last ? 'map' : 'next');
  const was = $('#done').hidden; $('#done').hidden = false; if (was) $('#next').focus({ preventScroll: true });
}
$('#next').onclick = async () => {
  if (level.id === 'daily') {
    const n = count(flight.got);
    try { await navigator.clipboard.writeText(`${t('title')} ${date}\n${'◆'.repeat(n)}${'◇'.repeat(3 - n)} ${t('throws', { n: throws })}\n${location.href}`); $('#next').textContent = t('copied'); } catch { /* clipboard refused: leave the button as it is */ }
    return;
  }
  const i = levels.findIndex((l) => l.id === level.id);
  if (i + 1 < levels.length) play(levels[i + 1]); else toMap();
};
$('#again').onclick = () => play(level);
$('#start').onclick = () => { const i = levels.findIndex((l) => !(l.id in saved.best)); play(levels[Math.max(0, i)]); };
$('#to-map').onclick = toMap;
$('#lang').onclick = () => { setLang(current() === 'vi' ? 'en' : 'vi'); words(); };
$('#sound').onclick = () => { sound.wake(); sound.mute(sound.audible()); $('#sound').setAttribute('aria-pressed', String(sound.audible())); };
const again = () => { if (scene === 'fly') { const p: number[] = []; for (let i = 0; i < trail.length; i += 3) p.push(trail[i], trail[i + 1]); if (p.length > 4) ghosts = [...ghosts.slice(-4), p]; } if (scene !== 'map') { ready(); say(t(`h.${level.id}` as Key)); } canvas.focus({ preventScroll: true }); };
$('#retry').onclick = again;
$('#fast').onclick = () => { fast = !fast; $('#fast').setAttribute('aria-pressed', String(fast)); };
$('#hint').onclick = () => { const p: number[] = []; fly(level, ...level.solve, p); hint = p.slice(0, Math.floor(p.length / 5) * 2); hinted = true; $('#hint').hidden = true; if (scene !== 'aim') ready(); say(t('hint.on')); };
let worker: Worker | null = null;
$('#daily').onclick = () => {
  if (worker) return;
  sound.wake(); const b = $<HTMLButtonElement>('#daily'), d = today(); b.textContent = t('making');
  worker = new Worker(new URL('./daily.worker.ts', import.meta.url), { type: 'module' });
  const stop = () => { worker?.terminate(); worker = null; };
  worker.onmessage = (e: MessageEvent<Level | { error: string }>) => { stop(); if ('error' in e.data) { b.textContent = t('broken'); return; } b.textContent = t('daily'); date = d; if (scene === 'map') play(e.data); };
  worker.onerror = () => { stop(); b.textContent = t('broken'); };
  worker.postMessage(d);
};

/* ---------- hands ---------- */
const plan = (dx: number, dy: number) => { const [x, y] = turnToWorld(dx, dy), left = level.tank - spent, d = Math.hypot(x, y), v = Math.min(left, d * 1.5); return d < 9 || left <= 0 ? null : { vx: -x / d * v, vy: -y / d * v }; };
canvas.onpointerdown = (e) => { if (scene === 'dead') again(); if (scene !== 'aim' && scene !== 'fly' || drag) return; sound.wake(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); };
canvas.onpointermove = (e) => { if (drag?.id === e.pointerId) { aim = plan(e.clientX - drag.x, e.clientY - drag.y); hud(); } };
canvas.onpointerup = (e) => { if (drag?.id !== e.pointerId) return; drag = null; if (aim) go(aim); hud(); };
canvas.onpointercancel = () => { drag = null; aim = null; };
let aimed: { a: number; v: number } | null = null;
addEventListener('keydown', (e) => {
  if (scene === 'map' || e.ctrlKey || e.metaKey) return;
  if (e.key === 'Escape') { toMap(); $('#start').focus(); return; }
  if (e.key === 'r' || e.key === 'R') { again(); return; }
  if (document.activeElement !== canvas) return;
  if (e.key.startsWith('Arrow') && (scene === 'aim' || scene === 'fly')) {
    e.preventDefault();
    const left = level.tank - spent; if (left <= 0) return;
    aimed ??= { a: Math.atan2(level.goal[1] - flight.y, level.goal[0] - flight.x), v: Math.min(left, scene === 'aim' ? 200 : 40) };
    const s = e.shiftKey ? 0.2 : 1;
    if (e.key === 'ArrowLeft') aimed.a -= 0.02 * s; if (e.key === 'ArrowRight') aimed.a += 0.02 * s;
    if (e.key === 'ArrowUp') aimed.v = Math.min(left, aimed.v + 5 * s); if (e.key === 'ArrowDown') aimed.v = Math.max(10, aimed.v - 5 * s);
    aim = { vx: Math.cos(aimed.a) * aimed.v, vy: Math.sin(aimed.a) * aimed.v }; hud();
  } else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (scene === 'dead') again(); else if (aim) { go(aim); aimed = null; } }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) sound.flight(0, 0); });

/* ---------- time ---------- */
let last = performance.now(), n = 0;
function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now; clock += calm ? dt * 0.3 : dt; since += dt; shake = Math.max(0, shake - dt * 40); flame = Math.max(0, flame - dt * 1.8);
  if (scene === 'fly' || scene === 'map') {
    const thinking = scene === 'fly' && (drag || aim);
    rate += ((thinking ? 0.045 : fast && scene === 'fly' ? 3 : 1.1) - rate) * (1 - Math.exp(-dt * 14));
    bank += dt * rate;
    const got = flight.got, jumped = flight.jumped;
    while (bank >= DT && flight.status === 'fly') { bank -= DT; step(level, flight, spots); if (++n % 4 === 0) trail.push(flight.x, flight.y, Math.hypot(flight.vx, flight.vy)); }
    if (trail.length > 3000) trail.splice(0, 300);
    if (scene === 'fly') {
      if (flight.got !== got) { sound.pick(count(flight.got) - 1); burst(flight.x, flight.y, 18, ['#ffcf6b', '#fff0c4'], 150); }
      if (flight.jumped !== jumped) { sound.jump(); burst(flight.x, flight.y, 16, ['#6ef0c8', '#f6efe6'], 130); }
      const [ax, ay] = gravity(level, flight.x, flight.y, flight.t);
      sound.flight(document.hidden ? 0 : Math.hypot(flight.vx, flight.vy) * clamp(rate, 0.3, 1.2), Math.hypot(ax, ay));
      if (flight.status !== 'fly') over();
      hud();
    } else if (flight.status !== 'fly' && since > 1 + flight.t) attract();
  } else if (scene === 'dead' && since > 1.5) { ready(); }
  sparks = sparks.filter((s) => { s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 1 - dt * 1.6; s.vy *= 1 - dt * 1.6; return s.life > 0; });
  draw();
  requestAnimationFrame(frame);
}
new ResizeObserver(fit).observe(document.documentElement);
fit(); words(); toMap();
requestAnimationFrame(frame);
