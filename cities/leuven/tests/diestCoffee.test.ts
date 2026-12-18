import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { clearPath } from '../../../shared/game.ts';
import { coffeeDisplays as rows, coffeeCentre } from '../../../shared/diestWest.ts';
import plan from '../../../shared/diestCoffee.json';
import { coffeeWindow, coffeeUpper } from '../../../web/src/game/diestWest.ts';
import { shopSites, type Shop } from '../../../web/src/game/shopSites.ts';
import { elevation, type StreetWall } from '../../../web/src/game/winkelstraten.ts';
import { playableGrid } from './playableGrid.ts';
import { checkBlender } from './checkBlender.ts';

const dir = 'cities/leuven/static/game/';
function point(i: number, u: number, d: number) {
  const { x, z, yaw } = rows[i];
  return { x: x + Math.cos(yaw) * u + Math.sin(yaw) * d, z: z - u * Math.sin(yaw) + d * Math.cos(yaw) };
}

const doors = [
  [0, -0.911],
  [1, -1.19],
  [2, 1.175],
  [3, 6.755],
  [4, -7.881],
  [5, -1.392],
  [6, 1.228],
  [7, -0.424],
  [8, -0.719],
  [9, -1.454],
  [10, 3.466],
  [11, -1.111],
  [12, 0.12],
  [13, 1.236],
];
it('removes just the eight snapshot shops and eleven old elevations between Flugzeug and Spar', async () => {
  const text = readFileSync(dir + 'windows.json', 'utf8');
  const raw = JSON.parse(text) as Shop[];
  expect(raw.filter(coffeeWindow)).toHaveLength(8);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(text));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.some(coffeeWindow)).toBe(false);
    expect(rows).toHaveLength(14);
    expect(rows[7].name).toBe('Wok n Maki');
    expect(rows[13].name).toBe('Che-Veux');
    expect(raw.filter(coffeeWindow).some(([name]) => name === 'Spar Express')).toBe(false);
    expect(
      raw
        .filter(coffeeWindow)
        .map(([name]) => name)
        .sort(),
    ).toEqual([
      'Anders Getint',
      'Doekjes & Broekjes',
      'Falafel TOP',
      'Habesha Cafe',
      'Mok',
      'On/Off',
      'The Bake Off',
      'Zeeman',
    ]);
    for (const shop of raw.filter(coffeeWindow)) expect(hasDisplay(shop[3], shop[4]), shop[0]).toBe(true);
    for (const [i, { width }] of rows.entries()) {
      for (let u = -width / 2; u <= width / 2; u += 0.22) {
        const { x, z } = point(i, u, 0.258);
        expect(hasDisplay(x, z), String(i)).toBe(true);
      }
    }
  } finally {
    vi.unstubAllGlobals();
  }
  const walls = Object.values(
    JSON.parse(readFileSync(dir + 'winkelstraten.json', 'utf8')) as Record<string, StreetWall[]>,
  )
    .flat()
    .filter(([x, z]) => coffeeUpper(x, z));
  expect(walls).toHaveLength(11);
  for (const wall of walls)
    elevation(wall, 26, () => {
      throw Error('Second wall at ' + wall[0]);
    });
});

it('joins both sides of the street, including the two doors in the last tile', () => {
  for (const block of [
    [0, 1, 2, 3, 4, 5, 6],
    [7, 8, 9, 10, 11, 12, 13],
  ]) {
    for (let i = 1; i < block.length; i++) {
      const left = block[i - 1],
        right = block[i];
      const a = point(left, rows[left].width / 2, 0),
        b = point(right, -rows[right].width / 2, 0);
      expect(Math.hypot(a.x - b.x, a.z - b.z), rows[right].name).toBeLessThan(0.001);
    }
  }
  expect(rows[0].width).toBeCloseTo(3.402, 2);
  expect(rows[4].width).toBeCloseTo(20.073, 2);
  expect(rows[5].width).toBeCloseTo(4.43, 2);
  expect(rows[12].width + rows[13].width).toBeCloseTo(18.35, 2);
});

