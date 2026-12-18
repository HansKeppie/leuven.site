import { expect, it } from 'vitest';
import { chipShop } from '../../../shared/pepas.ts';
import { ChipQueue, guestResponse } from '../../../web/src/game/chipQueue.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid();
function walk(hz: number) {
  const pair = new ChipQueue();
  const frames = [];
  let gap = Infinity,
    speed = 0,
    turn = 0,
    glance = 0,
    closed = 0,
    passes = 0;
  for (let i = 0; i < hz * 40; i++) {
    const prev = pair.walkers.map(({ x, z, heading, at }) => ({ x, z, heading, at }));
    pair.advance(1 / hz, chipShop.approach);
    const [a, b] = pair.walkers;
    gap = Math.min(gap, Math.hypot(a.x - b.x, a.z - b.z));
    for (const [j, w] of pair.walkers.entries()) {
      if (!(chipShop.access(w.u, w.d) ?? nav.positionOpen(w))) closed++;
      speed = Math.max(speed, hz * Math.hypot(w.x - prev[j].x, w.z - prev[j].z));
      turn = Math.max(turn, hz * Math.abs(w.heading - prev[j].heading));
      if (w.at * prev[j].at < 0) passes++;
      if (Math.abs(w.at) < 0.36) glance = Math.max(glance, Math.abs(w.glance));
    }
    if ((i + 1) % (hz / 10) === 0) frames.push([a.x, a.z, a.heading, b.x, b.z, b.heading]);
  }
  expect(closed).toBe(0);
  expect(passes).toBeGreaterThanOrEqual(4);
  expect(gap).toBeGreaterThan(0.66);
  expect(speed).toBeLessThan(1.95);
  expect(turn).toBeLessThan(3.11);
  expect(glance).toBeGreaterThan(0.55);
  return frames;
}

it('passes in both directions without cutting either window or snapping the turn at 30, 60 and 120 Hz', () => {
  const reference = walk(120);
  expect(walk(30)).toEqual(reference);
  expect(walk(60)).toEqual(reference);
});

it('slows, looks across, steps to opposite sides of the sill and returns to the centre line', () => {
  const q = new ChipQueue();
  const [leaving, entering] = q.walkers;
  const move = (seconds: number) => {
    for (let i = 0; i < 60 * seconds; i++) q.advance(1 / 60, chipShop.approach);
  };
  move(2);
  const pace = leaving.pace;
  move(2.4);
  expect(leaving.side).toBeLessThan(-0.36);
  expect(entering.side).toBeGreaterThan(0.36);
  expect(leaving.pace).toBeLessThan(pace * 0.85);
  expect(leaving.glance).toBeGreaterThan(0.55);
  expect(entering.glance).toBeGreaterThan(0.55);
  move(3.6);
  expect(Math.abs(leaving.side) + Math.abs(entering.side)).toBeLessThan(0.02);
  expect(leaving.pace).toBeGreaterThan(pace);
});

it('waits clear with feet still, including when a visitor stops to one side, then resumes once clear', () => {
  for (const u of [-0.35, 0, 0.35]) {
    const q = new ChipQueue();
    const [a, b] = q.walkers;
    for (let i = 0; i < 540; i++) q.advance(1 / 60, chipShop.point(u, 0));
    expect(a.at).toBeLessThan(-0.9);
    expect(b.at).toBeGreaterThan(0.9);
    const before = [a.x, a.z, b.x, b.z];
    for (let i = 0; i < 180; i++) q.advance(1 / 60, chipShop.point(u, 0));
    [a.x, a.z, b.x, b.z].forEach((value, i) => expect(value).toBeCloseTo(before[i], 2));
    for (let i = 0; i < 360; i++) q.advance(1 / 60, chipShop.approach);
    expect(a.at).toBeGreaterThan(2);
    expect(b.at).toBeLessThan(-1.6);
  }
});

it('keeps separation when the visitor stops on the corner or at the game arrival point', () => {
  let gap = Infinity,
    clearance = Infinity;
  for (const [u, d] of [
    [0, -1.84],
    [0, 2],
    [0.3, 1.4],
    [0.45, 1.8],
    [-0.35, -1.4],
  ]) {
    const q = new ChipQueue();
    const p = chipShop.point(u, d);
    for (let i = 0; i < 1000; i++) {
      q.advance(1 / 30, p);
      const [a, b] = q.walkers;
      gap = Math.min(gap, Math.hypot(a.x - b.x, a.z - b.z));
      for (const w of q.walkers) clearance = Math.min(clearance, Math.hypot(w.x - p.x, w.z - p.z));
    }
  }
  expect(gap).toBeGreaterThan(0.66);
  expect(clearance).toBeGreaterThan(0.56);
});

it.each([30, 60, 120])('keeps the same customer on their second trip at %i Hz', (hz) => {
  const served = new Set<number>();
  for (const seconds of [0, 4, 8, 14, 21, 28]) {
    const queue = new ChipQueue();
    for (let i = 0; i < hz * seconds; i++) queue.advance(1 / hz, chipShop.approach);
    const i = queue.nextVisit();
    expect(i).toBeGreaterThanOrEqual(0);
    served.add(i);
    const customer = queue.walkers[i];
    for (let visit = 0; visit < 2; visit++) {
      if (visit) expect(queue.nextVisit(i)).toBe(i);
      expect(queue.walkers[i]).toBe(customer);
      expect(customer.wait).toBeGreaterThan(0.95);
      expect(customer.at).toBeLessThan(-2.49);
      expect(Math.cos(customer.heading - 1.45)).toBeGreaterThan(0.999);
      expect(customer.pace).toBeLessThan(0.01);
    }
    expect(queue.nextVisit(2)).toBe(-1);
  }
  expect(served).toEqual(new Set([0, 1]));
});

it('nods forward or shakes both ways, settling even across a missed frame', () => {
  for (const hz of [30, 60, 120]) {
    const signal = (answer: number) => Array.from({ length: hz }, (_, i) => guestResponse(answer, i / hz));
    const yes = signal(1),
      no = signal(-1);
    expect(Math.max(...yes)).toBeGreaterThan(0.13);
    expect(Math.min(...yes)).toBe(0);
    expect(Math.min(...no)).toBeLessThan(-0.25);
    expect(Math.max(...no)).toBeGreaterThan(0.25);
    for (const answer of [-1, 0, 1]) {
      expect(guestResponse(answer, 0.84)).toBe(0);
      expect(guestResponse(answer, 1.67)).toBe(0);
    }
  }
});
