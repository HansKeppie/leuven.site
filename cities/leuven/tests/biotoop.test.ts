import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { biotoop, frontPoint } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const at = (u: number, d: number) => frontPoint(biotoop, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'Biotoop.glb')).buffer, '');

it('keeps the basement lights, street windows and plaque in separate parts of the mill wall', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [21.77, 16.79, 6.69], tolerance: 0.02,
    parts: {
      Biotoop_Brick: 1, Biotoop_Stone: 1, Biotoop_Glass: 1, Biotoop_Frame: 1, Biotoop_Render: 1,
      Biotoop_Steps: 1, Biotoop_Door: 1, Biotoop_Passage: 1, Biotoop_Letters: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  const front = (u: number, y: number) =>
    new Raycaster(new Vector3(u, y, 3), new Vector3(0, 0, -1)).intersectObject(scene)[0];
  expect(Math.abs(at(biotoop.left, 0).x + 291.6875)).toBeLessThan(0.01);
  expect(Math.abs(at(biotoop.right, 0).z - 764.3125)).toBeLessThan(0.02);
  expect(front(-5.177, 2.57).object.name).toBe('Biotoop_Letters');
  expect(front(-4.555, 2.57).object.name).toBe('Biotoop_Brick');
  for (const x of [-3.36, 0.015, 3.39]) {
    expect(front(x, 2.57).object.name).toBe('Biotoop_Glass');
    for (const offset of [-0.71, 0, 0.71]) expect(front(x + offset, 0.56).object.name).toBe('Biotoop_Glass');
  }
  expect(front(biotoop.passage, 2.04).point.z).toBeLessThan(-5.8);
  expect(front(biotoop.passage, 4.65).object.name).toBe('Biotoop_Render');
  const door = new Raycaster(new Vector3(-9, 2.14, -3.37), new Vector3(1, 0, 0)).intersectObject(scene)[0];
  expect(door.object.name).toBe('Biotoop_Door');
  expect(door.point.x).toBeCloseTo(-6.04, 2);
  for (let i = 0; i < 6; i++) {
    const top = new Raycaster(new Vector3(-6, 3, -0.035 - i * 0.331), new Vector3(0, -1, 0)).intersectObject(scene)[0];
    expect(top.object.name).toBe('Biotoop_Steps');
    expect(top.point.y).toBeCloseTo(0.258 + i * 0.18, 3);
  }
});

it('hides the old letterbox and opens just the passage when the replacement is visible', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(await model());
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const sites = await shopSites(new AbortController().signal);
    expect(sites.hasDisplay(-280.82, 764)).toBe(true);
    expect(sites.hasDisplay(-265.53, 764.56)).toBe(false);
    const visit = fittedDisplay(biotoop.file, openings);
    expect(openings.size).toBe(0);
    await Promise.resolve();
    expect(openings.size).toBe(1);
    visit.shop.position.y = 22.042;
    for (const reveal of openings) reveal();
    expect(uRooms.value[old].x).toBeCloseTo(at(biotoop.passage, 0).x, 4);
    expect(uRoomSize.value[old].x).toBeCloseTo(3.98);
    expect(uRoomSize.value[old].z).toBeCloseTo(25.722);
    visit.dispose();
    expect(openings.size).toBe(0);
  } finally {
    load.mockRestore();
    vi.unstubAllGlobals();
    uRoomCount.value = old;
  }
});

it('keeps the street clear in both directions and reaches the foot of the stairs', () => {
  const nav = playableGrid();
  for (let d = 1.55; d <= 3; d += 0.1) expect(clearPath(nav, at(-15, d), at(6, d))).toBe(true);
  expect(clearPath(nav, at(-10.7, 2.4), at(-6.8, 0.85))).toBe(true);
  expect(nav.positionOpen(at(-6.8, -0.5))).toBe(false);
});
