import { expect, it } from 'vitest';
import { marketLocal, marketPoint, winterFixtures } from '../../../shared/kerstmarkt.ts';
import { acrossLadeuze, LadeuzePair } from '../../../web/src/game/ladeuzePair.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid(),
  winter = nav.withFixtures(winterFixtures());
function positions(pair: LadeuzePair) {
  return pair.positions().map((p) => acrossLadeuze.at(p.at, p.side, p.direction));
}

it.each([nav, winter])('walks both directions, clears the Totem in single file and reforms beyond it', (grid) => {
  const viewer = marketPoint(0, 12),
    pair = new LadeuzePair(viewer, grid);
  let formations = 0,
    crossings = 0,
    max = -Infinity,
    min = Infinity,
    closest = Infinity,
    blocked = 0;
  let file = false;
  for (let i = 0; i < 1800; i++) {
    pair.advance(0.05, viewer, false, false, [], (p) => grid.positionOpen(p));
    const people = positions(pair);
    for (const p of people) if (!grid.positionOpen(p)) blocked++;
    const [a, b] = people.map(marketLocal);
    closest = Math.min(closest, Math.hypot(a.u - b.u, a.d - b.d));
    min = Math.min(min, pair.u);
    max = Math.max(max, pair.u);
    if (!file && Math.abs(pair.u) < 1 && Math.abs(a.u - b.u) > 1.2 && Math.abs(a.d - b.d) < 0.03) {
      crossings++;
      file = true;
    }
    if (file && Math.abs(pair.u) > 7 && Math.abs(a.d - b.d) > 1.1 && Math.abs(a.u - b.u) < 0.01) {
      formations++;
      file = false;
    }
  }
  expect(blocked).toBe(0);
  expect(closest).toBeGreaterThan(0.81);
  expect(min).toBeLessThan(-24);
  expect(max).toBeGreaterThan(grid === winter ? 15 : 24);
  expect(crossings).toBeGreaterThanOrEqual(2);
  expect(formations).toBeGreaterThanOrEqual(2);
});

it.each([15, 60])('keeps walking around a parked bike and leaves a lane for an oncoming rider at %i fps', (fps) => {
  const pair = new LadeuzePair(marketPoint(20, 2.1), nav);
  let gap = Infinity,
    parked = Infinity;
  for (let frame = 0; frame < fps * 20; frame++) {
    const player = marketPoint(6.7 * (10.8 - frame / fps), 2.1);
    const clear = (q: { x: number; z: number }) => {
      const { u, d } = marketLocal(q);
      return Math.hypot(u + 8, d - 1.42) > 0.92 && nav.positionOpen(q);
    };
    pair.advance(1 / fps, player, true, false, [], clear);
    for (const q of positions(pair)) {
      const { u, d } = marketLocal(q);
      gap = Math.min(gap, Math.hypot(q.x - player.x, q.z - player.z));
      parked = Math.min(parked, Math.hypot(u + 8, d - 1.42));
    }
  }
  expect(gap).toBeGreaterThan(1.05);
  expect(parked).toBeGreaterThan(0.92);
  expect(pair.u).toBeGreaterThan(9);
});