it('protects the entrances and street furniture while keeping a route past the pavement sign', () => {
  const nav = playableGrid();
  for (const [i, { width }] of rows.entries()) {
    for (let u = -width / 2; u < width / 2; u += 0.128)
      expect(nav.positionOpen(point(i, u, 0.46)), String(i)).toBe(false);
  }
  for (const [i, u] of doors)
    for (const offset of [-0.12, 0, 0.12])
      expect(clearPath(nav, point(i, u + offset, 4.23), point(i, u + offset, 1.242)), [i, u, offset].join(' ')).toBe(
        true,
      );
  for (const [i, u, d] of plan.stands) {
    expect(nav.positionOpen(point(i, u, d))).toBe(false);
  }
  for (const d of [3.05, 3.21, 3.37]) expect(clearPath(nav, point(4, 3.114, d), point(6, 4.12, d))).toBe(true);
});

it('checks the four batches, recessed entrances, glazing and restored upper floors in the actual Blender export', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(dir + 'DiestCoffee.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [59.8965, 19.7765, 32.0622],
    tolerance: 0.012,
    parts: { DiestCoffee_Frame: 1, DiestCoffee_Counter: 1, DiestCoffee_Brick: 1, DiestCoffee_Glas: 1 },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  scene.position.set(coffeeCentre.x, plan.grade, coffeeCentre.z);
  scene.updateMatrixWorld(true);
  const ray = (i: number, u: number, h = 1.293) => {
    const { x, z } = point(i, u, 4),
      { yaw } = rows[i];
    const [hit] = new Raycaster(
      new Vector3(x, Number(plan.fronts[i][6]) + h, z),
      new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)),
      0,
      5,
    ).intersectObject(scene);
    if (!hit && i === 5) return { d: -Infinity, part: 'opening' };
    return { d: 4 - hit.distance, part: hit.object.name };
  };

  for (const [i, u] of doors) {
    const hit = ray(i, u + 0.171);
    if (i === 5) {
      expect(hit.part).toBe('opening');
      expect(ray(i, u, 2.67).part).toBe('DiestCoffee_Glas');
    } else if ([2, 3, 4].includes(i)) {
      expect(hit.part, rows[i].name).toBe('DiestCoffee_Frame');
      expect(hit.d).toBeGreaterThan(0.21);
    } else {
      expect(hit.part, rows[i].name).toBe('DiestCoffee_Glas');
      expect(hit.d, rows[i].name).toBeCloseTo(0.125, 3);
    }
  }
  for (const [i, u] of [
    [0, 0.327],
    [1, 0.23],
    [5, 0.49],
    [6, -2.62],
    [7, -1.695],
    [8, 0.647],
    [9, -0.08],
    [10, -0.724],
    [11, 1.387],
    [12, -2.841],
    [13, -1.439],
  ]) {
    const hit = ray(i, u, 1.392);
    expect(hit.part, rows[i].name).toBe('DiestCoffee_Glas');
    expect(hit.d).toBeCloseTo(0.502, 3);
  }
  // The chapel portal and its oculus, the MOK parasol and each solid restored storey.
  expect(ray(4, -7.881, 4.76).d).toBeGreaterThan(0.32);
  expect(ray(4, -7.881, 7.284).d).toBeGreaterThan(0.21);
  expect(ray(4, 6.14, 2.38).d).toBeGreaterThan(2.41);
  for (const [i, r] of rows.entries()) {
    expect(ray(i, 0.091, i === 1 ? 4.575 : 7.032).d, r.name).toBeGreaterThan(0.1);
  }
  for (const i of [5, 6, 10]) expect(ray(i, 0.126, 9.558).d, rows[i].name).toBeGreaterThan(0.1);
});
