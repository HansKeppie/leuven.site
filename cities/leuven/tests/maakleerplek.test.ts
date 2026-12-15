import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, maakleerplek } from '../../../shared/fittedFronts.ts';
import { quay } from '../../../shared/vaartkom.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const at = (u: number, d: number) => frontPoint(maakleerplek, u, d);

async function load(file: string) {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  scene.updateMatrixWorld(true);
  return scene;
}

it('keeps one Maakleerplek on Stapelhuisstraat and generated doors off the adjoining mill walls', async () => {
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([name]) => name === 'Maakleerplek')).toEqual([
      ['Maakleerplek', 'Stapelhuisstraat', 'tool_hire', maakleerplek.x, maakleerplek.z, maakleerplek.yaw, 8.8],
    ]);
    expect(hasDisplay(334.82, -757.5)).toBe(true);
    expect(hasDisplay(325.94, -757.9)).toBe(true);
    expect(hasDisplay(272.17, -799.44)).toBe(true);
    expect(hasDisplay(312.26, -760.47)).toBe(true);
    expect(hasDisplay(323.97, -767.59)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('fits four bays and the second-bay door to the house, turning at the warehouse arch', async () => {
  // Ground vertices on the two consecutive walls of building tile 0_0.
  const left = at(maakleerplek.left, 0), right = at(maakleerplek.right, 0);
  expect(Math.hypot(left.x - 339.3125, left.z + 758.5625)).toBeLessThan(0.02);
  expect(Math.hypot(right.x - 330.375, right.z + 756.25)).toBeLessThan(0.02);
  expect(Math.hypot(right.x + 9.47 * Math.cos(maakleerplek.millYaw) - 321.4375,
    right.z - 9.47 * Math.sin(maakleerplek.millYaw) + 759.375)).toBeLessThan(0.03);
  const scene = await load(maakleerplek.file);
  checkBlender(scene, {
    metres: [22.332, 15.856, 33.732], tolerance: 0.02,
    parts: {
      Maakleerplek_Brick: 1, Maakleerplek_Caps: 1, Maakleerplek_Door: 1, Maakleerplek_Frames: 1,
      Maakleerplek_Glass: 1, Maakleerplek_Lime: 1, Maakleerplek_Mill: 1, Maakleerplek_Side: 1,
      Maakleerplek_Plinth: 1, Maakleerplek_Tile: 1,
    },
  });
  const front = (u: number, y: number) => new Raycaster(
    new Vector3(u + 0.179, y, 3), new Vector3(0, 0, -1),
  ).intersectObject(scene)[0].object.name;
  for (const x of [-3.554, maakleerplek.door, 0.938, 3.202]) {
    expect(front(x, 2.15)).toBe(x === maakleerplek.door ? 'Maakleerplek_Door' : 'Maakleerplek_Glass');
    for (const y of [5.56, 8.57]) expect(front(x, y)).toBe('Maakleerplek_Glass');
  }
  const angle = maakleerplek.millYaw - maakleerplek.yaw, c = Math.cos(angle), s = Math.sin(angle);
  const arch = new Raycaster(new Vector3(maakleerplek.right + 1.28 * c + 3 * s, 2.1, 3 * c - 1.28 * s),
    new Vector3(-s, 0, -c)).intersectObject(scene)[0];
  expect(arch.object.name).toBe('Maakleerplek_Mill');
  expect(arch.distance).toBeCloseTo(2.57, 1);
});

it('sets the grain bins back from the quay lane between the gated corner and the pharmacy', async () => {
  const scene = await load('Haven');
  const tower = scene.getObjectByName('H_Mill')!, bins = scene.getObjectByName('H_Molens')!;
  expect(new Box3().setFromObject(tower).max.x).toBeCloseTo(210, 1);
  const inland = (u: number) => new Raycaster(
    new Vector3(u, 1.7, 42), new Vector3(0, 0, 1),
  ).intersectObjects([tower, bins])[0];
  expect(inland(201).object).toBe(tower);
  for (const u of [211, 219, 231]) {
    expect(inland(u).object).toBe(bins);
    expect(inland(u).point.z).toBeCloseTo(60, 0);
  }
  expect(inland(237).point.z).toBeGreaterThan(84);
});

it('walks both courtyard approaches and the quay lane, keeping clear of the rack and scaffold', () => {
  const nav = playableGrid();
  const walks = [
    [at(-16, 5.2), at(-9, 4.6), at(-3.15, 7.36), at(-1.32, 3.8), at(-1.32, 1.37), at(-1.32, 2),
      at(7.5, 6.1), at(3.6, 2.1), at(-9, 2.15)],
    [quay(239, 42), quay(219, 42), quay(219, 55), quay(219, 42), quay(191, 42)],
  ];
  for (const path of walks) {
    for (let i = 1; i < path.length; i++) {
      expect(clearPath(nav, path[i - 1], path[i])).toBe(true);
      expect(clearPath(nav, path[i], path[i - 1])).toBe(true);
    }
  }
  expect(nav.positionOpen(at(-5.231, -1.447))).toBe(false);
  expect(nav.positionOpen(at(-5.64, -6.31))).toBe(false);
  expect(nav.positionOpen(at(-8, -6.31))).toBe(true);
});
