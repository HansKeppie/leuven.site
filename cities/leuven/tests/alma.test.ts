import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { alma, frontPoint } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { playableGrid } from './playableGrid.ts';
import { checkBlender } from './checkBlender.ts';

const dir = 'cities/leuven/static/game/';
const p = (u: number, d: number) => frontPoint(alma, u, d);
const lobby = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'Alma2.glb')).buffer, '');

it('puts the single display at the courtyard lobby and clears the faculty windows beside it', async () => {
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([name]) => name === 'Alma 2')).toEqual([
      ['Alma 2', 'Edward Van Evenstraat', 'restaurant', alma.x, alma.z, alma.yaw, 9.64],
    ]);
    expect(hasDisplay(190.41, 643.01)).toBe(false);
    for (const [u, d] of [
      [-18, -4.51],
      [-7, -4],
      [0, 0],
      [6, -3.69],
      [8.49, 2.1],
      [8.4, 11],
    ]) {
      const { x, z } = p(u, d);
      expect(hasDisplay(x, z)).toBe(true);
    }
  } finally {
    vi.unstubAllGlobals();
  }
});

it('sets the four front doors and side pair below the illuminated sign and recessed faculty windows', async () => {
  const { scene } = await lobby();
  checkBlender(scene, {
    metres: [30.917, 16.972, 18.502],
    tolerance: 0.02,
    parts: {
      Alma_Brick: 1,
      Alma_Glass: 1,
      Alma_Frame: 1,
      Alma_Doors: 1,
      Alma_Screen: 1,
      Alma_Led: 1,
      Alma_Stone: 1,
      Alma_Leaves: 1,
    },
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = mat;
  });
  const ray = (u: number, y: number, d = 2.2) =>
    new Raycaster(new Vector3(u, y, d), new Vector3(0, 0, -1)).intersectObject(scene)[0];
  for (const x of [-1.86, -0.62, 0.62, 1.86]) {
    expect(ray(x, 1.154).object.name).toBe('Alma_Doors');
    expect(ray(x, 1.88).object.name).toBe('Alma_Screen');
  }
  for (const d of [-1.77, -0.57]) {
    const side = new Raycaster(new Vector3(-6, 1.155, d), new Vector3(1, 0, 0)).intersectObject(scene)[0];
    expect(side.object.name).toBe('Alma_Doors');
    expect(side.point.x).toBeCloseTo(alma.left - 0.114, 1);
  }
  expect(ray(0.25, 3.8).object.name).toBe('Alma_Frame');
  expect(ray(0.25, 5.21).object.name).toBe('Alma_Led');
  expect(ray(0.25, 6.53).object.name).toBe('Alma_Glass');
  expect(ray(0.25, 8.14).point.z).toBeLessThan(-3.55);
  expect(ray(0.25, 8.14).object.name).toBe('Alma_Brick');
  const fromRamp = new Vector3(0, 2.04, 9.25);
  const towardsSign = new Vector3(0, 5.21, -2.52).sub(fromRamp).normalize();
  expect(new Raycaster(fromRamp, towardsSign).intersectObject(scene)[0].object.name).toBe('Alma_Led');
  mat.dispose();
});

it('cuts only the protruding storeys while the replacement is visible', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(await lobby());
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  try {
    const visit = fittedDisplay(alma.file, openings);
    expect(openings.size).toBe(0);
    await Promise.resolve();
    expect(openings.size).toBe(1);
    visit.shop.position.y = 37.32;
    for (const reveal of openings) reveal();
    expect(uRooms.value[old].toArray()).toEqual([alma.x, alma.z, Math.sin(alma.yaw), Math.cos(alma.yaw)]);
    expect(uRoomSize.value[old].x).toBeGreaterThan(alma.right);
    expect(uRoomSize.value[old].z).toBeGreaterThan(53.69);
    expect(uRoomSize.value[old].w).toBe(4.24);
    visit.dispose();
    expect(openings.size).toBe(0);
  } finally {
    uRoomCount.value = old;
    load.mockRestore();
  }
});

it('keeps both approaches and the turn at the foot of the ramp clear beside the two raised beds', () => {
  const nav = playableGrid();
  for (let j = -13; j <= 13; j++) {
    const t = j / 20;
    expect(clearPath(nav, p(-20, 2.08 + t), p(3.21, 2.08 + t))).toBe(true);
    expect(clearPath(nav, p(-5.1 + t, 11.38), p(-5.1 + t, 5.63))).toBe(true);
    expect(clearPath(nav, p(-5.1, 5.55 + t), p(0, 5.55 + t))).toBe(true);
    expect(clearPath(nav, p(t, 14.4), p(t, 1.28))).toBe(true);
    expect(clearPath(nav, p(-6.34 + t, 1.37), p(-6.34 + t, -1.23))).toBe(true);
  }
  for (const [u, d] of [
    [-10.61, 6.52],
    [-5.37, 3.53],
    [6.76, 0],
    [-3.64, 8.3],
    [-13, -2.24],
  ])
    expect(nav.positionOpen(p(u, d))).toBe(false);
});
