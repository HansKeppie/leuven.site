import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { clearPath } from '../../../shared/game.ts';
import { salonDisplays as rows, salonCentre, salonCorners } from '../../../shared/diestWest.ts';
import plan from '../../../shared/diestSalon.json';
import { salonWindow, salonUpper } from '../../../web/src/game/diestWest.ts';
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
  [0, 1.276],
  [1, -1.87],
  [2, -1.115],
  [3, -0.667],
  [3, 1.252],
  [4, 0],
  [5, -1.636],
  [7, 0],
  [18, 0],
  [10, -0.72],
  [11, 1.762],
  [12, 1.817],
  [13, 0],
  [14, 0],
  [15, -1.595],
  [16, -1.126],
  [17, 1.843],
];
it('removes all eight old labels and the sixteen duplicate upper walls on both sides of the crossing', async () => {
  const text = readFileSync(dir + 'windows.json', 'utf8');
  const raw = JSON.parse(text) as Shop[];
  expect(raw.filter(salonWindow)).toHaveLength(8);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(text));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.some(salonWindow)).toBe(false);
    expect(rows).toHaveLength(22);
    expect(rows[11].name).toBe('Planet Store');
    expect(rows[12].name).toBe('Kapsalon N.B.A.');
    expect(shops.some(([name, street]) => street === 'Diestsestraat' && name === 'Falafel TOP')).toBe(true);
    for (const shop of raw.filter(salonWindow)) expect(hasDisplay(shop[3], shop[4]), shop[0]).toBe(true);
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
    .filter(([x, z]) => salonUpper(x, z));
  expect(walls).toHaveLength(16);
  for (const wall of walls)
    elevation(wall, 26, () => {
      throw Error('Second wall at ' + wall[0]);
    });
});

it('joins both even-numbered blocks and the odd row without bridging the crossing', () => {
  for (const block of [
    [8, 7, 6, 5, 4, 3, 2, 1, 0],
    [13, 12, 11, 10, 9, 18, 19],
    [20, 14, 21, 15, 16, 17],
  ]) {
    for (let i = 1; i < block.length; i++) {
      const left = block[i - 1],
        right = block[i];
      const a = point(left, rows[left].width / 2, 0),
        b = point(right, -rows[right].width / 2, 0);
      expect(Math.hypot(a.x - b.x, a.z - b.z), rows[right].name).toBeLessThan(0.001);
    }
  }
  expect(rows[5].width).toBeCloseTo(4.846, 2);
  expect(rows[7].width).toBeCloseTo(3.214, 2);
  expect(rows[16].width).toBeCloseTo(4.272, 2);
});

it('clears the projecting tips at all three corner entrances', () => {
  const nav = playableGrid();
  for (const { door, local } of salonCorners) {
    const i = rows.indexOf(door);
    for (const u of [-0.35, 0, 0.35]) {
      const p = point(i, u, 1.33);
      expect(local(p.x, p.z).v).toBeCloseTo(1.33);
      expect(nav.positionOpen(p), door.name).toBe(true);
    }
  }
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
  for (const d of [3.05, 3.21, 3.37]) expect(clearPath(nav, point(11, 1.94, d), point(13, -1.96, d))).toBe(true);
});

it('checks the four batches, recessed entrances, glazing and restored upper floors in the actual Blender export', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(dir + 'DiestSalon.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [71.181, 14.782, 40.76],
    tolerance: 0.012,
    parts: { DiestSalon_Frame: 1, DiestSalon_Counter: 1, DiestSalon_Brick: 1, DiestSalon_Glas: 1 },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  scene.position.set(salonCentre.x, plan.grade, salonCentre.z);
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
    return { d: 4 - hit.distance, part: hit.object.name };
  };

  // The treads must stay behind the right pane, never across the left door.
  for (const u of [-1.4, -1.11, -0.864, -0.59]) {
    for (const h of [2.07, 2.129, 2.31, 2.514, 2.714]) {
      expect(ray(16, u, h).part).toBe('DiestSalon_Glas');
    }
  }
  expect(ray(16, -1.966, 1.469).d).toBeGreaterThan(0.58);
  expect(ray(7, 0.12, 1.357).d).toBeGreaterThan(0.25);
  // The projecting green cross and two awnings clear their glazing.
  expect(ray(0, -2.037, 4.59).d).toBeGreaterThan(1.56);
  expect(ray(13, 0.13, 2.528).d).toBeGreaterThan(2);
  expect(ray(15, 0.111, 2.57).d).toBeGreaterThan(1.82);
  for (const [i, u] of doors) {
    const hit = ray(i, u + 0.171);
    expect(hit.part, String(i)).toBe('DiestSalon_Glas');
    expect(hit.d, String(i)).toBeCloseTo(0.125, 3);
  }
  for (const [i, u] of [
    [0, -0.833],
    [5, 1.052],
    [6, 0.73],
    [8, 0.43],
    [11, -1.207],
    [12, -0.79],
    [15, 1.098],
    [16, 1.109],
    [17, -0.633],
  ]) {
    const hit = ray(i, u, i === 12 ? 1.57 : 1.293);
    expect(hit.part, rows[i].name).toBe('DiestSalon_Glas');
    expect(hit.d, rows[i].name).toBeCloseTo(0.502, 3);
  }
  for (const [i, r] of rows.entries()) {
    expect(ray(i, 0.09, 7.06).d, r.name).toBeGreaterThan(0.1);
  }
  expect(ray(16, 0.73, 5.576).part).toBe('DiestSalon_Glas');
  expect(ray(11, 0.59, 10.368).d).toBeGreaterThan(0.1);
  expect(ray(13, 0.59, 9.189).d).toBeGreaterThan(0.1);
});
