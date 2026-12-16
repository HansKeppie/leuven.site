import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { clearPath } from '../../../shared/game.ts';
import { stationDisplays as rows, stationCentre } from '../../../shared/bondWest.ts';
import { stationCorridor, stationUpper, stationWindow } from '../../../web/src/game/bondWest.ts';
import plan from '../../../shared/bondStation.json';
import { shopSites, type Shop } from '../../../web/src/game/shopSites.ts';
import { elevation, type StreetWall } from '../../../web/src/game/winkelstraten.ts';
import { playableGrid } from './playableGrid.ts';
import { checkBlender } from './checkBlender.ts';

const dir = 'cities/leuven/static/game/';
function point(i: number, u: number, d: number) {
  const { x, z, yaw } = rows[i];
  return {
    x: x + Math.cos(yaw) * u + Math.sin(yaw) * d,
    z: z - u * Math.sin(yaw) + d * Math.cos(yaw),
  };
}

const doors = [
  [1, 1.22],
  [7, 1.19],
  [8, -1.08],
  [10, -3.29],
  [11, 0.87],
  [12, -1.43],
  [14, -1.25],
  [15, 2.14],
];
it('removes just the eight old windows and overlapping elevations from Zara through Belgafone and at Elly', async () => {
  const text = readFileSync(dir + 'windows.json', 'utf8');
  const raw = JSON.parse(text) as Shop[];
  expect(raw.filter(stationWindow)).toHaveLength(8);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(text));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.some(stationWindow)).toBe(false);
    expect(
      raw
        .filter(stationWindow)
        .map(([name]) => name)
        .sort(),
    ).toEqual([
      'Belgafone',
      'Beximp',
      'Kruidvat',
      'Les Petits Riens Spullenhulp',
      'Lingerie Elly',
      'Marie Méro Concept Store',
      'Piccolo',
      'Zara',
    ]);
    for (const name of ['Mi-Concept Telenet', 'I.Ma.Gi.N'])
      expect(shops.some(([n, s]) => n === name && s === 'Bondgenotenlaan')).toBe(true);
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
    .filter(([x, z]) => stationUpper(x, z));
  expect(walls).toHaveLength(15);
  expect(stationUpper(512.0625, -32.96875)).toBe(false); // H&M
  expect(stationUpper(624.625, -47.34375)).toBe(false); // I.Ma.Gi.N
  const corridors = JSON.parse(readFileSync(dir + 'corridor-frontage.json', 'utf8')) as Record<string, number[][]>;
  const covered = Object.entries(corridors).flatMap(([street, spans]) =>
    spans.filter(([x, z]) => stationCorridor(street, x, z)),
  );
  expect(covered.map(([x]) => x).sort((a, b) => a - b)).toEqual([
    520.57, 533.26, 542.83, 559.83, 570.33, 584.04, 592.38, 606.39, 614.03, 618.1,
  ]);
  for (const wall of walls)
    elevation(wall, 26, () => {
      throw Error('Second wall at ' + wall[0]);
    });
});

it('joins every successive bay on the north pavement and faces the Elly doors towards it', () => {
  expect(Math.cos(rows[15].yaw - rows[14].yaw)).toBeLessThan(-0.99);
  for (let left = 0; left < 14; left++) {
    const right = left + 1;
    const a = point(left, rows[left].width / 2, 0),
      b = point(right, -rows[right].width / 2, 0);
    expect(Math.hypot(a.x - b.x, a.z - b.z), rows[right].name).toBeLessThan(0.001);
  }
});

it('keeps the doors approachable without opening a path through their glass', () => {
  const nav = playableGrid();
  for (const [i, { width }] of rows.entries()) {
    for (let u = -width / 2; u < width / 2; u += 0.128)
      expect(nav.positionOpen(point(i, u, 0.46)), String(i)).toBe(false);
  }
  for (const [i, u] of doors)
    for (const offset of [-0.12, 0, 0.12])
      expect(clearPath(nav, point(i, u + offset, 2.0), point(i, u + offset, 1.44)), [i, u, offset].join(' ')).toBe(
        true,
      );
  for (const [i, u, d] of plan.stands) expect(nav.positionOpen(point(i, u, d)), rows[i].name).toBe(false);
  for (const [i, site] of rows.entries()) {
    // Pass outside the existing street furniture at Belgica, the board
    // at Piccolo and the flags at Kruidvat, inside the row of tree pits.
    const d = i === 6 ? 2.27 : i === 8 || i === 11 ? 1.975 : 1.57;
    expect(clearPath(nav, point(i, -site.width / 2 + 0.24, d), point(i, site.width / 2 - 0.24, d)), site.name).toBe(
      true,
    );
  }
});

it('checks the four batches, recessed entrances, glazing and upper floors in the actual Blender export', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(dir + 'BondStation.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [106.424, 19.088, 26.94],
    tolerance: 0.012,
    parts: {
      BondStation_Frame: 1,
      BondStation_Counter: 1,
      BondStation_Brick: 1,
      BondStation_Glas: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  scene.position.set(stationCentre.x, plan.grade, stationCentre.z);
  scene.updateMatrixWorld(true);
  const ray = (i: number, u: number, h = 1.293) => {
    const { x, z } = point(i, u, 3),
      { yaw } = rows[i];
    const [hit] = new Raycaster(
      new Vector3(x, Number(plan.fronts[i][6]) + h, z),
      new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)),
      0,
      15,
    ).intersectObject(scene);
    return { d: 3 - hit.distance, part: hit.object.name };
  };

  for (const [i, u] of doors) {
    const hit = ray(i, u + 0.171);

    expect(hit.part, rows[i].name).toBe('BondStation_Glas');
    expect(hit.d, rows[i].name).toBeCloseTo(0.125, 3);
  }

  for (const [i, u] of [
    [0, 0],
    [1, -1.312],
    [2, 0.021],
    [3, 0.631],
    [4, 2.563],
    [5, 2.12],
    [6, -1.719],
    [7, -0.852],
    [8, 0.692],
    [9, -0.284],
    [10, 0.631],
    [11, -2.236],
    [12, 0.681],
    [14, 1.685],
    [15, -2.092],
  ]) {
    const hit = ray(i, u, 1.293);
    expect(hit.part, rows[i].name).toBe('BondStation_Glas');
    expect(hit.d, rows[i].name).toBeCloseTo(0.502, 3);
  }
  // Cajephi still uses its own detailed shop model in the first arch.
  for (const u of [-4.18, -3.12, -1.94]) {
    const p = point(5, u, 1.284);
    const yaw = rows[5].yaw;
    const hits = new Raycaster(
      new Vector3(p.x, 31.42, p.z),
      new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)),
      0,
      1.37,
    ).intersectObject(scene);
    expect(hits).toHaveLength(0);
  }
  for (const [i, y] of [
    [6, 9.34],
    [7, 8.85],
    [10, 14.55],
    [15, 11.38],
  ])
    expect(ray(i, 0, y).d, rows[i].name).toBeGreaterThan(0.05);
});
