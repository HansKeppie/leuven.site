import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { Mesh, Object3D, Vector3, DoubleSide, Raycaster, MeshBasicMaterial } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { readStreetFixtures } from '../../../server/src/game/streetFixtures.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { packedMesh, tracePackedMesh } from '../../../shared/packedMesh.ts';
import { cityGrid, WalkGrid } from '../../../shared/game.ts';
import {
  museumArrival,
  theatreArrival,
  foyer,
  theatrePassages,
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
it('walks through the foyer and back to the avenue, keeping tables and walls solid', () => {
  for (const stop of [foyer.approach, foyer.exit]) expect(world.positionOpen(stop)).toBe(true);
  const p = { ...foyer.approach };
  const move = (u: number, d: number) => {
    const goal = foyer.point(u, d);
    foyer.walk(world, p, goal.x - p.x, goal.z - p.z);
    return foyer.local(p);
  };
  expect(move(0, -7).d).toBeCloseTo(-7, 4);
  expect(foyer.visit(p)?.inside).toBe(true);
  expect(move(0, -36).d).toBeGreaterThan(-layout.foyer.depth + 0.6);
  for (const [u, d] of layout.foyer.tables) expect(foyer.access(u, d)).toBe(false);
  move(0, -3.9);
  expect(move(-7, -3.9).u).toBeGreaterThan(-1.5);
  move(0, -3.9);
  expect(move(0, 3.4).d).toBeCloseTo(3.4, 4);
  expect(foyer.visit(p)?.inside).toBe(false);
  move(5.542, 3.4);
  expect(move(5.542, -4).d).toBeGreaterThan(0.9);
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

async function theatreModel() {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(dir + '/game/Kunsten.glb')).buffer,
    '',
  );
  scene.rotation.y = theatre.yaw;
  scene.position.copy(theatre);
  scene.updateMatrixWorld(true);
  return scene;
}

it('leaves both through arches open on foot and makes the rendered jambs solid', async () => {
  const scene = await theatreModel();
  const gate = scene.getObjectByName('T_Doorgangen') as Mesh;
  gate.material = new MeshBasicMaterial({ side: DoubleSide });
  for (const { point, width, radius } of theatrePassages) {
    const from = point(0, 1),
      to = point(0, -1);
    const ray = new Raycaster(undefined, new Vector3(to.x - from.x, 0, to.z - from.z).normalize(), 0, 3.8);
    for (let i = -26; i <= 26; i++) {
      const u = i * 0.1;
      if (Math.abs(Math.abs(u) - radius) < 0.05) continue;
      const p = point(u, 1.3);
      ray.ray.origin.set(p.x, theatre.y + 1.66, p.z);
      expect(ray.intersectObject(gate, false).length > 0).toBe(Math.abs(u) > radius);
    }
    for (const side of [-1, 1]) {
      expect(world.positionOpen(point((side * (width / 2 + radius)) / 2, -0.36))).toBe(false);
      for (let d = -1.87; d < 4.8; d += 0.08) expect(world.positionOpen(point(side * 0.67, d))).toBe(true);
    }
  }
});

it('opens only the centre door of the exported façade and keeps the aisle clear', async () => {
  const scene = await theatreModel();
  const material = new MeshBasicMaterial({ side: DoubleSide });
  const parts = ['T_Gevel', 'T_Ingang', 'F_Marmer'].map(name => scene.getObjectByName(name) as Mesh);
  for (const mesh of parts) mesh.material = material;
  for (const u of [-5.542, -0.65, 0, 0.65, 5.542]) {
    for (const y of [0.26, 1.65]) {
      const start = foyer.point(u, 3.4);
      const ray = new Raycaster(
        new Vector3(start.x, foyer.y + y, start.z),
        new Vector3(-Math.sin(theatre.yaw), 0, -Math.cos(theatre.yaw)), 0, 12.3,
      );
      expect(ray.intersectObjects(parts).length > 0).toBe(Math.abs(u) > 1);
    }
  }
  const doors = scene.getObjectByName('T_Deuren')!.userData.poses;
  expect(doors).toHaveLength(4 * 4);
  expect(doors.filter((_: number, i: number) => i % 4 === 0)).not.toContain(0);
  expect(scene.getObjectByName('F_Tafel')!.userData.poses).toEqual(
    layout.foyer.tables.flatMap(([u, d]) => [u, layout.foyer.floor, d, 0]),
  );
});

it('fits the two bowed bays, the full stone balcony and the three separate iron guards', async () => {
  const scene = await theatreModel();
  const blocks = scene.getObjectByName('T_Buren') as Mesh;
  blocks.material = new MeshBasicMaterial({ side: DoubleSide });
  const generated = JSON.parse(readFileSync(dir + '/game/winkelstraten.json', 'utf8')).Bondgenotenlaan as number[][];
  for (const [name, [x, z, a, b]] of Object.entries(layout.neighbours)) {
    const width = Math.hypot(a - x, b - z),
      c = (a - x) / width,
      s = (z - b) / width;
    const project = (u: number, h: number) => {
      const ray = new Raycaster(
        new Vector3((x + a) / 2 + u * c + s * 2, theatre.y + h, (z + b) / 2 - u * s + c * 2),
        new Vector3(-s, 0, -c),
        0,
        2,
      );
      return 2 - (ray.intersectObject(blocks, false)[0]?.distance ?? 2);
    };
    expect(generated.some(([u, v]) => Math.hypot(u - (x + a) / 2, v - (z + b) / 2) < 0.1)).toBe(false);
    if (name.startsWith('19')) {
      if (name === '19return') expect(project(0, 1.48)).toBeCloseTo(0, 3);
      expect(project(0, 5.25)).toBeGreaterThan(0.7);
      expect(project(0, 8.67)).toBeGreaterThan(project(1.43, 8.67) + 0.35);
    } else if (name === '17') {
      for (const u of [-2.84, 0, 2.84]) expect(project(u, 7.35)).toBeGreaterThan(1);
    } else if (name === '23') {
      for (const u of [-2.041, 0, 2.041]) expect(project(u, 8.595)).toBeGreaterThan(0.5);
      for (const u of [-1, 1]) expect(project(u, 8.595)).toBeLessThan(0.35);
    } else expect(project(0, 15.791)).toBeGreaterThan(0.47);
  }
});

const hallTile = join(city, 'b/0_0.bin.gz');
it.skipIf(!existsSync(hallTile))(
  'clears the city roof and brings the 30 m ridge forward to the measured position',
  async () => {
    const scene = await theatreModel();
    const cover = roofClearance();
    cover.add((scene.getObjectByName('T_Dak') as Mesh).geometry, scene.matrixWorld);
    const height = cover.finish();
    const tile = packedMesh(decodeTile(Uint8Array.from(gunzipSync(readFileSync(hallTile))).buffer, true).s)!;
    let gap = Infinity;
    for (let d = 1; d <= 21; d += 0.375) {
      for (let u = -14; u <= 17; u += 0.375) {
        if (u > 14 && (d < 8.7 || d > 13)) continue;
        if (d < 5.55 && Math.abs(u) > 8.82) continue;
        const { x, z } = new Vector3(u, 0, -d).applyMatrix4(scene.matrixWorld);
        const old = tracePackedMesh(tile, 500, -500, { x, y: 90, z }, { x: 0, y: -1, z: 0 }, 120, true);
        if (!old) continue;
        gap = Math.min(gap, height(x, z) - old.point.y);
      }
    }
    expect(gap).toBeGreaterThan(0.04);
    const ridge = new Vector3(0, 0, -15).applyMatrix4(scene.matrixWorld);
    expect(height(ridge.x, ridge.z) - theatre.y).toBeCloseTo(30.3, 0);
  },
);
