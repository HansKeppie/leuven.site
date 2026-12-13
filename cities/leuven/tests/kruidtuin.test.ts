import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it, vi } from 'vitest';
import { InstancedMesh, Scene } from 'three';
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
  houses,
  inGarden,
  island,
  lamps,
  localGarden,
  orangerie,
  seats,
  stops,
} from '../../../shared/kruidtuin.ts';
import { MAX_SHOP_ROOMS, shopUniforms } from '../../../web/src/engine/env.ts';
import * as loader from '../../../web/src/game/pedestrian.ts';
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
it('assembles the two Orangerie rooms and all planting once and clears them on return to the city', async () => {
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
    expect(shopUniforms.uRoomCount.value).toBe(houses.length);
    // The shops and M Leuven are outside the garden visibility range.
    expect(venues.every((v) => v.x - 92 > orangerie.x + 350)).toBe(true);
    expect(houses.length).toBeLessThanOrEqual(MAX_SHOP_ROOMS);
    const count = (name: string) => (scene.getObjectByName(name) as InstancedMesh).count;
    expect([0, 1, 2].reduce((n, i) => n + count('Bloemen' + i), 0)).toBe(beds.length);
    expect(count('Tuinbank')).toBe(seats.length);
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
