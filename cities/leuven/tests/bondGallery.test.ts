import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { clearPath } from '../../../shared/game.ts';
import { galleryDisplays as rows, galleryCentre } from '../../../shared/bondWest.ts';
import { galleryCorridor, galleryUpper, galleryWindow } from '../../../web/src/game/bondWest.ts';
import plan from '../../../shared/bondGallery.json';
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
  [3, 7.062],
  [4, 0],
  [5, 0],
  [6, -0.887],
  [7, 0.533],
  [8, -0.224],
  [9, 0.012],
  [10, 5.825],
  [10, -9.707],
];
it('removes just the eight old windows and the fitted walls from Bellerose through C&A', async () => {
  const text = readFileSync(dir + 'windows.json', 'utf8');
  const raw = JSON.parse(text) as Shop[];
  expect(raw.filter(galleryWindow)).toHaveLength(8);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(text));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.some(galleryWindow)).toBe(false);
    expect(
      raw
        .filter(galleryWindow)
        .map(([name]) => name)
        .sort(),
    ).toEqual(['Albert Heijn', 'Bellerose', 'C&A', 'Caroll', 'Chez Lione', 'De Leivese Ton', 'H&M', 'Nike']);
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
    .filter(([x, z]) => galleryUpper(x, z));
  expect(walls).toHaveLength(10);
  expect(galleryUpper(520.5625, -35.1875)).toBe(false); // The next brick unit on the Zara side.
  expect(galleryUpper(452.0625, -0.96875)).toBe(false); // Caroline Biss, already fitted in W020.
  const corridors = JSON.parse(readFileSync(dir + 'corridor-frontage.json', 'utf8')) as Record<string, number[][]>;
  const covered = Object.entries(corridors).flatMap(([street, spans]) =>
    spans.filter(([x, z]) => galleryCorridor(street, x, z)),
  );
  expect(covered.map(([x]) => x).sort((a, b) => a - b)).toEqual([
    476.97, 485.73, 499.12, 502.23, 512.06, 521.24, 534.6, 547.62, 555.06, 569.35,
  ]);
  for (const wall of walls)
    elevation(wall, 26, () => {
      throw Error('Second wall at ' + wall[0]);
    });
});

it('matches the wall ends across the two blocks including both corner returns', () => {
  for (const left of [0, 1, 2, 3, 5, 6, 7, 8, 9, 10]) {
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
    const d = i === 9 ? 2.987 : i === 6 ? 1.984 : 1.57;
    expect(clearPath(nav, point(i, -site.width / 2 + 0.24, d), point(i, site.width / 2 - 0.24, d)), site.name).toBe(
      true,
    );
  }
});

it('walks under the Bellerose arch, keeps the glass solid and clears the pub terrace aisle', () => {
  const nav = playableGrid();
  const shop = venues.find((v) => v.name === 'Bellerose')!;
  const p = point(2, -0.802, 2.4);
  const q = point(2, -0.802, -2.047);
  shopWalk(nav, p, q.x - p.x, q.z - p.z);
  expect(nearVenue(p)?.v).toBe(shop);
  expect(localPos(shop, p).d).toBeLessThan(-2);
  const outer = point(2, -0.802, 2.4);
  shopWalk(nav, p, outer.x - p.x, outer.z - p.z);
  expect(nearVenue(p)?.inside).toBe(false);
  const blocked = point(2, -2.755, 1.8);
  const target = point(2, -2.755, -1.7);
  shopWalk(nav, blocked, target.x - blocked.x, target.z - blocked.z);
  expect(localPos(shop, blocked).d).toBeGreaterThan(0.61);
  for (const u of plan.tables) expect(nav.positionOpen(point(9, u, 1.56))).toBe(false);
  for (const u of [-0.12, 0, 0.12]) expect(clearPath(nav, point(9, u, 3.54), point(9, u, 1.43))).toBe(true);
});

it('checks the four batches, recessed entrances, glazing and upper floors in the actual Blender export', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(dir + 'BondGallery.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [118.083, 19.647, 37.487],
    tolerance: 0.012,
    parts: {
      BondGallery_Frame: 1,
      BondGallery_Counter: 1,
      BondGallery_Brick: 1,
      BondGallery_Glas: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  scene.position.set(galleryCentre.x, plan.grade, galleryCentre.z);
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

    expect(hit.part, rows[i].name).toBe('BondGallery_Glas');
    expect(hit.d, rows[i].name).toBeCloseTo(0.125, 3);
  }

  for (const [i, u] of [
    [0, 0],
    [1, 2.493],
    [2, 4.382],
    [3, -4.208],
    [4, 3.255],
    [5, -5.443],
    [6, 0.939],
    [7, 2.613],
    [8, -4.416],
    [9, 2.222],
    [10, 9.592],
    [11, 1.794],
  ]) {
    const hit = ray(i, u, 1.293);
    expect(hit.part, rows[i].name).toBe('BondGallery_Glas');
    expect(hit.d, rows[i].name).toBeCloseTo(0.502, 3);
  }
  // The door has a live shop behind it. The Blender model must leave it clear.
  for (const u of [-1.257, -0.802, -0.331]) {
    const p = point(2, u, 1.25);
    const yaw = rows[2].yaw;
    const hits = new Raycaster(
      new Vector3(p.x, 30.75, p.z),
      new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)),
      0,
      3,
    ).intersectObject(scene);
    expect(hits).toHaveLength(0);
  }
  for (const [i, y] of [
    [5, 12.554],
    [8, 10.38],
    [10, 14.61],
    [11, 14.61],
  ])
    expect(ray(i, 0, y).d, rows[i].name).toBeGreaterThan(0.05);
});
