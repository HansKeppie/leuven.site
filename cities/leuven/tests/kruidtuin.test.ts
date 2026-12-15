import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it, vi } from 'vitest';
import { InstancedMesh, Raycaster, Scene, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir, tilesCity } from '../../../server/src/core/load.ts';
import { readStreetFixtures } from '../../../server/src/game/streetFixtures.ts';
import { cityGrid, WalkGrid } from '../../../shared/game.ts';
import {
  atGate,
  beds,
  butterflyPath,
  fromGate,
  gardenAccess,
  gardenPoint,
  gardenSeats,
  gardenWalk,
  glasshouse,
  hall,
  houses,
  inGarden,
  island,
  lamps,
  localGarden,
  origin,
  orangerie,
  seats,
  stops,
} from '../../../shared/kruidtuin.ts';
import { MAX_SHOP_ROOMS, shopUniforms } from '../../../web/src/engine/env.ts';
import * as loader from '../../../web/src/game/pedestrian.ts';
import { butterflyBody, butterflyPose, footHeight } from '../../../web/src/game/butterflyMotion.ts';
import { botanicalGarden } from '../../../web/src/game/kruidtuin.ts';
import { venues } from '../../../web/src/game/venues.ts';
const base = 'cities/leuven/static';
const { grid, bits } = cityGrid(Uint8Array.from(gunzipSync(readFileSync(base + '/game/leuven.bin.gz'))).buffer);
const fixtures = readStreetFixtures(base);
const streetMap = join(tilesDir(), 'walk-clearance.bin.gz');
const live = tilesCity() === 'leuven' && existsSync(streetMap);
const nav = new WalkGrid(
  grid,
  bits,
  fixtures,
  live ? gunzipSync(readFileSync(streetMap)) : undefined,
  live ? JSON.parse(readFileSync(join(tilesDir(), 'game-nav.json'), 'utf8')) : grid,
);
it('keeps the avenue, both approaches and every bend in the butterfly walk accessible', () => {
  const gate = localGarden({ x: -626, z: 222 });
  expect(atGate(gate.u, gate.d)).toBe(true);
  expect(stops).toHaveLength(5);
  const walk = (points: (typeof orangerie)[]) => {
    const p = { ...points[0] };
    for (const pt of points) {
      expect(nav.positionOpen(pt), JSON.stringify(pt)).toBe(true);
      const { u, d } = localGarden(pt);
      expect(inGarden(u, d)).toBe(true);
      const start = { ...p };
      gardenWalk(nav, p, pt.x - p.x, pt.z - p.z);
      expect(Math.hypot(p.x - pt.x, p.z - pt.z), JSON.stringify({ start, pt })).toBeLessThan(0.02);
    }
  };
  walk([fromGate, orangerie, gardenPoint(0, 3)]);
  walk(butterflyPath(0, 4));
  walk(butterflyPath(4, 0));
  expect(butterflyPath(0, 4).length).toBeGreaterThan(15);
  expect(gardenSeats().filter((s) => s.reserved)).toHaveLength(seats.length);
  for (const { u, d } of beds) expect(nav.positionOpen(gardenPoint(u, d))).toBe(false);
  for (const [u, d] of lamps) expect(nav.positionOpen(gardenPoint(u, d))).toBe(false);
});
it('admits walkers only through the open doors, keeps them off the islands and lets them leave', () => {
  for (const h of houses) {
    const p = gardenPoint(h.u, 11.38);
    expect(glasshouse(h.u, 11.38)).toEqual({ house: h, inside: false });
    function move(u: number, d: number) {
      const target = gardenPoint(h.u + u, d);
      gardenWalk(nav, p, target.x - p.x, target.z - p.z);
      return localGarden(p);
    }
    const inner = move(0, 0);
    expect(glasshouse(inner.u, inner.d)).toEqual({ house: h, inside: true });
    expect(inner.d).toBeGreaterThan(island[1] + island[2] + 0.38);
    expect(inner.d).toBeLessThan(6.18);
    const side = move(8, inner.d);
    expect(side.u - h.u).toBeGreaterThan(4);
    expect(side.u - h.u).toBeLessThan(5);
    expect(gardenAccess(h.u, island[2])).toBe(false);
    expect(gardenAccess(h.u + 4, 7.44)).toBe(false);
    move(0, 6.45);
    expect(move(0, 11.38).d).toBeCloseTo(11.38, 4);
  }
});
it.each([-1, 1])('walks from one glasshouse to the other through the hall starting on side %i', side => {
  const approach = (s: number) => [
    [22.72, 11.38], [19.7, 12.13], [15.4, 10.36], [12.7, 6.56], [hall.door, 4], [hall.door, -4],
  ].map(([u, d]) => gardenPoint(s * u, d));
  const path = [...approach(side), ...approach(-side).reverse()];
  const p = { ...path[0] };
  for (const pt of path) {
    gardenWalk(nav, p, pt.x - p.x, pt.z - p.z);
    expect(Math.hypot(p.x - pt.x, p.z - pt.z)).toBeLessThan(0.01);
  }
  for (const d of [-4, 4]) {
    const visit = glasshouse(side * hall.door, d);
    expect(visit?.inside).toBe(d < 0);
    expect(visit?.door).toBe(side * hall.door);
  }
});
it('keeps walkers inside the walls, off the planting and out of the glazed bays', () => {
  for (const [x, z] of [...hall.palms, ...hall.citrus, ...hall.flowers]) expect(gardenAccess(x, z)).toBe(false);
  for (const [x, z] of [[0, 4], [0, -12], [-18, -4], [18, -4]]) {
    const p = gardenPoint(0, -4), target = gardenPoint(x, z);
    gardenWalk(nav, p, target.x - p.x, target.z - p.z);
    const { u, d } = localGarden(p);
    expect(glasshouse(u, d)?.inside).toBe(true);
    expect(Math.abs(u)).toBeLessThan(hall.halfWidth);
    expect(d).toBeLessThan(0);
    expect(d).toBeGreaterThan(-8.2);
  }
});
it('assembles all three Orangerie rooms and all planting once and clears them on return to the city', async () => {
  const glb = readFileSync(base + '/game/Kruidtuin.glb');
  const asset = await new GLTFLoader().parseAsync(Uint8Array.from(glb).buffer, '');
  const load = vi.spyOn(loader, 'modelFile').mockResolvedValue(asset);
  vi.stubGlobal('document', {
    createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {}, strokeRect() {} }) }),
  });
  const scene = new Scene(),
    garden = botanicalGarden(
      scene,
      () => 23.6,
      () => {},
      true,
    );
  const frame = (x: number, z: number) => {
    shopUniforms.uRoomCount.value = 0;
    garden.update(x, z, 0.016, 0);
  };
  try {
    frame(0, 0);
    expect(load).not.toHaveBeenCalled();
    frame(orangerie.x, orangerie.z);
    await vi.waitFor(() => expect(garden.ready).toBe(true));
    frame(orangerie.x, orangerie.z);
    expect(load).toHaveBeenCalledTimes(1);
    expect(shopUniforms.uRoomCount.value).toBe(houses.length + 1);
    // The shops and M Leuven are outside the garden visibility range.
    expect(venues.every((v) => v.x - 92 > orangerie.x + 350)).toBe(true);
    expect(houses.length + 1).toBeLessThanOrEqual(MAX_SHOP_ROOMS);
    const count = (name: string) => (scene.getObjectByName(name) as InstancedMesh).count;
    expect(count('Zaalpalmen')).toBe(hall.palms.length);
    expect(count('Sinaasappel')).toBe(hall.citrus.length);
    expect(count('Bananen')).toBe(hall.flowers.length);
    // Test the exported geometry as well as the walk grid. A window must hit glass,
    // while both doors and the full aisle are clear at eye and knee height.
    function hits(u: number, d: number, x: number, z: number, height: number) {
      const a = gardenPoint(u, d), b = gardenPoint(x, z);
      const ray = new Vector3(b.x - a.x, 0, b.z - a.z);
      const eye = new Vector3(a.x, origin.y + hall.floor + height, a.z);
      const distance = ray.length();
      return new Raycaster(eye, ray.normalize(), 0, distance).intersectObjects(scene.children).map(h => h.object.name);
    }
    for (const y of [0.48, 1.65]) {
      for (const x of [-hall.door, hall.door]) expect(hits(x, 4, x, -4, y)).toEqual([]);
      expect(hits(-hall.door, -4, hall.door, -4, y)).toEqual([]);
    }
    expect(hits(0, 4, 0, -4, 1.65)).toContain('Serreglas');
    expect([0, 1, 2].reduce((n, i) => n + count('Bloemen' + i), 0)).toBe(beds.length);
    expect(count('Tuinbank')).toBe(seats.length);
    for (const [i, stop] of stops.entries()) {
      const point = garden.flower(i);
      expect(Math.hypot(point.x - stop.bloom.x, point.z - stop.bloom.z)).toBeLessThan(0.36);
      expect(point.y).toBeGreaterThan(23.79);
      expect(point.y).toBeLessThan(24.28);
      frame(stop.at.x, stop.at.z);
      expect(garden.flower(i)).toEqual(point);
    }
    expect(garden.lights.length).toBe(lamps.length);
    for (const h of houses) {
      const a = gardenPoint(h.u, 4.14);
      expect(garden.height(a.x, a.z)).toBeGreaterThan(h.y + 5.88);
    }
    const peak = gardenPoint(0, -2.61);
    expect(garden.height(peak.x, peak.z)).toBeGreaterThan(34);
    frame(100, 20);
    expect(garden.casters).toHaveLength(0);
    expect(garden.reflections).toHaveLength(0);
    expect(shopUniforms.uRoomCount.value).toBe(0);
  } finally {
    shopUniforms.uRoomCount.value = 0;
    garden.dispose();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
  expect(scene.children.length).toBe(0);
});

