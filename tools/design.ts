// Turns the rough sketches below into finished levels:   node tools/design.ts [id ...]
// Each sketch is shaken until the solver finds a version that needs gravity, is neither trivial nor hopeless,
// and can be repeated by a slightly clumsy hand. The crystals are laid along that flight.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { solve } from '../src/search.ts';
import { rng } from '../src/seed.ts';
import type { Body, Level } from '../src/sim.ts';

type Sketch = Omit<Level, 'crystals' | 'solve'> & { easiest: number; turn: [number, number]; share?: [number, number] };
const M = 1e6;
const p = (x: number, y: number, r: number, mu: number, skin: string, more: Partial<Body> = {}): Body => ({ kind: 'planet', x, y, r, mu: mu * M, skin, ...more });
const hole = (x: number, y: number, r: number, mu: number, more: Partial<Body> = {}): Body => ({ kind: 'hole', x, y, r, mu: mu * M, skin: 'hole', ...more });
const anti = (x: number, y: number, r: number, mu: number, more: Partial<Body> = {}): Body => ({ kind: 'anti', x, y, r, mu: -mu * M, skin: 'anti', ...more });

const sketches: Sketch[] = [
  { id: 'fall', start: [240, 560], goal: [1330, 560], tank: 380, rocks: [], worms: [], easiest: 0.35, turn: [0.6, 1.5], share: [0.006, 0.08], bodies: [p(790, 520, 92, 9, 'rock')] },
  { id: 'cat', start: [200, 260], goal: [1400, 650], tank: 390, rocks: [], worms: [], easiest: 0.5, turn: [1, 2.6], bodies: [p(590, 390, 74, 7, 'gas'), p(1040, 540, 74, 7.5, 'ocean')] },
  { id: 'diver', start: [200, 300], goal: [1000, 140], tank: 420, rocks: [[470, 50, 28], [480, 125, 24], [470, 200, 28], [485, 275, 24]], worms: [], easiest: 0.6, turn: [2, 8], share: [0.001, 0.06], bodies: [p(800, 520, 120, 14, 'ocean')] },
  { id: 'pixel', start: [210, 460], goal: [1380, 430], tank: 380, rocks: [], worms: [], easiest: 0.5, turn: [1, 4], bodies: [p(800, 460, 70, 7, 'candy'), p(0, 0, 26, 2.6, 'moon', { around: 0, R: 210, T: 7, at: 1 })] },
  { id: 'robot', start: [240, 720], goal: [1420, 200], tank: 300, rocks: [], worms: [], easiest: 0.5, turn: [1, 5], share: [0.002, 0.04], bodies: [p(700, 480, 62, 11, 'lava'), p(700, 480, 40, 5.5, 'rock', { R: 330, T: 9, at: 2.6 })] },
  { id: 'bones', start: [180, 220], goal: [1420, 720], tank: 400, worms: [], easiest: 0.5, turn: [1, 5], bodies: [p(560, 610, 70, 8, 'rock'), p(1130, 300, 66, 7.5, 'ice')],
    rocks: [[800, 150, 24], [840, 235, 18], [815, 330, 28], [850, 425, 20], [825, 650, 26], [860, 740, 20], [830, 835, 28]] },
  { id: 'maple', start: [190, 720], goal: [1390, 700], tank: 400, rocks: [], worms: [], easiest: 0.7, turn: [2, 6], bodies: [p(500, 420, 62, 7, 'leaf'), p(840, 640, 56, 6, 'rock'), p(1120, 330, 66, 7.5, 'gas')] },
  { id: 'octo', start: [170, 470], goal: [1440, 470], tank: 400, rocks: [], worms: [], easiest: 0.5, turn: [1, 6], bodies: [p(800, 460, 60, 8, 'candy'), ...[0, 1, 2, 3].map((k) => p(0, 0, 22, 1.7, 'moon', { around: 0, R: 250, T: 11, at: 0.5 + k * Math.PI / 2 }))] },
  { id: 'paper', start: [190, 700], goal: [1380, 220], tank: 380, easiest: 0.4, turn: [1, 6], share: [0.002, 0.05], rocks: [[800, 80, 34], [800, 170, 30], [800, 260, 34], [800, 350, 30], [800, 440, 34], [800, 530, 30], [800, 620, 34], [800, 710, 30], [800, 800, 34], [800, 885, 30]],
    worms: [[560, 240, 1040, 690]], bodies: [p(420, 440, 58, 6.5, 'paper'), p(1240, 470, 60, 6.5, 'paper')] },
  { id: 'anti', start: [180, 450], goal: [1420, 450], tank: 390, rocks: [], worms: [], easiest: 0.7, turn: [1.4, 6], bodies: [anti(800, 450, 60, 9), p(560, 760, 56, 6.5, 'ice'), p(1090, 170, 56, 6.5, 'lava')] },
  { id: 'dragon', start: [230, 640], goal: [330, 250], tank: 400, rocks: [[-40, 445, 40], [35, 440, 34], [110, 450, 40], [185, 440, 36], [262, 448, 40], [338, 440, 36], [412, 450, 38]], worms: [], easiest: 1, turn: [2.2, 5.4], share: [0.0008, 0.06], bodies: [hole(840, 450, 34, 20)] },
  { id: 'stars', start: [180, 250], goal: [1410, 690], tank: 390, rocks: [], worms: [], easiest: 0.5, turn: [1.4, 9], share: [0.0005, 0.06], bodies: [hole(800, 460, 26, 6, { R: 130, T: 8, at: 0 }), hole(800, 460, 26, 6, { R: 130, T: 8, at: Math.PI })] },
  { id: 'hyper', start: [190, 210], goal: [1410, 230], tank: 400, easiest: 0.5, turn: [1.4, 9], share: [0.0005, 0.06], rocks: [[810, 90, 32], [820, 180, 28], [810, 270, 34], [800, 360, 28]],
    worms: [[640, 640, 1090, 700]], bodies: [hole(420, 480, 28, 9), anti(1300, 520, 40, 3)] },
  { id: 'free', start: [170, 450], goal: [1400, 200], tank: 400, rocks: [], worms: [[800, 120, 1360, 740]], easiest: 0.6, turn: [1.6, 10], share: [0.0005, 0.06],
    bodies: [hole(800, 470, 32, 13), p(0, 0, 34, 3.2, 'ocean', { around: 0, R: 270, T: 12, at: 2 }), p(1240, 460, 46, 5, 'gas')] },
];

