import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { clearPath } from '../../../shared/game.ts';
import { terminusDisplays as rows, terminusCentre } from '../../../shared/bondWest.ts';
import {
  bondWindow,
  theatreWindow,
  crossingWindow,
  arcadesWindow,
  galleryWindow,
  stationWindow,
  squareWindow,
  boutiqueWindow,
  terminusCorridor,
  terminusUpper,
  terminusWindow,
} from '../../../web/src/game/bondWest.ts';
import plan from '../../../shared/bondEnd.json';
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
  [0, -1.355],
  [3, 2.067],
  [5, 0.115],
  [7, 0.582],
  [8, 2.615],
  [11, 1.291],
  [12, 0],
  [13, 4.162],
];
it('removes just the eight old windows and overlapping elevations at the station end', async () => {
  const text = readFileSync(dir + 'windows.json', 'utf8');
  const raw = JSON.parse(text) as Shop[];
  expect(raw.filter(terminusWindow)).toHaveLength(8);
  // The ninth block completes the avenue. Each old pin is replaced once, even
  // where the BOND labels were nearly identical and the fronts shared an edge.
  const filters = [
    bondWindow,
    theatreWindow,
    crossingWindow,
    arcadesWindow,
    galleryWindow,
    stationWindow,
    squareWindow,
    boutiqueWindow,
    terminusWindow,
  ];
  const pins = raw.filter(([, street]) => street === 'Bondgenotenlaan');
  expect(pins).toHaveLength(72);
  for (const pin of pins)
    expect(
      filters.filter((test) => test(pin)),
      pin[0],
    ).toHaveLength(1);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(text));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.some(terminusWindow)).toBe(false);
    expect(
      raw
        .filter(terminusWindow)
        .map(([name]) => name)
        .sort(),
    ).toEqual([
      'Apotheek Farma De Bond',
      'BOND',
      'Bond',
      'Delen Private Bank',
      "Haiti's Hairgarden",
      'Merit Capital',
      'Peeters',
      'iFixers',
    ]);
    expect(shops.some(([, street]) => street === 'Bondgenotenlaan')).toBe(false);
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
    .filter(([x, z]) => terminusUpper(x, z));
  expect(walls).toHaveLength(2);
  expect(terminusUpper(908.1875, -136.75)).toBe(true);
  expect(terminusUpper(941.15625, -145.4375)).toBe(false);
  const corridors = JSON.parse(readFileSync(dir + 'corridor-frontage.json', 'utf8')) as Record<string, number[][]>;
  const covered = Object.entries(corridors).flatMap(([street, spans]) =>
    spans.filter(([x, z]) => terminusCorridor(street, x, z)),
  );
  expect(covered.map(([x]) => x).sort((a, b) => a - b)).toEqual([
    846.44, 853.66, 858.39, 868.22, 874.97, 887.4, 893.09, 898.6, 909.73,
  ]);
  for (const wall of walls)
    elevation(wall, 26, () => {
      throw Error('Second wall at ' + wall[0]);
    });
});

it('joins the consecutive houses along the north pavement', () => {
  for (let left = 0; left < 11; left++) {
    const right = left + 1;
    const a = point(left, rows[left].width / 2, 0),
      b = point(right, -rows[right].width / 2, 0);
    expect(Math.hypot(a.x - b.x, a.z - b.z), rows[right].name).toBeLessThan(0.48);
  }
});

it('keeps the doors approachable without opening a path through their glass', () => {
  const nav = playableGrid();
  for (const [i, { width }] of rows.entries()) {
    for (let u = -width / 2; u < width / 2; u += 0.128) {
      if (plan.passages.some(([index, left, right]) => index === i && u > left && u < right)) continue;
      expect(nav.positionOpen(point(i, u, 0.46)), String(i)).toBe(false);
    }
  }
  for (const [i, u] of doors)
    for (const offset of [-0.12, 0, 0.12])
      expect(clearPath(nav, point(i, u + offset, 2.0), point(i, u + offset, 1.44)), [i, u, offset].join(' ')).toBe(
        true,
      );
  for (const [i, u, d] of plan.stands) expect(nav.positionOpen(point(i, u, d)), rows[i].name).toBe(false);
  for (const [i, site] of rows.entries()) {
    const d = 1.61;
    expect(clearPath(nav, point(i, -site.width / 2 + 0.24, d), point(i, site.width / 2 - 0.24, d)), site.name).toBe(
      true,
    );
  }
});

