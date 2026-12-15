import { existsSync, readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, tajMahal, tajPassage } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { tilesDir } from '../../../server/src/core/load.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = (file: string) =>
  new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

async function study(file: string, metres: [number, number, number], parts: string[]) {
  const { scene } = await model(file);
  checkBlender(scene, {
    metres,
    tolerance: 0.02,
    parts: Object.fromEntries(parts.map((part) => [file + '_' + part, 1])),
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => {
    if (part instanceof Mesh) part.material = material;
  });
  const ray = (x: number, y: number) =>
    new Raycaster(new Vector3(x, y, 3), new Vector3(0, 0, -1)).intersectObject(scene)[0];
  return { scene, ray };
}
it('sets the letter slot in the right leaf of the left door and keeps all three upper arches blind', async () => {
  const { scene, ray } = await study(
    tajMahal.file,
    [7.366, 8.379, 2.187],
    ['Brick', 'Stone', 'Arches', 'Glass', 'Doors', 'Frames', 'Blade', 'Name'],
  );
  expect(tajMahal.right - tajMahal.left).toBeCloseTo(7.2);
  for (const offset of [-0.49, 0.49]) expect(ray(tajMahal.door + offset, 0.917).object.name).toBe('TajMahal_Doors');
  expect(ray(tajMahal.door + 0.49, 0.917).point.z).toBeGreaterThan(ray(tajMahal.door - 0.49, 0.917).point.z + 0.05);
  for (const x of [tajMahal.door, 0.04, 2.376]) {
    expect(ray(x + 0.11, 1.43).object.name).toBe('TajMahal_Glass');
    expect(ray(x, 3.519).object.name).toBe('TajMahal_Arches');
    expect(ray(x, 5.25).object.name).toBe('TajMahal_Brick');
    expect(ray(x, 6.928).object.name).toBe('TajMahal_Arches');
  }
  for (const s of [-1, 1]) {
    const blade = new Raycaster(new Vector3(s * 5, 4.981, 1.082), new Vector3(-s, 0, 0)).intersectObject(scene)[0];
    expect(blade.object.name).toBe('TajMahal_Blade');
    expect(Math.abs(blade.point.x - 1.196)).toBeLessThan(0.09);
  }
});

it('fits the signed corridor beneath the two panes on Muntstraat with an opaque backdrop', async () => {
  const { scene, ray } = await study(
    tajPassage.file,
    [2.307, 5.461, 5.872],
    ['Stone', 'Glass', 'Name', 'Frames', 'Tile', 'Led', 'Hall', 'Door'],
  );
  for (const x of [-0.246, 0.246]) {
    const door = ray(x, 1.29);
    expect(door.object.name).toBe('TajPassage_Door');
    expect(door.point.z).toBeLessThan(-4.3);
    expect(ray(x, 4.084).object.name).toBe('TajPassage_Glass');
    expect(ray(Math.sign(x) * 0.882, 1.24).object.name).toBe('TajPassage_Stone');
  }
  const top = new Raycaster(new Vector3(0.14, 1.5, -1.2), new Vector3(0, -1, 0)).intersectObject(scene)[0];
  expect(top.object.name).toBe('TajPassage_Tile');
  expect(top.point.y).toBeCloseTo(0.11, 2);
  for (const s of [-1, 1]) {
    const disc = new Raycaster(new Vector3(s * 3, 4.031, 0.714), new Vector3(-s, 0, 0)).intersectObject(scene)[0];
    expect(disc.object.name).toBe('TajPassage_Name');
  }
});

it.skipIf(!existsSync(tilesDir() + '/g/0_-1.bin.gz'))(
  'keeps the tiled floor above the sloping Muntstraat terrain',
  async () => {
    const floor = terrainMesh();
    const base = frontPoint(tajPassage, 0, 1);
    const datum = floor(base.x, base.z)!;
    const { scene } = await model(tajPassage.file);
    const tiles = scene.getObjectByName('TajPassage_Tile')!;
    scene.updateMatrixWorld(true);
    for (const x of [-0.737, 0, 0.737])
      for (let z = 0; z > -4.51; z -= 0.25) {
        const p = frontPoint(tajPassage, x, z);
        const top = new Raycaster(new Vector3(x, 1.5, z), new Vector3(0, -1, 0)).intersectObject(tiles)[0];
        const clearance = datum + top.point.y - floor(p.x, p.z)!;
        expect(clearance).toBeGreaterThan(0.03);
        expect(clearance).toBeLessThan(0.12);
      }
  },
);

it('keeps the original address, samples both pavements and opens the passage only with the model present', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(await model(tajPassage.file));
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const sites = await shopSites(new AbortController().signal);
    expect(sites.shops.filter(([title]) => title === 'Taj Mahal').map(([, s]) => s)).toEqual([
      'Lakenweversstraat',
      'Muntstraat',
    ]);
    for (const { x, z } of [tajMahal, tajPassage]) expect(sites.hasDisplay(x, z)).toBe(true);
    const visit = fittedDisplay(tajPassage.file, openings);
    expect(openings.size).toBe(0);
    await Promise.resolve();
    expect(openings.size).toBe(1);
    visit.shop.position.y = 30;
    for (const reveal of openings) reveal();
    expect(uRooms.value[old].x).toBe(tajPassage.x);
    expect(uRooms.value[old].y).toBe(tajPassage.z);
    expect(uRoomSize.value[old].toArray()).toEqual([0.781, 30 - 0.083, 30 + 2.64, 4.77]);
    visit.dispose();
    expect(openings.size).toBe(0);
  } finally {
    vi.unstubAllGlobals();
    load.mockRestore();
    uRoomCount.value = old;
  }
});

it('reaches both thresholds without walking through the building or obstructing either street', () => {
  const nav = playableGrid();
  const front = (u: number, d: number) => frontPoint(tajMahal, u, d);
  const passage = (u: number, d: number) => frontPoint(tajPassage, u, d);
  for (let d = 2.47; d <= 5; d += 0.05) expect(clearPath(nav, front(-10.2, d), front(9.18, d)), String(d)).toBe(true);
  for (let u = tajMahal.door - 0.753; u <= tajMahal.door + 0.753; u += 0.03) {
    expect(clearPath(nav, front(u, 4.26), front(u, 1.37)), String(u)).toBe(true);
    expect(nav.positionOpen(front(u, 0.22))).toBe(false);
  }
  for (let d = 3; d <= 4.78; d += 0.05) expect(clearPath(nav, passage(-6.1, d), passage(6.3, d)), String(d)).toBe(true);
  for (let u = -0.27; u < 0.28; u += 0.03) {
    expect(clearPath(nav, passage(u, 4), passage(u, 1.18)), String(u)).toBe(true);
    expect(nav.positionOpen(passage(u, -0.21))).toBe(false);
  }
});
