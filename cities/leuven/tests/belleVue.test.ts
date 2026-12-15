import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, belleVue, belleVueLamp, belleVueLocal } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const at = (u: number, d: number) => frontPoint(belleVue, u, d);
const { left, turn, doorU, doorD, doorAngle, corner, right, pole, x, z, yaw, file } = belleVue;
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('matches number 1A to the two chamfers and reserves the angled doorway and both shutters', async () => {
  const centre = belleVueLocal(toX(4.71870011799), toZ(50.88037702444));
  expect(centre.u).toBeCloseTo(3.88, 2);
  expect(centre.v).toBeCloseTo(-4.52, 2);
  for (const [u, d, x, z] of [[left, -1.47, 1274.26, -68.23], [turn, 0, 1273.84, -66.28],
    [corner, -0.02, 1279.66, -58.22], [right, -1.03, 1281.57, -57.29]]) {
    const p = at(u, d);
    expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(0.026);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Willem Coosemansstraat')).toEqual([
      ['Belle-Vue Shop', 'Willem Coosemansstraat', 'convenience', x, z, yaw, 3.7],
    ]);
    for (const [u, d] of [[left, -8.67], [left, -4.16], [doorU, doorD], [turn, 0], [0, 0], [6.79, 0]]) {
      const p = at(u, d);
      expect(hasDisplay(p.x, p.z)).toBe(true);
    }
    const p = at(left, -11.12);
    expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('faces the sign and door out from the corner with two rows of windows under one flat roof', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [14.041, 9.804, 12.046], tolerance: 0.02,
    parts: {
      BelleVue_Brick: 1, BelleVue_Roof: 1, BelleVue_Stone: 1, BelleVue_Frames: 1, BelleVue_Glass: 1,
      BelleVue_Front: 1, BelleVue_Gate: 1, BelleVue_Return: 1, BelleVue_Door: 1, BelleVue_Lettering: 1,
      BelleVue_Lamp: 1, BelleVue_Led: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  const hit = (u: number, h: number, d = 3, angle = 0) =>
    new Raycaster(new Vector3(u, h, d), new Vector3(-Math.sin(angle), 0, -Math.cos(angle))).intersectObject(scene)[0];
  const door = (h: number) => hit(doorU + 2 * Math.sin(doorAngle), h, doorD + 2 * Math.cos(doorAngle), doorAngle);
  expect(door(1.71).object.name).toBe('BelleVue_Door');
  expect(door(3.227).object.name).toBe('BelleVue_Lettering');
  expect(door(3.227).distance).toBeCloseTo(1.81, 2);
  expect(hit(-0.271, 1.389).object.name).toBe('BelleVue_Front');
  expect(hit(6.661, 1.389).object.name).toBe('BelleVue_Gate');
  expect(hit(-6, 1.415, -4.491, -Math.PI / 2).object.name).toBe('BelleVue_Return');
  for (const h of [4.617, 7.435]) {
    expect(hit(0.932, h).object.name).toBe('BelleVue_Stone');
    for (const u of [-0.271, 3.722, 6.661]) expect(hit(u, h).object.name).toBe('BelleVue_Glass');
  }
  const lamp = belleVueLocal(belleVueLamp.x, belleVueLamp.z);
  expect(hit(lamp.u, 0.6, lamp.v + 0.6).object.name).toBe('BelleVue_Lamp');
  expect(hit(lamp.u, 4.172, lamp.v + 0.6).object.name).toBe('BelleVue_Led');
  for (const u of [-3.23, -0.33, 1.939, 5.361, 9.113]) {
    const ray = new Raycaster(new Vector3(u, 13, -4.305), new Vector3(0, -1, 0));
    const roof = ray.intersectObject(scene)[0];
    expect(roof.object.name).toBe('BelleVue_Roof');
    expect(roof.point.y).toBeCloseTo(9.516, 2);
  }
});

it('clears both old pitched roofs only while the replacement model is loaded', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(await model());
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const visit = fittedDisplay(file, openings);
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    visit.shop.position.y = 35.807;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const frame = uRooms.value[old], size = uRoomSize.value[old];
    const centre = belleVueLocal(frame.x, frame.y);
    expect(centre.v).toBeCloseTo(0, 3);
    expect(frame.w).toBeCloseTo(Math.cos(yaw), 4);
    expect(centre.u - size.x).toBeLessThan(-3.365);
    expect(centre.u + size.x).toBeGreaterThan(9.888);
    expect(centre.u + size.x).toBeLessThan(10);
    expect(size.z - visit.shop.position.y).toBeGreaterThan(10.815);
    expect(size.w).toBeGreaterThan(9.192);
    expect(size.w).toBeLessThan(9.24);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('keeps both approaches and the gate clear and prevents walking through the corner, cabinet or lamp', () => {
  const nav = playableGrid();
  const route = [at(-6.12, -13.21), at(-5.28, -7.41), at(-5.64, -3.59), at(-5.1, 1.52), at(-3.29, -0.139),
    at(-5.1, 1.52), at(-1.88, 2.1), at(0.22, 2.413), at(3.92, 1.695), at(pole, 1.48), at(7, 1.22),
    at(10.22, 1.8), at(13.62, -0.35), at(10.92, 1.47), at(6.71, 4.53), at(2.43, 8.85),
    at(-3.08, 6.81), at(-7.46, 4.74), at(-8.23, -1.52), at(-6.52, -10.51)];
  for (const [i, p] of route.entries()) {
    expect(nav.positionOpen(p)).toBe(true);
    if (i) expect(clearPath(nav, route[i - 1], p)).toBe(true);
  }
  for (let k = 0; k <= 24; k++) {
    const d = 0.6 + k * 0.05, u = left - 1 - k * 0.05;
    expect(clearPath(nav, at(turn, d), at(corner, d))).toBe(true);
    expect(clearPath(nav, at(u, -8.68), at(u, -1.47))).toBe(true);
  }
  expect(clearPath(nav, at(4, 2.82), at(7, 2.82))).toBe(true);
  for (const [u, d] of [[left, -4], [doorU, doorD], [turn, 0], [0.83, -0.46], [1.22, -1.2], [6.76, 0],
    [right, -1.03], [pole, 2.273], [-3.584, -6.367]]) expect(nav.positionOpen(at(u, d))).toBe(false);
});
