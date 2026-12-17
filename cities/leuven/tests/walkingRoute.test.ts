import { expect, it } from 'vitest';
import { clearPath, moveRunner, WalkGrid, type Point } from '../../../shared/game.ts';
import { landmarks } from '../../../web/src/game/guide.ts';
import { riverWalk } from '../../../web/src/game/postcards.ts';
import { MINIMAP_RADIUS, walkingLine } from '../../../web/src/game/minimap.ts';
import { nextBend, walkingDirections, walkingRoute } from '../../../web/src/game/walkingRoute.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid();
function place(label: string) {
  const [, x, z] = landmarks.find(([name]) => name === label)!;
  return { x, z };
}
const station = place('Station Leuven');
const market = place('Grote Markt');
const bridge = place('Groot Begijnhof');

function plan(grid: WalkGrid, a: Point, b: Point) {
  const search = walkingRoute(grid, a, b);
  for (;;) {
    const result = search.next();
    if (result.done) return result.value;
  }
}

for (const from of riverWalk) {
  for (const to of riverWalk) {
    if (from === to) continue;
    it('can walk the Dijle from ' + from.name + ' to ' + to.name, () => {
      const path = plan(nav, from, to)!;
      expect(path[0]).toEqual(from);
      expect(path.at(-1)).toEqual(to);
      for (let i = 1; i < path.length; i++) expect(clearPath(nav, path[i - 1], path[i])).toBe(true);
    });
  }
}

it.each([
  ['station to Grote Markt', station, market, 1000],
  ['station to Groot Begijnhof', station, bridge, 2100],
  ['station to Sportkot along the Dijle', station, place('Sportkot'), 3000],
  ['Rechtestraat to the bridge', { x: -184.45, z: 905.27 }, bridge, 90],
  ['Spaans Kwartier to the bridge', { x: -335.96, z: 882.37 }, bridge, 105],
] as const)('checks every bend from %s with the collision grid and normal movement', (_, start, goal, limit) => {
  const path = plan(nav, start, goal)!;
  expect(path[0]).toEqual(start);
  expect(path.at(-1)).toEqual(goal);
  const player = { ...start, riding: false, velocity: 0, yaw: 0, pitch: 0 };
  let metres = 0;
  for (const to of path.slice(1)) {
    const { x, z } = player;
    const dx = to.x - x, dz = to.z - z;
    const length = Math.hypot(dx, dz);
    metres += length;
    // Independently sample the line more finely than a wall subcell.
    const n = Math.ceil(length / 0.04);
    for (let i = 1; i <= n; i++) {
      const p = { x: x + dx * i / n, z: z + dz * i / n };
      if (!nav.positionOpen(p)) throw Error('Obstruction at ' + JSON.stringify(p));
    }
    const input = { forward: 1, strafe: 0, sprint: true, pitch: 0, yaw: Math.atan2(-dx, -dz) };
    const frames = Math.ceil(length / (6.8 / 30));
    for (let i = 0; i < frames; i++) moveRunner(nav, player, input, length / (6.8 * frames));
    expect(Math.hypot(player.x - to.x, player.z - to.z)).toBeLessThan(0.01);
  }
  expect(metres).toBeGreaterThan(Math.hypot(goal.x - start.x, goal.z - start.z));
  expect(metres).toBeLessThan(limit);
});

it('draws the next bends at map scale without turning the rim marker into a shortcut', () => {
  const path = [{ x: 5, z: 7 }, { x: 25, z: 7 }, { x: 25, z: 107 }];
  const line = walkingLine(path[0], { path, next: 1, metres: 120 });
  expect(line).toBe('0,0 20,0 20,' + (MINIMAP_RADIUS - 22));
});

function street(wall: boolean) {
  const grid = { x0: 0, z0: 0, step: 1, width: 22, height: 12 };
  const bits = new Uint8Array(33).fill(255);
  if (wall) {
    for (let i = 10; i < 264; i += grid.width) bits[i >> 3] &= ~(1 << (i & 7));
  }
  return new WalkGrid(grid, bits);
}

it('updates the remaining distance, replans after a detour, and drops routes on grid or marker changes', () => {
  const follow = walkingDirections();
  const grid = street(false);
  const player = { x: 1.5, z: 0.5 }, target = { x: 20.5, z: 0.5 };
  expect(follow(grid, player, target)?.metres).toBeCloseTo(19);
  player.x += 4;
  expect(follow(grid, player, target)?.metres).toBeCloseTo(15);
  player.z += 11;
  expect(follow(grid, player, target)).toBeUndefined();
  expect(follow(grid, player, target)?.path[0]).toEqual(player);
  const disconnected = street(true);
  expect(follow(disconnected, player, target)).toBeUndefined();
  const replacement = { x: 2, z: 5 };
  expect(follow(disconnected, player, replacement)?.path.at(-1)).toEqual(replacement);
  expect(follow(disconnected, player)).toBeUndefined();
});

it('cannot cut diagonally through touching corners or a thin line of fixtures', () => {
  const corners = new WalkGrid({ x0: 0, z0: 0, width: 2, height: 2, step: 1.5 }, new Uint8Array([9]));
  expect(plan(corners, corners.point(0), corners.point(3))).toBeUndefined();
  const fence = street(false).withFixtures(Array.from({ length: 24 }, (_, i) =>
    ({ x: 10, z: 0.25 + i / 2, radius: 0.1, parts: [] })));
  const a = { x: 8.5, z: 6.5 }, b = { x: 11.5, z: 6.5 };
  expect(clearPath(fence, a, b)).toBe(false);
  expect(plan(fence, a, b)).toBeUndefined();
});

it('picks the next turn from the forecourt and counts down along the walked path', () => {
  for (const [name, direction, metres] of [['De Bruul', 'Left', 70], ['Ladeuzeplein', 'Right', 34]] as const) {
    const path = plan(nav, station, place(name))!;
    const route = { path, next: 1, metres: 1000 };
    expect(nextBend(station, route)).toEqual({ direction, metres });
    const length = Math.hypot(path[1].x - station.x, path[1].z - station.z);
    const x = station.x + 5 * (path[1].x - station.x) / length;
    const z = station.z + 5 * (path[1].z - station.z) / length;
    expect(nextBend({ x, z }, route)).toEqual({ direction, metres: metres - 5 });
  }
});

it('skips slight corrections and passed bends, and distinguishes doubling back', () => {
  const path = [{ x: 0, z: 0 }, { x: 0, z: -10 }, { x: 1, z: -20 }, { x: 11, z: -20 }, { x: 4, z: -19 }];
  const bend = (next: number) => nextBend(path[next - 1], { path, next, metres: 37 });
  expect(bend(1)).toEqual({ direction: 'Right', metres: 20 });
  expect(bend(3)).toEqual({ direction: 'Turn back', metres: 10 });
  expect(bend(4)).toBeUndefined();
  expect(nextBend({ x: 0, z: 99 }, { path, next: 1, metres: 136 })).toBeUndefined();
  expect(nextBend(path[0], { path: [path[1]], next: 0, metres: 10 })).toBeUndefined();
});
