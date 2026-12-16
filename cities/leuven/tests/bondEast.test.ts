import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { clearPath } from '../../../shared/game.ts';
import { boutiqueDisplays as rows, boutiqueCentre } from '../../../shared/bondWest.ts';
import { boutiqueCorridor, boutiqueUpper, boutiqueWindow } from '../../../web/src/game/bondWest.ts';
import plan from '../../../shared/bondEast.json';
import { shopSites, type Shop } from '../../../web/src/game/shopSites.ts';
import { elevation, type StreetWall } from '../../../web/src/game/winkelstraten.ts';
import { localPos, nearVenue, shopWalk, venues } from '../../../web/src/game/venues.ts';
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
  [0, -1.838],
  [1, -1.825],
  [2, -2.023],
  [4, 2.248],
  [6, -2.32],
  [11, -2.291],
  [12, -3.631],
];
it('removes just the eight old windows and overlapping elevations on both sides of Bittersweet', async () => {
  const text = readFileSync(dir + 'windows.json', 'utf8');
  const raw = JSON.parse(text) as Shop[];
  expect(raw.filter(boutiqueWindow)).toHaveLength(8);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(text));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.some(boutiqueWindow)).toBe(false);
    expect(
      raw
        .filter(boutiqueWindow)
        .map(([name]) => name)
        .sort(),
    ).toEqual(['Bittersweet', 'EssenCiel', 'Haarfinesse', 'Kokoro', 'LiRIS', 'Patio', 'Rue Blanche', 'Super TCG']);
    for (const name of ['Peeters', 'Merit Capital'])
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
    .filter(([x, z]) => boutiqueUpper(x, z));
  expect(walls).toHaveLength(10);
  expect(boutiqueUpper(754.4375, -81.1875)).toBe(true);
  expect(boutiqueUpper(748.875, -79.75)).toBe(false);
  const corridors = JSON.parse(readFileSync(dir + 'corridor-frontage.json', 'utf8')) as Record<string, number[][]>;
  const covered = Object.entries(corridors).flatMap(([street, spans]) =>
    spans.filter(([x, z]) => boutiqueCorridor(street, x, z)),
  );
  expect(covered.map(([x]) => x).sort((a, b) => a - b)).toEqual([
    760.81, 767.59, 770.72, 774.24, 781.97, 783.64, 809.92, 818.5, 824.86,
  ]);
  for (const wall of walls)
    elevation(wall, 26, () => {
      throw Error('Second wall at ' + wall[0]);
    });
});

it('joins each run at the measured party walls', () => {
  for (const [first, last] of [
    [0, 1],
    [2, 4],
    [5, 9],
    [10, 12],
  ])
    for (let left = first; left < last; left++) {
      const right = left + 1;
      const a = point(left, rows[left].width / 2, 0),
        b = point(right, -rows[right].width / 2, 0);
      expect(Math.hypot(a.x - b.x, a.z - b.z), rows[right].name).toBeLessThan(0.001);
    }
});

it('keeps the doors approachable without opening a path through their glass', () => {
  const nav = playableGrid();
  for (const [i, { width }] of rows.entries()) {
    if (i === 9) continue;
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
    const d = 1.83;
    expect(clearPath(nav, point(i, -site.width / 2 + 0.24, d), point(i, site.width / 2 - 0.24, d)), site.name).toBe(
      true,
    );
  }
});

it('enters Bittersweet on the right, returns to the street and stops at both left windows', () => {
  const nav = playableGrid();
  const shop = venues.find((v) => v.name === 'Bittersweet')!;
  const p = point(9, 1.53, 2.4);
  const q = point(9, 1.53, -2.1);
  shopWalk(nav, p, q.x - p.x, q.z - p.z);
  expect(nearVenue(p)?.v).toBe(shop);
  expect(localPos(shop, p).d).toBeLessThan(-2);
  const outer = point(9, 1.53, 2.4);
  shopWalk(nav, p, outer.x - p.x, outer.z - p.z);
  expect(nearVenue(p)?.inside).toBe(false);
  for (const u of [-1.813, -0.238]) {
    const blocked = point(9, u, 1.8);
    const target = point(9, u, -1.7);
    shopWalk(nav, blocked, target.x - blocked.x, target.z - blocked.z);
    expect(localPos(shop, blocked).d).toBeGreaterThan(0.61);
  }
});

it('checks the four batches, recessed entrances, glazing and upper floors in the actual Blender export', async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'BondEast.glb')).buffer, '');
  checkBlender(scene, {
    metres: [106.224, 18.429, 36.683],
    tolerance: 0.012,
    parts: {
      BondEast_Frame: 1,
      BondEast_Counter: 1,
      BondEast_Brick: 1,
      BondEast_Glas: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  scene.position.set(boutiqueCentre.x, plan.grade, boutiqueCentre.z);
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

    expect(hit.part, rows[i].name).toBe('BondEast_Glas');
    expect(hit.d, rows[i].name).toBeCloseTo(0.125, 3);
  }

  for (const [i, u] of [
    [0, 0.694],
    [1, -0.251],
    [2, 0.621],
    [3, -0.634],
    [4, -0.342],
    [6, 1.653],
    [7, 0.215],
    [8, 2.119],
    [10, 0.141],
    [11, 0.245],
    [12, 1.187],
  ]) {
    const hit = ray(i, u, 2.213);
    expect(hit.part, rows[i].name).toBe('BondEast_Glas');
    expect(hit.d, rows[i].name).toBeCloseTo(0.502, 3);
  }
  // Bittersweet owns the entire ground floor including the display beside the door.
  for (const u of [-2.24, -0.83, 0.19, 1.55, 2.52]) {
    const p = point(9, u, 1.382);
    const yaw = rows[9].yaw;
    for (const y of [1.046, 2.634, 3.212]) {
      const hits = new Raycaster(
        new Vector3(p.x, Number(plan.fronts[9][6]) + y, p.z),
        new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)),
        0,
        1.55,
      ).intersectObject(scene);
      expect(hits, 'Duplicate display at Bittersweet').toHaveLength(0);
    }
  }
  for (const [i, y] of [
    [0, 6.26],
    [4, 11.86],
    [5, 10.26],
    [7, 10.52],
    [8, 13.43],
    [9, 3.8],
    [10, 10.41],
    [11, 10.817],
    [12, 11.58],
  ])
    expect(ray(i, 0, y).d, rows[i].name).toBeGreaterThan(0.05);
});
