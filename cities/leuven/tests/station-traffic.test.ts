import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { cityGrid, WalkGrid, type Point } from '../../../shared/game.ts';
import { readStreetFixtures } from '../../../server/src/game/streetFixtures.ts';
import { Path, type StreetRoute } from '../../../web/src/game/routes.ts';
import { bikeGap } from '../bake/stationBikes.ts';
import { stationTurns, plazaInterior } from '../../../web/src/game/stationTraffic.ts';

const dir = 'cities/leuven/static';
const data = (file: string) => gunzipSync(readFileSync(dir + '/game/' + file + '.gz'));
const { grid, bits } = cityGrid(Uint8Array.from(data('leuven.bin')).buffer);
const nav = new WalkGrid(grid, bits, readStreetFixtures(dir));
const streets: StreetRoute[] = JSON.parse(data('streets.json').toString());
const roads = streets.map(([mode, one, name, points]) => ({ mode, oneway: !!one, name, path: new Path(points) }));
const plazas = roads.filter((r) => r.mode === 'plaza' && r.name === 'Martelarenplein');

function inside({ x, z }: Point, { points }: Path) {
  let hit = false;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = points[i - 1],
      [c, d] = points[i];
    if (b > z !== d > z && x < a + ((z - b) * (c - a)) / (d - b)) hit = !hit;
  }
  return hit;
}

it('keeps walkers and bikes on the plaza side of the three outlines', () => {
  expect(plazas).toHaveLength(3);
  for (const { path } of plazas) {
    for (const direction of [-1, 1]) {
      const p = path.at(10, direction * plazaInterior(path), direction);
      expect(inside(p, path)).toBe(true);
    }
  }
});

it('carries both turns and the one-way approach across Martelarenplein with a continuous heading', () => {
  const turns = stationTurns(roads);
  expect(turns.size).toBe(3);
  const links = [];
  for (const { path, entry, exit } of turns.values()) {
    const from = roads.find((r) => r.path === entry.path)!;
    const to = roads.find((r) => r.path === exit.path)!;
    links.push(from.name + ' → ' + to.name);
    expect(from.oneway && entry.direction === -1).toBe(false);
    expect(to.oneway && exit.direction === -1).toBe(false);
    let last;
    // The full length of a van, including the overhang outside the wheels.
    for (let s = -28; s <= path.length + 28; s += 0.1) {
      const p =
        s < 0
          ? entry.path.at(entry.at + s * entry.direction, entry.side, entry.direction)
          : s > path.length
            ? exit.path.at(exit.at + (s - path.length) * exit.direction, exit.side, exit.direction)
            : path.at(s);
      if (last) {
        expect(Math.hypot(p.x - last.x, p.z - last.z)).toBeCloseTo(0.1, 3);
        expect(Math.cos(p.heading - last.heading)).toBeGreaterThan(Math.cos(0.02));
      }
      last = p;
      const dx = Math.sin(p.heading),
        dz = Math.cos(p.heading);
      for (const l of [-2.4, 0, 2.4])
        for (const w of [-0.98, 0, 0.98]) {
          const point = { x: p.x + l * dx - w * dz, z: p.z + l * dz + w * dx };
          if (!nav.positionOpen(point) || plazas.some((r) => inside(point, r.path)))
            throw Error('Station lane obstructed ' + JSON.stringify({ point, s, w, l, from: from.name, to: to.name }));
        }
    }
  }
  expect(links.sort()).toEqual([
    'Bondgenotenlaan → Tiensevest',
    'Tiensevest → Bondgenotenlaan',
    'Tiensevest → Tiensevest',
  ]);
});

it('separates opposing front and rear wheels from the station racks and each other', () => {
  const turns = [...stationTurns(roads, 'cycling').values()];
  expect(turns).toHaveLength(2);
  const tracks = turns.map(({ entry, path, exit }) => {
    const wheels: Point[] = [];
    let last, parked = Infinity;
    for (let d = -15; d < path.length + 15; d += 0.1) {
      const p = d < 0
        ? entry.path.at(entry.at + d * entry.direction, entry.side, entry.direction)
        : d > path.length
          ? exit.path.at(exit.at + (d - path.length) * exit.direction, exit.side, exit.direction)
          : path.at(d);
      if (last) {
        expect(Math.hypot(p.x - last.x, p.z - last.z)).toBeCloseTo(0.1, 3);
        expect(Math.cos(p.heading - last.heading)).toBeGreaterThan(Math.cos(0.025));
      }
      last = p;
      for (const offset of [-0.55, 0.56]) {
        const wheel = { x: p.x + offset * Math.sin(p.heading), z: p.z + offset * Math.cos(p.heading) };
        if (!nav.positionOpen(wheel)) throw Error('Wheel outside lane at ' + JSON.stringify(wheel));
        parked = Math.min(parked, bikeGap(wheel));
        wheels.push(wheel);
      }
    }
    expect(parked).toBeGreaterThan(1.4);
    expect(parked).toBeLessThan(3);
    return wheels;
  });
  let nearest = Infinity;
  for (const a of tracks[0]) for (const b of tracks[1])
    nearest = Math.min(nearest, Math.hypot(a.x - b.x, a.z - b.z));
  expect(nearest).toBeGreaterThan(4.5);
});
