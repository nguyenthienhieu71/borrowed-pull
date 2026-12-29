import { solve } from './search.ts';
import { rng } from './seed.ts';
import { H, type Body, type Level } from './sim.ts';

/** One new universe a day, the same for everyone. Sketches are drawn from the date until the solver accepts one. */
export function daily(date: string): Level {
  let seed = 2166136261;
  for (const c of date) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  const rnd = rng(seed), pick = <T>(a: T[]) => a[Math.floor(rnd() * a.length)], between = (a: number, b: number) => a + rnd() * (b - a), round = Math.round;
  const skins = ['rock', 'gas', 'ocean', 'ice', 'lava', 'leaf', 'candy'];
  let easy: Level | null = null;
  for (let i = 0; i < 160; i++) {
    const start: [number, number] = [round(between(150, 260)), round(between(160, 760))], goal: [number, number] = [round(between(1300, 1450)), round(between(160, 760))];
    const bodies: Body[] = [], n = pick([2, 2, 3, 3]);
    for (let k = 0; k < n; k++) {
      const special = k === 0 ? rnd() : 1, r = special < 0.3 ? round(between(26, 34)) : round(between(46, 84));
      const b: Body = { kind: special < 0.3 ? 'hole' : special < 0.42 ? 'anti' : 'planet', skin: special < 0.3 ? 'hole' : special < 0.42 ? 'anti' : pick(skins), r,
        x: round(420 + (k + 0.5) / n * 760 + between(-70, 70)), y: round(between(210, 690)), mu: round((special < 0.3 ? between(9, 14) : r * between(0.085, 0.12)) * 1e6) };
      if (b.kind === 'anti') b.mu *= -0.8;
      if (bodies.every((o) => Math.hypot(o.x - b.x, o.y - b.y) > o.r + b.r + 90)) bodies.push(b);
    }
    if (rnd() < 0.45 && bodies.length) {
      const j = Math.floor(rnd() * bodies.length), R = bodies[j].r + between(90, 150);
      if (bodies.every((o, q) => q === j || Math.hypot(o.x - bodies[j].x, o.y - bodies[j].y) > R + o.r + 40)) bodies.push({ kind: 'planet', skin: 'moon', r: round(between(20, 28)), mu: round(between(1.6, 2.8) * 1e6), x: 0, y: 0, around: j, R: round(R), T: +(between(6, 13) * (rnd() < 0.5 ? -1 : 1)).toFixed(1), at: +between(0, 6.28).toFixed(2) });
    }
    const rocks: Level['rocks'] = [];
    if (rnd() < 0.5) { const x = between(660, 940), gap = between(200, 700); for (let y = 60; y < H; y += 88) if (Math.abs(y - gap) > 130) { const o: [number, number, number] = [round(x + between(-16, 16)), round(y), round(between(18, 30))]; if (bodies.every((b) => Math.hypot(b.x - o[0], b.y - o[1]) > b.r + (b.R ?? 0) + 60 && !(b.around !== undefined && Math.hypot(bodies[b.around].x - o[0], bodies[b.around].y - o[1]) < b.R! + 80))) rocks.push(o); } }
    const level: Level = { id: 'daily', start, goal, tank: 390, bodies, rocks, worms: [], crystals: [], solve: [0, 0] };
    const near = bodies.some((b) => b.around === undefined && (Math.hypot(b.x - start[0], b.y - start[1]) < b.r + 150 || Math.hypot(b.x - goal[0], b.y - goal[1]) < b.r + 130));
    if (near) continue;
    const r = solve(level, { angles: 150, speeds: 6, share: [0.0015, 0.045], easiest: 0.45, turn: [1.1, 6] });
    if (r) return r.level;
    if (!easy && i > 60) easy = solve(level, { angles: 150, speeds: 6, share: [0.001, 0.2], easiest: 0, turn: [0.5, 9] })?.level ?? null;
    if (easy && i > 110) return easy;
  }
  throw new Error(`no level for ${date}`);
}
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
