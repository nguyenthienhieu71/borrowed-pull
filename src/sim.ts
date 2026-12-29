// The whole game rests on this file: one ship, inverse-square gravity, bodies on rails.
// Fixed step and no randomness, so the same throw always gives the same flight.

export const W = 1600, H = 900, DT = 1 / 120, LONGEST = 32;
export const CATCH = 44, CRYSTAL = 27;
const EDGE = 460;

export type Kind = 'planet' | 'hole' | 'anti';
export interface Body {
  kind: Kind; r: number; mu: number; skin: string;
  x: number; y: number;                                           // centre, or centre of the orbit
  R?: number; T?: number; at?: number;                            // orbit radius, period in seconds (negative: the other way), starting angle
  around?: number;                                                // index of the body it circles, otherwise it circles (x, y)
}
export interface Level {
  id: string; bodies: Body[]; rocks: [number, number, number][]; worms: [number, number, number, number][];
  start: [number, number]; goal: [number, number]; tank: number; crystals: [number, number][]; solve: [number, number];
}
export type Status = 'fly' | 'home' | 'crash' | 'swallowed' | 'lost';
export interface Flight { x: number; y: number; vx: number; vy: number; t: number; own: number; status: Status; got: number; hit: number; jumped: number }

export const WORM = 36;

export function where(bodies: Body[], i: number, t: number): [number, number] {
  const b = bodies[i];
  if (!b.R || !b.T) return [b.x, b.y];
  const [cx, cy] = b.around === undefined ? [b.x, b.y] : where(bodies, b.around, t), a = (b.at ?? 0) + t * 2 * Math.PI / b.T;
  return [cx + Math.cos(a) * b.R, cy + Math.sin(a) * b.R];
}

const acc: [number, number] = [0, 0];
function pull(spots: Float64Array, bodies: Body[], x: number, y: number) {
  let ax = 0, ay = 0;
  for (let i = 0; i < bodies.length; i++) {
    const dx = spots[i * 2] - x, dy = spots[i * 2 + 1] - y, d2 = dx * dx + dy * dy, k = bodies[i].mu / (d2 * Math.sqrt(d2));
    ax += dx * k; ay += dy * k;
  }
  acc[0] = ax; acc[1] = ay;
}
export function gravity(level: Level, x: number, y: number, t: number): [number, number] {
  const s = new Float64Array(level.bodies.length * 2);
  level.bodies.forEach((_, i) => { [s[i * 2], s[i * 2 + 1]] = where(level.bodies, i, t); });
  pull(s, level.bodies, x, y);
  return [acc[0], acc[1]];
}

export const launch = (level: Level, vx: number, vy: number): Flight => ({ x: level.start[0], y: level.start[1], vx, vy, t: 0, own: 0, status: 'fly', got: 0, hit: -1, jumped: 0 });

/** One step of velocity Verlet. `spots` is scratch space the caller keeps between steps. */
export function step(level: Level, f: Flight, spots: Float64Array) {
  const { bodies } = level;
  for (let i = 0; i < bodies.length; i++) if (f.t === 0 || bodies[i].R) { const p = where(bodies, i, f.t); spots[i * 2] = p[0]; spots[i * 2 + 1] = p[1]; }
  pull(spots, bodies, f.x, f.y);
  f.vx += acc[0] * DT / 2; f.vy += acc[1] * DT / 2;
  f.x += f.vx * DT; f.y += f.vy * DT; f.t += DT;
  let slow = 1;
  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i];
    if (b.R) { const p = where(bodies, i, f.t); spots[i * 2] = p[0]; spots[i * 2 + 1] = p[1]; }
    const d = Math.hypot(spots[i * 2] - f.x, spots[i * 2 + 1] - f.y);
    if (d < b.r + 5) { f.status = b.kind === 'hole' ? 'swallowed' : 'crash'; f.hit = i; return; }
    if (b.kind === 'hole') slow *= Math.sqrt(Math.max(0.02, 1 - b.r / d));
  }
  f.own += DT * slow;
  for (const [x, y, r] of level.rocks) if (Math.hypot(x - f.x, y - f.y) < r + 5) { f.status = 'crash'; return; }
  pull(spots, bodies, f.x, f.y);
  f.vx += acc[0] * DT / 2; f.vy += acc[1] * DT / 2;

  for (const [ax, ay, bx, by] of level.worms) {
    const a = Math.hypot(ax - f.x, ay - f.y) < WORM, b = !a && Math.hypot(bx - f.x, by - f.y) < WORM;
    if (a || b) { const v = Math.hypot(f.vx, f.vy) || 1, k = (WORM + 3) / v; f.x = (a ? bx : ax) + f.vx * k; f.y = (a ? by : ay) + f.vy * k; f.jumped++; break; }
  }
  for (let i = 0; i < level.crystals.length; i++) {
    if (!(f.got & 1 << i) && Math.hypot(level.crystals[i][0] - f.x, level.crystals[i][1] - f.y) < CRYSTAL) f.got |= 1 << i;
  }
  if (Math.hypot(level.goal[0] - f.x, level.goal[1] - f.y) < CATCH) f.status = 'home';
  else if (f.t > LONGEST || f.x < -EDGE || f.y < -EDGE || f.x > W + EDGE || f.y > H + EDGE) f.status = 'lost';
}

/** Fly to the end. `trace` receives a point every eighth step. */
export function fly(level: Level, vx: number, vy: number, trace?: number[]): Flight {
  const f = launch(level, vx, vy), spots = new Float64Array(level.bodies.length * 2);
  for (let i = 0; f.status === 'fly'; i++) { if (trace && i % 8 === 0) trace.push(f.x, f.y); step(level, f, spots); }
  return f;
}
export const count = (bits: number) => (bits & 1) + (bits >> 1 & 1) + (bits >> 2 & 1);
