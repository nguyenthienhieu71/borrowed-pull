// Finds out whether a level can be solved, how hard it is, and where the crystals should go.
import { CATCH, H, W, count, fly, launch, step, where, type Level } from './sim.ts';

export const SLOWEST = 70;
export interface Report { share: number; easiest: number; level: Level; turn: number }

/** How far the ship's heading swings over a whole flight, in radians. A straight throw gives 0. */
export function turning(level: Level, vx: number, vy: number) {
  const f = launch(level, vx, vy), spots = new Float64Array(level.bodies.length * 2);
  let was = Math.atan2(vy, vx), sum = 0;
  for (let i = 1; f.status === 'fly'; i++) {
    step(level, f, spots);
    if (i % 6 === 0) { const h = Math.atan2(f.vy, f.vx); let d = h - was; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; sum += Math.abs(d); was = h; }
  }
  return { sum, f };
}

export interface Taste { angles: number; speeds: number; share: [number, number]; easiest: number; turn: [number, number] }
/** Throw in every direction at several speeds, keep the flight that is most fun, and lay the crystals along it. */
export function solve(level: Level, { angles, speeds, share: range, easiest: least, turn }: Taste): Report | null {
  const bare = { ...level, crystals: [] };
  const wins: { a: number; v: number; turn: number }[] = [];
  let easiest = 99;
  for (let i = 0; i < angles; i++) for (let k = 0; k < speeds; k++) {
    const a = i / angles * 2 * Math.PI, v = SLOWEST + (level.tank - 6 - SLOWEST) * (k + 1) / speeds;   // never the very last drop
    const { sum, f } = turning(bare, Math.cos(a) * v, Math.sin(a) * v);
    if (f.status === 'home') { wins.push({ a, v, turn: sum }); easiest = Math.min(easiest, sum); }
  }
  const share = wins.length / (angles * speeds);
  if (share < range[0] || share > range[1] || easiest < least) return null;

  const good = wins.filter((w) => w.turn >= turn[0] && w.turn <= turn[1]).sort((p, q) => q.turn - p.turn);
  for (const w of good.slice(0, 40)) {
    const made = lay(level, w.a, w.v);
    if (made) return { share, easiest, level: made, turn: w.turn };
  }
  return null;
}

/** A solution only counts if a slightly clumsy hand can repeat it. */
export function steady(level: Level, a: number, v: number, da = 0.0045, dv = 1.5) {
  for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const s = v + j * dv, q = a + i * da, f = fly(level, Math.cos(q) * s, Math.sin(q) * s);
    if (f.status !== 'home' || count(f.got) !== level.crystals.length) return false;
  }
  return true;
}
function lay(level: Level, a: number, v: number): Level | null {
  const vx = +(Math.cos(a) * v).toFixed(2), vy = +(Math.sin(a) * v).toFixed(2);
  const path: number[] = [], f = fly({ ...level, crystals: [] }, vx, vy, path), n = path.length / 2;
  if (f.status !== 'home') return null;
  const spots: [number, number][] = [];
  for (let i = 0; i < n && spots.length < 3; i++) {
    if (i / n < (spots.length + 1) / 4 + 0.02) continue;
    const x = Math.round(path[i * 2]), y = Math.round(path[i * 2 + 1]);
    if (x < 50 || y < 90 || x > W - 50 || y > H - 60) continue;
    if (Math.hypot(x - level.goal[0], y - level.goal[1]) < CATCH + 60 || Math.hypot(x - level.start[0], y - level.start[1]) < 110) continue;
    if (spots.some((s) => Math.hypot(s[0] - x, s[1] - y) < 100)) continue;
    // moving bodies must not run the crystals over
    if (level.bodies.some((b, j) => Array.from({ length: b.R ? 40 : 1 }, (_, k) => where(level.bodies, j, k * 0.4)).some(([p, q]) => Math.hypot(p - x, q - y) < b.r + 24))) continue;
    spots.push([x, y]);
  }
  if (spots.length < 3) return null;
  const made: Level = { ...level, crystals: spots, solve: [vx, vy] };
  return steady(made, Math.atan2(vy, vx), Math.hypot(vx, vy)) ? made : null;
}