it('walks under both lintels, turns back and respects the private ends and side walls', () => {
  const nav = playableGrid();
  for (const [i, left, right, depth] of plan.passages) {
    const centre = (left + right) / 2;
    for (const u of [centre - 0.37, centre, centre + 0.37]) {
      const to = point(i, u, -depth + 0.944),
        from = point(i, u, 2.46);
      expect(clearPath(nav, from, to), rows[i].name).toBe(true);
      expect(clearPath(nav, to, from), rows[i].name).toBe(true);
      expect(clearPath(nav, to, point(i, u, -depth - 0.54))).toBe(false);
    }
    for (let d = -0.21; d > -depth; d -= 0.23)
      for (const u of [left, right]) expect(nav.positionOpen(point(i, u, d)), rows[i].name).toBe(false);
  }
});
it('checks the four batches, recessed entrances, glazing and upper floors in the actual Blender export', async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'BondEnd.glb')).buffer, '');
  checkBlender(scene, {
    metres: [90.882, 19.406, 50.41],
    tolerance: 0.012,
    parts: {
      BondEnd_Frame: 1,
      BondEnd_Counter: 1,
      BondEnd_Brick: 1,
      BondEnd_Glas: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  scene.position.set(terminusCentre.x, plan.grade, terminusCentre.z);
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
    if (i === 7 || i === 12 || i === 13) continue;
    const hit = ray(i, u + 0.171);

    expect(hit.part, rows[i].name).toBe('BondEnd_Glas');
    expect(hit.d, rows[i].name).toBeCloseTo(0.125, 3);
  }

  for (const [i, u] of [
    [0, -4.132],
    [0, 1.278],
    [0, 4.051],
    [3, -0.853],
    [4, 0.244],
    [5, 1.954],
    [5, -2.163],
    [6, 0.368],
    [8, -0.138],
    [8, 4.322],
    [11, -0.282],
  ]) {
    const hit = ray(i, u, i === 6 ? 2.656 : 1.961);
    expect(hit.part, rows[i].name).toBe('BondEnd_Glas');
    expect(hit.d, rows[i].name).toBeCloseTo(0.502, 3);
  }
  // The existing Corfou model owns the restaurant and canopy below the new upper windows.
  for (const u of [-2.04, 0, 1.76]) {
    const p = point(10, u, 1.7);
    const { yaw } = rows[10];
    for (const h of [1.745, 2.936]) {
      const hits = new Raycaster(
        new Vector3(p.x, Number(plan.fronts[10][6]) + h, p.z),
        new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)),
        0,
        1.86,
      ).intersectObject(scene);
      expect(hits, 'Duplicate pane at Corfou').toHaveLength(0);
    }
  }
  // Rays must travel past the actual passage, then hit its back wall.
  for (const [i, left, right, depth, height] of plan.passages) {
    for (const u of [left + 0.45, (left + right) / 2, right - 0.45]) {
      for (const y of [1.01, 2.32]) {
        const end = ray(i, u, y).d;
        expect(end, rows[i].name).toBeLessThan(-depth + 0.69);
        expect(end, rows[i].name).toBeGreaterThan(-depth - 0.12);
      }
      expect(ray(i, u, height + 0.39).d).toBeGreaterThan(0);
    }
  }
  expect(ray(7, 0.582).d).toBeGreaterThan(0.45);
  expect(ray(12, 0.339).part).toBe('BondEnd_Frame');
  for (const [i] of rows.entries()) expect(ray(i, 0.037, 10.22).d, rows[i].name).toBeGreaterThan(0.05);
});
