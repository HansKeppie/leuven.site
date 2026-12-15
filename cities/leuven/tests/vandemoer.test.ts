import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { square, stationHeight, stationPoint } from '../../../shared/benedenplein.ts';
import { frontPoint, vanDeMoer } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const at = (u: number, d: number) => frontPoint(vanDeMoer, u, d);
const { left, right, join, door } = vanDeMoer;

it('fits two glazed units between the station passage and the lower stair landing', async () => {
  for (const [edge, [u, , v]] of [[right, square[0]], [left, square[1]]] as const) {
    const end = stationPoint(u, v), p = at(edge, 0);
    expect(Math.hypot(end.x - p.x, end.z - p.z)).toBeLessThan(0.06);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Benedenplein')).toEqual([
      ['Van De Moer Instruments', 'Benedenplein', 'musical_instrument', vanDeMoer.x, vanDeMoer.z, vanDeMoer.yaw, 8.8],
    ]);
    for (const u of [left + 0.1, join, door, right - 0.1]) {
      const { x, z } = at(u, 0);
      expect(hasDisplay(x, z)).toBe(true);
    }
    const p = stationPoint(0, 0);
    expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('keeps the music sign, guitars and piano behind the right-hand glazing', async () => {
  const data = readFileSync(dir + vanDeMoer.file + '.glb');
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, '');
  checkBlender(scene, {
    metres: [15.186, 14.725, 1.01], tolerance: 0.02,
    parts: {
      VanDeMoer_Frames: 1, VanDeMoer_Gallery: 1, VanDeMoer_Screen: 1, VanDeMoer_Glass: 1,
      VanDeMoer_Instruments: 1, VanDeMoer_Letters: 1, VanDeMoer_Led: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  const parts = (u: number, y: number) => [...new Set(
    new Raycaster(new Vector3(u, y, 2), new Vector3(0, 0, -1)).intersectObject(scene).map(hit => hit.object.name),
  )];
  expect(parts(door, 1.72)[0]).toBe('VanDeMoer_Frames');
  for (const offset of [-0.5, 0.5]) {
    expect(parts(door + offset, 1.72).slice(0, 2)).toEqual(['VanDeMoer_Screen', 'VanDeMoer_Glass']);
  }
  for (const u of [-2.14, 1.615]) {
    expect(parts(u, 0.865).slice(0, 2)).toEqual(['VanDeMoer_Screen', 'VanDeMoer_Instruments']);
    expect(parts(u, 4.82).slice(0, 2)).toEqual(['VanDeMoer_Screen', 'VanDeMoer_Letters']);
  }
  expect(parts(join - 1.52, 4.82)[0]).toBe('VanDeMoer_Glass');
  expect(parts(join, 7.07)).toContain('VanDeMoer_Gallery');
  expect(parts(right + 0.1, 1.53)).toHaveLength(0);
});

it('walks on the lower square from the tunnel past the doors to the stairs and back', () => {
  const nav = playableGrid();
  for (const u of [join + 0.2, 0, door]) expect(nav.positionOpen(at(u, 0.72))).toBe(false);
  const route = [stationPoint(-9, -0.55), stationPoint(2, -0.55), at(door, 3.8), at(door, 1.96),
    at(0.13, 2.13), at(-5, 2.1), at(-8.04, 3.41), at(-8, 9.3), at(-17, 10.36), at(-8.4, 8.9),
    at(-1.5, 9), at(-1, 4.7), at(door, 3.8), stationPoint(2, -0.55), stationPoint(-9, -0.55)];
  for (const [i, p] of route.entries()) {
    expect(stationHeight(p.x, p.z, 0)).toBeGreaterThanOrEqual(24.8);
    expect(nav.positionOpen(p)).toBe(true);
    if (i) expect(clearPath(nav, route[i - 1], p)).toBe(true);
  }
});
