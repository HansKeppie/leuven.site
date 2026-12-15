import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { arcadeDisplays as rows, arcadeCentre, kamina, kaminaLocal } from '../../../shared/diestWest.ts';
import plan from '../../../shared/diestArcade.json';
import { arcadeWindow, arcadeUpper } from '../../../web/src/game/diestWest.ts';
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
  [0, -1.047],
  [1, 1.59],
  [4, 0],
  [6, 1.63],
  [7, -2.812],
  [8, 0],
  [9, -0.943],
];

it('preserves INNO and replaces seven windows and eight upper sections, including the Vital return', async () => {
  const text = readFileSync(dir + 'windows.json', 'utf8');
  const raw = JSON.parse(text) as Shop[];
  expect(raw.filter(arcadeWindow)).toHaveLength(7);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(text));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.some(arcadeWindow)).toBe(false);
    expect(shops.filter(([name]) => name === 'Galeria Inno')).toHaveLength(1);
    expect(shops.some(([name]) => name === 'Marengo')).toBe(true);
    expect(rows.filter(({ name }) => name.startsWith('Veritas'))).toHaveLength(2);
    for (const shop of raw.filter(arcadeWindow)) expect(hasDisplay(shop[3], shop[4]), shop[0]).toBe(true);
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
    .filter(([x, z]) => arcadeUpper(x, z));
  expect(walls).toHaveLength(8);
  for (const wall of walls)
    elevation(wall, 26, () => {
      throw Error('Second wall at ' + wall[0]);
    });
});

it('joins the five houses and turns the corner at the diagonal shop door', () => {
  for (let i = 2; i < rows.length - 1; i++) {
    const p = point(i, rows[i].width / 2, 0),
      q = point(i + 1, -rows[i + 1].width / 2, 0);
    expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeLessThan(0.001);
  }
  const sharp = kaminaLocal(340.125, -67.4375);
  expect(Math.abs(sharp.u)).toBeLessThan(kamina.width / 2);
  expect(sharp.v).toBeGreaterThan(0.95);
  expect(sharp.v).toBeLessThan(1.39);
});

it('keeps the terrace aisle, private door and shop approaches open with solid display panes', () => {
  const nav = playableGrid();
  for (const [i, { width }] of rows.entries()) {
    for (let u = -width / 2; u < width / 2; u += 0.114) expect(nav.positionOpen(point(i, u, 0.494))).toBe(false);
  }
  for (const [i, u] of [...doors, [0, 4.057]])
    expect(clearPath(nav, point(i, u, 4.61), point(i, u, 1.16)), String(i)).toBe(true);
  for (const d of plan.aisles) for (const u of plan.tables) expect(nav.positionOpen(point(0, u, d))).toBe(false);
  for (const [i, u, d] of plan.stands) expect(nav.positionOpen(point(i, u, d))).toBe(false);
  const path = [
    [263, -55.76],
    [270.55, -56.91],
    [282.46, -58.56],
    [289.111, -57.784],
    [298, -60.5],
    [308.2, -61.03],
    [318.54, -62.12],
    [334, -61.25],
    [344.6, -62.131],
    [350.8, -63.541],
    [357.39, -64.44],
    [364.16, -66.157],
    [369.29, -67.43],
    [375.18, -68.28],
  ];
  for (let offset = -0.72; offset <= 0.73; offset += 0.12) {
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        [u, d] = path[i];
      expect(clearPath(nav, { x, z: z + offset }, { x: u, z: d + offset }), [x, u, offset].join(' ')).toBe(true);
    }
  }
});

it('sets glass doors behind the display line, and fits the five Kamina awnings around the bevel', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(dir + 'DiestArcade.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [103.152, 18.22, 39.755],
    tolerance: 0.012,
    parts: { DiestArcade_Frame: 1, DiestArcade_Counter: 1, DiestArcade_Brick: 1, DiestArcade_Glas: 1 },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  scene.position.set(arcadeCentre.x, plan.grade, arcadeCentre.z);
  scene.updateMatrixWorld(true);
  const ray = (i: number, u: number, h = 1.293) => {
    const { x, z } = point(i, u, 1.95),
      { yaw } = rows[i];
    const [hit] = new Raycaster(
      new Vector3(x, Number(plan.fronts[i][6]) + h, z),
      new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)),
      0,
      3,
    ).intersectObject(scene);
    return { d: 1.95 - hit.distance, part: hit.object.name };
  };

  for (const [i, u] of doors) {
    const door = ray(i, u + 0.18);
    expect(door.part, String(i)).toBe('DiestArcade_Glas');
    expect(door.d).toBeCloseTo(0.125, 3);
  }
  for (const [i, u] of [
    [0, 1.296],
    [1, -3],
    [2, 1.83],
    [3, -1.81],
    [5, 0.602],
    [6, -1.121],
    [7, 0.114],
    [8, -2.21],
    [9, 0.993],
  ]) {
    expect(ray(i, u).d, String(i)).toBeCloseTo(0.502, 3);
  }
  for (const [i, u] of [
    [2, -2.14],
    [2, 2.14],
    [3, -1.93],
    [3, 1.93],
    [5, 0.55],
  ]) {
    expect(ray(i, u, 29.194 - Number(plan.fronts[i][6])).d).toBeCloseTo(1.754, 2);
  }
  expect(ray(0, -1.047, 10.719).d).toBeGreaterThan(0.17);
  expect(ray(4, 0, 31.48 - Number(plan.fronts[4][6])).d).toBeGreaterThan(1);
  expect(ray(7, 0, 5.374).d).toBeGreaterThan(0.91);
  material.dispose();
});

it('separates the INNO displays, glazed entrance and service gate along the three original walls', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(dir + 'Winkelstraten.glb')).buffer,
    '',
  );
  function pane(name: string, x: number) {
    const hits = new Raycaster(new Vector3(x, 1.874, 2), new Vector3(0, 0, -1), 0, 3).intersectObjects([
      scene.getObjectByName(name)!,
      scene.getObjectByName(name + 'Glas')!,
    ]);
    return [hits[0].object.name, hits[0].point.z];
  }
  for (const x of [-1.905, 1.905]) expect(pane('InnoWest', x)).toEqual(['InnoWestGlas', expect.closeTo(0.668, 4)]);
  expect(pane('InnoWest', 0)[0]).toBe('InnoWest');
  for (const x of [-3.964, -2.628, 3.354]) expect(pane('InnoEntrance', x)).toEqual(['InnoEntranceGlas', expect.closeTo(0.668, 4)]);
  expect(pane('InnoEast', -2.83)).toEqual(['InnoEastGlas', expect.closeTo(0.668, 4)]);
  expect(pane('InnoEast', 2.83)).toEqual(['InnoEast', expect.closeTo(0.2985, 4)]);
});
