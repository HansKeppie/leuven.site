import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { Mesh, Object3D } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { readStreetFixtures } from '../../../server/src/game/streetFixtures.ts';
import { cityGrid, WalkGrid } from '../../../shared/game.ts';
import layout from '../../../shared/begijnhof.json' with { type: 'json' };
import { photoWalk, viewpoint } from '../../../web/src/game/postcards.ts';
import { Path } from '../../../web/src/game/routes.ts';
import { roofClearance } from '../../../web/src/game/roofClearance.ts';

const dir = 'cities/leuven/static';
const city = tilesDir();
const { grid, bits } = cityGrid(Uint8Array.from(gunzipSync(readFileSync(dir + '/game/leuven.bin.gz'))).buffer);
const world = new WalkGrid(
  grid,
  bits,
  readStreetFixtures(dir),
  existsSync(join(city, 'walk-clearance.bin.gz'))
    ? gunzipSync(readFileSync(join(city, 'walk-clearance.bin.gz')))
    : undefined,
  existsSync(join(city, 'game-nav.json')) ? JSON.parse(readFileSync(join(city, 'game-nav.json'), 'utf8')) : grid,
);
function clear(points: [number, number][], half: number) {
  const path = new Path(points);
  for (let d = 0; d <= path.length; d += 0.071) {
    for (const side of [0, half, -half]) {
      const p = path.at(d, side);
      expect(world.positionOpen(p), [p.x, p.z].join(' ')).toBe(true);
    }
  }
}

it('keeps all three Dijle crossings open inside the rails and stops walkers at the edge', () => {
  clear(
    [
      [-262.42, 898.39],
      [-255.19, 900.22],
    ],
    0.18,
  );
  clear(
    [
      [-341.8, 882.66],
      [-330.7, 882.12],
    ],
    0.22,
  );
  clear(
    [
      [-259.7, 822.8],
      [-269.6, 821],
    ],
    0.16,
  );
  for (const [x, z, , a, b] of layout.bridges) {
    for (let i = 0; i <= 20; i++)
      expect(world.positionOpen({ x: x + ((a - x) * i) / 20, z: z + ((b - z) * i) / 20 })).toBe(false);
  }
  expect(world.positionOpen({ x: -207.27, z: 907.13 })).toBe(true);
  for (const [x, z, a, b] of layout.walls) expect(world.positionOpen({ x: (x + a) / 2, z: (z + b) / 2 })).toBe(false);
});

it('connects each of the five camera positions on foot without shortcuts through walls', () => {
  expect(new Set(photoWalk.map((v) => v.name)).size).toBe(5);
  for (const [i, p] of photoWalk.entries()) {
    expect(viewpoint(p)).toBe(p);
    expect(world.positionOpen(p)).toBe(true);
    if (!i) continue;
    const prev = photoWalk[i - 1];
    clear(
      [
        [prev.x, prev.z],
        [p.x, p.z],
      ],
      0.15,
    );
  }
  expect(viewpoint({ x: 95, z: 73 })).toBeUndefined();
});

it('exports real transforms for each architectural detail and indexes the visible church roof and tiled ridges for flying', async () => {
  const data = readFileSync(dir + '/game/Begijnhof.glb');
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, '');
  for (const key of [
    'Hof_Rechtestraat',
    'Linde',
    'Kruisraam',
    'Klimop',
    'Lantaarn',
    'Boogdeur',
    'Leuning',
    'Begijnhofpoort',
    'Spitsboog',
    'Sint_Jan',
    'Leien',
    'Dak',
  ]) {
    expect(scene.getObjectByName(key)).toBeInstanceOf(Mesh);
  }
  const cover = roofClearance();
  for (const mesh of scene.children) {
    if (!(mesh instanceof Mesh)) continue;
    if (mesh.name === 'Leien') cover.add(mesh.geometry);
    const poses: number[] | undefined = mesh.userData.placements;
    if (!poses) continue;
    expect(poses.every(Number.isFinite)).toBe(true);
    expect(poses.length % 7).toBe(0);
    for (let i = 0; i < poses.length; i += 7) {
      const o = new Object3D();
      o.position.fromArray(poses, i);
      o.rotation.y = poses[i + 3];
      o.scale.fromArray(poses, i + 4);
      o.updateMatrix();
      if (mesh.name === 'Dak') cover.add(mesh.geometry, o.matrix);
      if (mesh.name === 'Leuning') expect(world.positionOpen(o.position)).toBe(false);
    }
  }
  const elevation = cover.finish();
  expect(elevation(-207.25, 936.77)).toBeGreaterThan(57);
  expect(elevation(-224.58, 934.83)).toBeGreaterThan(47);
  expect(elevation(-248.9, 886.42)).toBeGreaterThan(30);
  expect(elevation(-258.7, 899.32)).toBe(-Infinity);
});
