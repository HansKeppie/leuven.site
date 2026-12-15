import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, washoek } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const at = (u: number, d: number) => frontPoint(washoek, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'Washoek.glb')).buffer, '');
const corner = at(washoek.doorU, washoek.doorD);
const approach = (d: number) => ({
  x: corner.x + Math.sin(washoek.doorYaw) * d,
  z: corner.z + Math.cos(washoek.doorYaw) * d,
});

it('keeps the generic number off the side window and leaves the next two houses intact', async () => {
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Schapenstraat').map(([name]) => name)).toEqual(['De Washoek']);
    expect(hasDisplay(-207.38, 1182.37)).toBe(true);
    expect(hasDisplay(-212.22, 1180.43)).toBe(false);
    expect(hasDisplay(-216.66, 1178.56)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('stacks two rows of drums under the corner dormer and places the round sign on Schapenstraat', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [20.151, 14.993, 9.198], tolerance: 0.02,
    parts: {
      Washoek_Brick: 1, Washoek_Doors: 1, Washoek_Caps: 1, Washoek_Letters: 1, Washoek_Glass: 1,
      Washoek_Tile: 1, Washoek_Screen: 1, Washoek_Drums: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  const angle = washoek.doorYaw - washoek.yaw, c = Math.cos(angle), s = Math.sin(angle);
  const towards = (x: number, y: number) => new Raycaster(
    new Vector3(washoek.doorU + c * x + 3 * s, y, washoek.doorD - s * x + 3 * c),
    new Vector3(-s, 0, -c),
  ).intersectObject(scene);
  for (const y of [0.564, 1.732]) {
    const hits = towards(0.02, y);
    expect(hits[0].object.name).toBe('Washoek_Screen');
    const drum = hits.find(h => h.object.name === 'Washoek_Drums');
    expect(drum?.distance).toBeCloseTo(3.58, 2);
  }
  for (const y of [4.87, 8.209, 12.07]) expect(towards(0.237, y)[0].object.name).toBe('Washoek_Glass');
  const front = (u: number, y: number) =>
    new Raycaster(new Vector3(u, y, 3), new Vector3(0, 0, -1)).intersectObject(scene)[0];
  expect(front(-5.693, 1.638).object.name).toBe('Washoek_Letters');
  expect(front(-4.093, 2.01).object.name).toBe('Washoek_Doors');
  expect(front(7.035, 7.596).object.name).toBe('Washoek_Glass');
});

it('reveals only the corner recess and trims the stray gable across the pavement when loaded', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(await model());
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  try {
    const visit = fittedDisplay(washoek.file, openings);
    expect(openings.size).toBe(0);
    await Promise.resolve();
    expect(openings.size).toBe(1);
    visit.shop.position.y = 26.284;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 2);
    const inside = ({ x, z }: typeof corner, y: number) => {
      for (let i = old; i < uRoomCount.value; i++) {
        const f = uRooms.value[i], dims = uRoomSize.value[i];
        const dx = x - f.x, dz = z - f.y;
        const depth = dx * f.z + dz * f.w;
        if (y > dims.y && y < dims.z && depth > -dims.w && depth < 0.44 &&
          Math.abs(dx * f.w - dz * f.z) < dims.x) return true;
      }
      return false;
    };
    expect(inside(approach(-0.74), 27.1)).toBe(true);
    expect(inside(approach(-0.74), 30.1)).toBe(false);
    expect(inside(at(8.18, 3.16), 31.44)).toBe(true);
    expect(inside(at(8.99, 0.05), 33.81)).toBe(true);
    expect(inside(at(10.37, 0.03), 32.94)).toBe(false);
    expect(inside(at(6.78, -0.02), 31.5)).toBe(false);
    expect(inside(at(-5.693, 0.11), 27.9)).toBe(false);
    visit.dispose();
    expect(openings.size).toBe(0);
  } finally {
    load.mockRestore();
    uRoomCount.value = old;
  }
});

it('walks around the chamfer both ways and reaches the glass door without entering the machines', () => {
  const nav = playableGrid();
  expect(nav.positionOpen(corner)).toBe(false);
  const walk = [at(-12.3, -7), approach(3.21), approach(1.27), approach(2.22), at(-6.8, 1.54), at(8.5, 1.52)];
  for (let i = 1; i < walk.length; i++) {
    expect(clearPath(nav, walk[i - 1], walk[i])).toBe(true);
    expect(clearPath(nav, walk[i], walk[i - 1])).toBe(true);
  }
});
