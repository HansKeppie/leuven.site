import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { antonius, frontPoint } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const at = (u: number, d: number) => frontPoint(antonius, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'Antonius.glb')).buffer, '');

it('replaces the former theatre sign and generic letterbox without touching the next door', async () => {
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    const street = shops.filter(([, name]) => name === 'Redingenstraat');
    expect(street.map(([name]) => name)).toEqual(['Sint-Antoniusschool']);
    expect(hasDisplay(-242.86, 512)).toBe(true);
    expect(hasDisplay(-227.45, 508.66)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('steps the three-bay gable above the single-storey arched entrance', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [17.73, 13.30, 12.97], tolerance: 0.02,
    parts: {
      Antonius_Brick: 1, Antonius_Caps: 1, Antonius_Glass: 1, Antonius_Windows: 1,
      Antonius_Arch: 1, Antonius_Tile: 1, Antonius_Plates: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  const front = (u: number, y: number) =>
    new Raycaster(new Vector3(u, y, 3), new Vector3(0, 0, -1)).intersectObject(scene)[0];
  const centre = -7.135;
  for (const x of [centre - 3.278, centre, centre + 3.278]) {
    expect(front(x, 2.92).object.name).toBe('Antonius_Windows');
    expect(front(x + 0.213, 2.92).object.name).toBe('Antonius_Glass');
  }
  expect(front(centre, 7.68).object.name).toBe('Antonius_Windows');
  expect(front(centre, 12.22).object.name).toBe('Antonius_Brick');
  expect(front(centre + 1.21, 12.22)).toBeUndefined();
  expect(front(antonius.door + 0.027, 2.641).object.name).toBe('Antonius_Arch');
  expect(front(antonius.door, 3.478).object.name).toBe('Antonius_Brick');
  expect(front(antonius.door, 4.93).point.z).toBeLessThan(-1.5);
  const party = new Raycaster(new Vector3(1.43, 7.27, -1.55), new Vector3(1, 0, 0)).intersectObject(scene)[0];
  expect(party.object.name).toBe('Antonius_Brick');
  expect(party.point.x).toBeCloseTo(4.335, 2);
});

it('clips the old hip only above the entrance and up to the party line', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(await model());
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  try {
    const visit = fittedDisplay(antonius.file, openings);
    expect(openings.size).toBe(0);
    await Promise.resolve();
    expect(openings.size).toBe(1);
    visit.shop.position.y = 22.403;
    for (const reveal of openings) reveal();
    const frame = uRooms.value[old], dims = uRoomSize.value[old];
    const inside = (u: number, d: number, y: number) => {
      const { x, z } = at(u, d);
      const dx = x - frame.x, dz = z - frame.y;
      const depth = dx * frame.z + dz * frame.w;
      return y > dims.y && y < dims.z && depth > -dims.w && depth < 0.44 &&
        Math.abs(dx * frame.w - dz * frame.z) < dims.x;
    };
    expect(inside(-1.39, -5.52, 33.94)).toBe(true);
    expect(inside(antonius.door, 0, 25.415)).toBe(false);
    expect(inside(4.52, -0.035, 30)).toBe(false);
    expect(inside(4.25, -4.37, 30)).toBe(false);
    expect(inside(-7.48, -26.93, 34.19)).toBe(false);
    visit.dispose();
    expect(openings.size).toBe(0);
  } finally {
    load.mockRestore();
    uRoomCount.value = old;
  }
});

it('walks both ways along the cabinet and reaches the closed door at number four', () => {
  const nav = playableGrid();
  expect(nav.positionOpen(at(-2.44, 0.35))).toBe(false);
  for (let d = 1.2; d <= 3; d += 0.1) expect(clearPath(nav, at(-12.2, d), at(4, d))).toBe(true);
  expect(clearPath(nav, at(-0.15, 2.67), at(antonius.door, 0.994))).toBe(true);
});
