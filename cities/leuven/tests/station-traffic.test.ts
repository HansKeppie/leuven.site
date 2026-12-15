import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { cityGrid, WalkGrid, type Point } from '../../../shared/game.ts';
import { readStreetFixtures } from '../../../server/src/game/streetFixtures.ts';
import { Path, type StreetRoute } from '../../../web/src/game/routes.ts';
import { bikeGap } from '../bake/stationBikes.ts';
import { StationPriority } from '../../../web/src/game/stationPriority.ts';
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

const turns = stationTurns(roads), bikes = stationTurns(roads, 'cycling');
const avenue = roads.find((r) => turns.has(r.path) && r.name === 'Bondgenotenlaan')!.path;
const ring = roads.find((r) => turns.has(r.path) && r.name === 'Tiensevest' && !r.oneway)!.path;
function entering(approach: Path, kind = 'driving', at = 4) {
  const turn = (kind === 'cycling' ? bikes : turns).get(approach)!;
  return { path: turn.path, at, direction: 1, kind };
}

it.each([0.1, 1 / 30])('clears two turning cars and a bicycle at Martelarenplein at dt=%f', (dt) => {
  const gate = new StationPriority(turns, bikes);
  const cycle = entering(avenue, 'cycling'), south = entering(ring);
  const west = { ...turns.get(avenue)!.entry, kind: 'driving' };
  west.at -= west.direction * 0.6;
  const actors = [west, south, cycle], started = new Set();
  for (let t = 0; t < 16; t += dt) {
    gate.update(actors, dt);
    for (const a of actors) {
      const travel = Math.min(gate.room(a), dt * (a === cycle ? 3.5 : 4));
      a.at += travel * a.direction;
      if (a.path === avenue && (a.at - turns.get(avenue)!.entry.at) * a.direction >= 0) {
        a.at = (a.at - turns.get(avenue)!.entry.at) * a.direction;
        a.path = turns.get(avenue)!.path;
        a.direction = 1;
      }
      if (a.path !== avenue && a.at > 4) started.add(a);
    }
    const inside = actors.filter((a) => a.path !== avenue && a.at > 4 && a.at < a.path.length - 4);
    expect(inside.length).toBeLessThanOrEqual(1);
  }
  expect([...started]).toEqual([cycle, south, west]);
  for (const a of actors) expect(a.at).toBeGreaterThan(a.path.length);
});

it('offers a clear turn within 1.2 s if the cyclist is unable to enter, without displacing either', () => {
  const gate = new StationPriority(turns, bikes);
  const cyclist = entering(avenue, 'cycling'), car = entering(ring);
  gate.update([car, cyclist], 0.1);
  expect(gate.room(car)).toBe(0);
  for (let i = 0; i < 12; i++) gate.update([car, cyclist], 0.1);
  expect(gate.room(car)).toBe(Infinity);
  expect(cyclist.at).toBe(4);
  expect(car.at).toBe(4);
  car.at += 0.08;
  for (let i = 0; i < 60; i++) gate.update([car, cyclist], 0.1);
  expect(gate.room(cyclist)).toBe(0);
  // A cleared path or a driver taken over by the player releases its slot.
  gate.update([cyclist], 0.1);
  expect(gate.room(cyclist)).toBe(Infinity);
});

it('allows an older driver to enter before a fresh stream of bicycles', () => {
  const gate = new StationPriority(turns, bikes);
  const car = entering(avenue), waiting = entering(ring, 'cycling');
  const crossing = entering(avenue, 'cycling', 12);
  for (let i = 0; i < 40; i++) gate.update([crossing, car], 0.1);
  expect(gate.room(car)).toBe(0);
  gate.update([waiting, car], 0.1);
  expect(gate.room(car)).toBe(Infinity);
  expect(gate.room(waiting)).toBe(0);
});
