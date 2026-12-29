import { describe, expect, it } from 'vitest';
import LEVELS from './levels.json';
import { daily } from './daily.ts';
import { steady, turning } from './search.ts';
import { DT, count, fly, launch, step, where, type Level } from './sim.ts';

const levels = LEVELS as unknown as Level[];
const free = (bodies: Level['bodies']): Level => ({ id: 't', bodies, rocks: [], worms: [], start: [800, 200], goal: [-9999, 0], tank: 400, crystals: [], solve: [0, 0] });

describe('gravity', () => {
  const sun = { kind: 'planet' as const, x: 800, y: 450, r: 20, mu: 9e6, skin: 'rock' };
  it('keeps a circular orbit circular', () => {
    const l = free([sun]), v = Math.sqrt(9e6 / 250), f = launch(l, v, 0), s = new Float64Array(2);
    for (let i = 0; i < 3600 && f.status === 'fly'; i++) { step(l, f, s); expect(Math.abs(Math.hypot(f.x - 800, f.y - 450) - 250)).toBeLessThan(1); }
    expect(f.status).toBe('fly');
  });
  it('conserves energy around a body that stands still', () => {
    const l = free([sun]), f = launch(l, 120, 20), s = new Float64Array(2), e = () => (f.vx ** 2 + f.vy ** 2) / 2 - 9e6 / Math.hypot(f.x - 800, f.y - 450), first = e();
    for (let i = 0; i < 2400; i++) step(l, f, s);
    expect(Math.abs(e() / first - 1)).toBeLessThan(0.01);
  });
  it('lets a moving body give speed away: that is the slingshot', () => {
    const l = { ...free([{ ...sun, x: 800, y: 450, R: 3000, T: -90, at: 0 }]), start: [3500, 500] as [number, number] };
    const [x, y] = where(l.bodies, 0, 0);
    expect([x, y]).toEqual([3800, 450]);
    // seen from the planet the ship leaves as fast as it came; seen from outside it does not
    const f = { ...launch(l, 0, 0), x: 3660, y: 200, vx: 0, vy: 60 }, s = new Float64Array(2), before = Math.hypot(f.vx, f.vy);
    for (let i = 0; i < 700; i++) { f.status = 'fly'; step(l, f, s); if ((f.status as string) === 'crash') break; }
    expect(Math.hypot(f.vx, f.vy)).toBeGreaterThan(before);
  });
  it('flies the same way every time', () => expect(fly(levels[4], 100, -90)).toEqual(fly(levels[4], 100, -90)));
  it('runs a clock near a black hole slow', () => {
    const f = fly(levels.find((l) => l.id === 'dragon')!, ...levels.find((l) => l.id === 'dragon')!.solve);
    expect(f.own).toBeLessThan(f.t - DT);
  });
});

describe.each(levels.map((l) => [l.id, l] as const))('universe %s', (_, l) => {
  it('can be finished with all three crystals in one throw', () => {
    const f = fly(l, ...l.solve);
    expect(f.status).toBe('home'); expect(count(f.got)).toBe(3);
    expect(Math.hypot(...l.solve)).toBeLessThanOrEqual(l.tank);
  });
  it('forgives a slightly clumsy hand', () => expect(steady(l, Math.atan2(l.solve[1], l.solve[0]), Math.hypot(...l.solve))).toBe(true));
  it('cannot be finished without gravity', () => {
    const flat = { ...l, bodies: l.bodies.map((b) => ({ ...b, mu: 0 })), crystals: [] };
    const a = Math.atan2(l.solve[1], l.solve[0]);
    expect(fly(flat, ...l.solve).status).not.toBe('home');
    expect(turning(l, Math.cos(a) * Math.hypot(...l.solve), Math.sin(a) * Math.hypot(...l.solve)).sum).toBeGreaterThan(0.6);
  });
});
it('has fourteen universes', () => expect(levels.length).toBe(14));
describe('the daily universe', () => {
  it.each(['2026-12-30', '2026-12-31', '2027-01-01', '2027-02-17', '2028-02-29'])('%s is solvable and repeatable', (d) => {
    const l = daily(d);
    expect(fly(l, ...l.solve).status).toBe('home'); expect(count(fly(l, ...l.solve).got)).toBe(3);
    expect(daily(d)).toEqual(l);
  }, 60000);
});
