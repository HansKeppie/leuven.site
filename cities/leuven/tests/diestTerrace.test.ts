import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { venues, doorstep, shopWorld, localPos, shopWalk } from '../../../web/src/game/venues.ts';
import { clearPath } from '../../../shared/game.ts';
import { terraceDisplays as rows, terraceCentre } from '../../../shared/diestWest.ts';
import plan from '../../../shared/diestTerrace.json';
import { terraceWindow, terraceUpper } from '../../../web/src/game/diestWest.ts';
import { shopSites, type Shop } from '../../../web/src/game/shopSites.ts';
import { elevation, type StreetWall } from '../../../web/src/game/winkelstraten.ts';
import { playableGrid } from './playableGrid.ts';
import { checkBlender } from './checkBlender.ts';

const dir = 'cities/leuven/static/game/';
function point(i: number, u: number, d: number) {
  const { x, z, yaw } = rows[i];
  return { x: x + Math.cos(yaw) * u + Math.sin(yaw) * d, z: z - u * Math.sin(yaw) + d * Math.cos(yaw) };
}

const bakery = venues.find((v) => v.name === 'Panos City')!;
const doors = [
  [0, -0.291],
  [2, 0],
  [3, 0.649],
  [6, 0],
  [7, 0.477],
  [7, -2.123],
  [8, -1.751],
  [9, 0],
];
it('retires seven survey windows and four generic uppers while keeping one playable bakery', async () => {
  const text = readFileSync(dir + 'windows.json', 'utf8');
  const raw = JSON.parse(text) as Shop[];
  expect(raw.filter(terraceWindow)).toHaveLength(7);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(text));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.some(terraceWindow)).toBe(false);
    expect(shops.filter(([name]) => name === 'Panos City')).toHaveLength(1);
    expect(hasDisplay(351.82, -58.9)).toBe(true);
    expect(rows).toHaveLength(10);
    for (const shop of raw.filter(terraceWindow)) expect(hasDisplay(shop[3], shop[4]), shop[0]).toBe(true);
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
    .filter(([x, z]) => terraceUpper(x, z));
  expect(walls).toHaveLength(4);
  for (const wall of walls)
    elevation(wall, 26, () => {
      throw Error('Second wall at ' + wall[0]);
    });
});

it('joins both turns, the three vacant units and the separate glass and stair bays at 93', () => {
  for (const [a, b] of [
    [0, 1],
    [3, 2],
    [4, 3],
    [6, 5],
    [7, 6],
    [8, 9],
  ]) {
    const p = point(a, rows[a].width / 2, 0),
      q = point(b, -rows[b].width / 2, 0);
    expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeLessThan(0.001);
  }
  for (const [i, sign] of [
    [0, 1],
    [2, -1],
  ]) {
    const p = point(i, (-sign * rows[i].width) / 2, 0),
      q = shopWorld(bakery, (sign * bakery.width) / 2, 0);
    expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeLessThan(0.11);
  }
});

it('keeps the Marengo aisle, passage and Panos threshold open between solid tables, chairs and flag bases', () => {
  const nav = playableGrid();
  for (const [i, { width }] of rows.entries()) {
    for (let u = -width / 2; u < width / 2; u += 0.128)
      expect(nav.positionOpen(point(i, u, 0.46)), String(i)).toBe(false);
  }
  for (const [i, u] of [...doors, [5, 5.549], [8, 2.406]]) {
    for (const du of [-0.12, 0, 0.12])
      expect(clearPath(nav, point(i, u + du, 4.23), point(i, u + du, 1.238)), [i, u, du].join(' ')).toBe(true);
  }
  for (const d of plan.aisles) for (const u of plan.tables) expect(nav.positionOpen(point(0, u, d))).toBe(false);
  for (const u of plan.side) for (const d of [1.291, 1.888]) expect(nav.positionOpen(point(1, u, d))).toBe(false);
  for (const [i, u, d] of plan.stands)
    expect(nav.positionOpen(i === rows.length ? shopWorld(bakery, u, d) : point(i, u, d))).toBe(false);
  for (const d of [1.42, 1.5, 1.58]) expect(clearPath(nav, point(4, -4.73, d), point(4, 4.73, d))).toBe(true);
  for (const u of [-0.21, 0, 0.21]) {
    const p = shopWorld(bakery, u, 4.82);
    shopWalk(nav, p, -bakery.s * 7.7, -bakery.c * 7.7);
    expect(localPos(bakery, p).d).toBeCloseTo(-2.88, 2);
    shopWalk(nav, p, bakery.s * 7.7, bakery.c * 7.7);
    expect(localPos(bakery, p).d).toBeCloseTo(4.82, 2);
  }
  expect(nav.positionOpen(doorstep(bakery, 2.52))).toBe(true);
});

it('separates recessed doors, glazing, upper walls and awning edges in the exported model', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(dir + 'DiestTerrace.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [53.747, 16.108, 34.978],
    tolerance: 0.012,
    parts: { DiestTerrace_Frame: 1, DiestTerrace_Counter: 1, DiestTerrace_Brick: 1, DiestTerrace_Glas: 1 },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  scene.position.set(terraceCentre.x, plan.grade, terraceCentre.z);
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

  for (const [i, u] of doors) {
    const hit = ray(i, u + 0.171);
    expect(hit.part, String(i)).toBe('DiestTerrace_Glas');
    expect(hit.d, String(i)).toBeCloseTo(0.125, 3);
  }
  for (const [i, u] of [
    [0, 1.77],
    [2, 1.55],
    [3, -0.612],
    [4, -0.04],
    [6, -1.9],
    [8, -3.45],
    [9, 1.35],
  ]) {
    expect(ray(i, u, 1.58).d, String(i)).toBeCloseTo(0.502, 3);
  }
  expect(ray(0, 0, 2.43).d).toBeCloseTo(3.129, 2);
  expect(ray(1, 1.82, 2.21).d).toBeCloseTo(2.372, 2);
  expect(ray(6, 0.335, 6.12).d).toBeCloseTo(0.502, 3);
  expect(ray(6, 0, 8.561).d).toBeGreaterThan(0.21);
  for (const [i, h] of [
    [5, 10.81],
    [7, 13.089],
    [8, 9.43],
    [9, 8.344],
  ])
    expect(ray(i, 0.93, h).d).toBeGreaterThan(0.11);
  material.dispose();
});
