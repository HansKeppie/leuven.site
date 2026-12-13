import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { Mesh, Object3D } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { readStreetFixtures } from '../../../server/src/game/streetFixtures.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { packedMesh, tracePackedMesh } from '../../../shared/packedMesh.ts';
import { cityGrid, WalkGrid } from '../../../shared/game.ts';
import {
  museumArrival,
  theatreArrival,
  museum,
  theatre,
  frames,
  halfWidth,
  mobile,
  plinth,
  galleryAccess,
  localGallery,
  galleryPoint,
  galleryWalk,
  viewingSpot,
  terraceView,
  terraceLaunch,
  deck,
  roofOpen,
  roofWalk,
} from '../../../shared/kunsten.ts';
import layout from '../../../shared/kunsten.json' with { type: 'json' };
import { roofClearance } from '../../../web/src/game/roofClearance.ts';
import { MAX_SHOP_ROOMS } from '../../../web/src/engine/env.ts';
import { venues } from '../../../web/src/game/venues.ts';

const dir = 'cities/leuven/static',
  city = tilesDir();
const { grid, bits } = cityGrid(
  Uint8Array.from(gunzipSync(readFileSync(dir + '/game/leuven.bin.gz'))).buffer,
);
const world = new WalkGrid(
  grid,
  bits,
  readStreetFixtures(dir),
  existsSync(join(city, 'walk-clearance.bin.gz'))
    ? gunzipSync(readFileSync(join(city, 'walk-clearance.bin.gz')))
    : undefined,
  existsSync(join(city, 'game-nav.json'))
    ? JSON.parse(readFileSync(join(city, 'game-nav.json'), 'utf8'))
    : grid,
);
it('reaches both arts stops and keeps the portico solid outside the walk-in doorway', () => {
  expect(venues.length + 1).toBeLessThanOrEqual(MAX_SHOP_ROOMS);
  for (const stop of [museumArrival, theatreArrival]) expect(world.positionOpen(stop)).toBe(true);
  for (const u of layout.columns)
    expect(world.positionOpen(galleryPoint(u, layout.porticoDepth))).toBe(false);
  for (const side of [-1, 1])
    for (let u = 1.13; u < 6.99; u += 0.093)
      expect(world.positionOpen(galleryPoint(u * side, 1.96))).toBe(false);
  expect(world.positionOpen(galleryPoint(0, -2))).toBe(false);
  expect(galleryAccess(0.88, -0.08)).toBe(false);
  expect(galleryAccess(halfWidth - 0.23, -7)).toBe(false);
});
it('walks smoothly between the columns and stops against the plinth even at speed', () => {
  for (const u of [-0.35, 0, 0.35]) {
    const p = galleryPoint(u, 9.41);
    const move = (t: number) => galleryWalk(world, p, t * Math.sin(museum.yaw), t * Math.cos(museum.yaw));
    move(-12);
    expect(localGallery(p).d).toBeCloseTo(-2.59);
    move(-18);
    const at = localGallery(p);
    expect(at.u).toBeCloseTo(u);
    expect(at.d).toBeGreaterThan(mobile);
    const r = Math.hypot(u, at.d - mobile);
    expect(r).toBeGreaterThan(plinth + 0.3);
    expect(r).toBeLessThan(plinth + 0.4);
    move(10);
    expect(localGallery(p).d).toBeGreaterThan(4.5);
    expect(world.positionOpen(p)).toBe(true);
  }
});
it('frames the whole artwork from open floor at phone, landscape and desktop aspect ratios', () => {
  expect(frames).toHaveLength(5);
  for (const ratio of [0.449, 0.462, 0.6, 1, 1.6, 2.4]) {
    for (const [i, [x, z]] of frames.entries()) {
      const p = viewingSpot(i, ratio),
        { u, d } = localGallery(p);
      const distance = Math.hypot(u - x, d - z);
      expect(galleryAccess(u, d)).toBe(true);
      expect(distance * Math.tan((34 * Math.PI) / 180) * ratio).toBeGreaterThan(1.7);
      expect(distance * Math.tan((34 * Math.PI) / 180)).toBeGreaterThan(1.52);
      const frame = galleryPoint(x, z);
      expect((p.x - frame.x) * Math.sin(p.yaw) + (p.z - frame.z) * Math.cos(p.yaw)).toBeCloseTo(distance);
      for (let f = 0; f <= 0.99; f += 0.03)
        expect(Math.hypot(u + (x - u) * f, d + (z - d) * f - mobile)).toBeGreaterThan(plinth + 0.31);
    }
  }
});
it('lets walkers cross the terrace and stops them at the tables and railing', () => {
  for (const point of [terraceView, terraceLaunch]) {
    const { u, d } = localGallery(point);
    expect(roofOpen(u, d)).toBe(true);
    for (let i = 0; i < 24; i++) {
      const p = { ...point };
      roofWalk(p, 40 * Math.sin((i * Math.PI) / 12), 40 * Math.cos((i * Math.PI) / 12));
      const end = localGallery(p);
      expect(roofOpen(end.u, end.d)).toBe(true);
      expect(Math.hypot(p.x - point.x, p.z - point.z)).toBeGreaterThan(0.27);
    }
  }
  for (const [u, d] of [...deck.tables, ...deck.pots, ...deck.posts]) expect(roofOpen(u, d)).toBe(false);
  const p = { ...terraceView };
  roofWalk(p, -40 * Math.sin(p.yaw), -40 * Math.cos(p.yaw));
  expect(p.x - terraceView.x).toBeGreaterThan(6);
});
const museumTile = join(city, 'b/0_-1.bin.gz');
it.skipIf(!existsSync(museumTile))('keeps the original city mesh below the walkable terrace', () => {
  const decoded = decodeTile(Uint8Array.from(gunzipSync(readFileSync(museumTile))).buffer, true);
  const mesh = packedMesh(decoded.s)!;
  for (const point of [terraceView, terraceLaunch]) {
    const hit = tracePackedMesh(mesh, 500, 500, { ...point, y: 100 }, { x: 0, y: -1, z: 0 }, 120, true);
    expect(hit?.point.y).toBeCloseTo(42.5);
  }
});
it('matches arch bays, columns, frames and flight surfaces to the Blender file', async () => {
  const data = readFileSync(dir + '/game/Kunsten.glb');
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, '');
  const poses = (name: string) => scene.getObjectByName(name)!.userData.poses;
  expect(poses('M_Zuil')).toEqual(layout.columns.flatMap((u) => [u, 0, layout.porticoDepth, 0]));
  expect(poses('T_Poort')).toHaveLength(20);
  expect(poses('Zaal_Lijst')).toEqual(
    frames.flatMap(([u, d, t]) => [u, 1.989, d, +((t * Math.PI) / 2).toFixed(6)]),
  );
  for (const name of [
    'T_Gevel',
    'T_Dak',
    'T_Balkon',
    'M_Vleugels',
    'Zaal_Omloop',
    'Zaal_Salon',
    'Zaal_Parket',
  ])
    expect(scene.getObjectByName(name)).toBeInstanceOf(Mesh);
  const cover = roofClearance();
  for (const [site, name] of [
    [theatre, 'T_Dak'],
    [museum, 'M_Fronton'],
    [museum, 'M_Dakterras'],
  ] as const) {
    const stamp = new Object3D();
    stamp.position.copy(site);
    stamp.rotation.y = site.yaw;
    stamp.updateMatrix();
    cover.add((scene.getObjectByName(name) as Mesh).geometry, stamp.matrix);
  }
  const elevation = cover.finish();
  expect(elevation(theatre.x - 2.67, theatre.z - 10.65)).toBeGreaterThan(52);
  expect(elevation(terraceView.x, terraceView.z)).toBeCloseTo(deck.floor, 2);
  expect(poses('M_Tafel')).toHaveLength(deck.tables.length * 4);
  expect(poses('M_Olijf')).toHaveLength(deck.pots.length * 4);
  const g = galleryPoint(0, 1.3);
  expect(elevation(g.x, g.z)).toBeGreaterThan(43);
  expect(elevation(museumArrival.x, museumArrival.z)).toBe(-Infinity);
});