const file = new URL('../src/levels.json', import.meta.url), want = process.argv.slice(2);
const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) as Level[] : [];
const done = new Map(old.map((l) => [l.id, l]));
for (const [n, s] of sketches.entries()) {
  if (want.length && !want.includes(s.id)) continue;
  const { easiest, turn, share = [0.002, 0.04], ...base } = s, rnd = rng(n * 977 + 13), until = Date.now() + 14000;
  let best = null as ReturnType<typeof solve>, tries = 0;
  while (Date.now() < until && (tries < 80 || !best)) {
    const shake = tries++ ? 1 : 0, j = (k: number) => Math.round((rnd() - 0.5) * 2 * k * shake);
    const level: Level = { ...base, crystals: [], solve: [0, 0], start: [base.start[0] + j(40), base.start[1] + j(60)], goal: [base.goal[0] + j(50), base.goal[1] + j(70)],
      bodies: base.bodies.map((b) => ({ ...b, ...(b.around === undefined && !b.R ? { x: b.x + j(60), y: b.y + j(60) } : { at: (b.at ?? 0) + j(100) / 100 }), mu: Math.round(b.mu * (1 + (rnd() - 0.5) * 0.4 * shake)) })) };
    const r = solve(level, { angles: 240, speeds: 8, share, easiest, turn });
    if (r && (!best || r.easiest + r.turn * 0.3 > best.easiest + best.turn * 0.3)) best = r;
  }
  if (best) done.set(s.id, best.level);
  console.log(s.id.padEnd(7), best ? `tries ${tries}  wins ${(best.share * 100).toFixed(2)}%  easiest turn ${best.easiest.toFixed(2)}  solution turn ${best.turn.toFixed(2)}` : `nothing after ${tries}`);
}
// PART lets several of these run side by side without writing over each other
const lines = sketches.flatMap((s) => (done.has(s.id) ? [JSON.stringify(done.get(s.id))] : []));
writeFileSync(process.env.PART ?? file, `[\n${lines.join(',\n')}\n]\n`);