it('reaches the bloom with its feet and holds still when motion is reduced', () => {
  const geometry = butterflyBody();
  geometry.computeBoundingBox();
  expect(Math.abs(geometry.boundingBox!.min.y + footHeight)).toBeLessThan(0.001);
  geometry.dispose();
  for (let i = 0; i < stops.length; i++) {
    const pose = butterflyPose(0, i, true);
    expect(pose).toEqual(butterflyPose(37.13, i, true));
    expect(pose.h).toBeCloseTo(footHeight, 7);
    expect(Math.hypot(pose.u, pose.d, pose.pitch, pose.bank)).toBeLessThan(0.0001);
  }
});

it.each(stops.map((s, i) => [s.nl, i] as const))('banks %s into the flight path and rests between loops', (_, i) => {
  const samples = Array.from({ length: 13 * 120 }, (_, j) => butterflyPose(j / 120, i));
  let rest = 0,
    longest = 0,
    angle = 0,
    strokes = 0,
    directionError = 0,
    maxRoll = 0;
  for (let j = 1; j < samples.length - 1; j++) {
    const p = samples[j],
      last = samples[j - 1],
      next = samples[j + 1];
    if (p.wing === 0.46 && p.h === footHeight) rest++;
    else rest = 0;
    longest = Math.max(rest, longest);
    const x = next.u - last.u,
      z = next.d - last.d;
    const yaw = next.yaw - last.yaw;
    const turn = Math.atan2(Math.sin(yaw), Math.cos(yaw));
    angle = Math.max(angle, Math.abs(turn));
    maxRoll = Math.max(maxRoll, Math.abs(p.bank));
    if (last.wing < 0.48 && p.wing >= 0.48) strokes++;
    if (Math.hypot(x, z) < 0.001) continue;
    const along = -x * Math.sin(p.yaw) - z * Math.cos(p.yaw);
    const side = x * Math.cos(p.yaw) - z * Math.sin(p.yaw);
    directionError = Math.max(directionError, Math.abs(Math.atan2(side, along)));
    if (Math.abs(p.bank) > 0.01 && p.bank * turn <= 0) throw Error('Bank away from turn');
  }
  expect(directionError).toBeLessThan(0.003);
  expect(maxRoll).toBeGreaterThan(0.13);
  expect(angle).toBeLessThan(0.18);
  expect(strokes).toBeGreaterThan(30);
  expect(longest).toBeGreaterThan(2 * 120);
});
