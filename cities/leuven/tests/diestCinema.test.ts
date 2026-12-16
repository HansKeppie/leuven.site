import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { clearPath } from '../../../shared/game.ts';
import { cinemaDisplays as rows, cinemaCentre } from '../../../shared/diestWest.ts';
import plan from '../../../shared/diestCinema.json';
import { cinemaWindow, cinemaUpper } from '../../../web/src/game/diestWest.ts';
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
  [0, -1.62],
  [1, 0.565],
  [2, -0.522],
  [3, -0.575],
  [4, -1.529],
  [5, 0.727],
  [6, 1.596],
  [7, 1.372],
  [9, -1.252],
  [10, -0.707],
  [12, -0.72],
  [13, -1.278],
];
it('removes just the eight snapshot shops and eleven overlapping upper walls at Kinepolis', async () => {
  const text = readFileSync(dir + 'windows.json', 'utf8');
  const raw = JSON.parse(text) as Shop[];
  expect(raw.filter(cinemaWindow)).toHaveLength(8);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(text));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.some(cinemaWindow)).toBe(false);
    expect(rows).toHaveLength(14);
    expect(rows[8].name).toBe('Blauwputgang');
    expect(rows[11].name).toBe('Kinepolis');
    expect(
      raw
        .filter(cinemaWindow)
        .map(([name]) => name)
        .sort(),
    ).toEqual(
      [
        "In 't Profijtelijk Boeksken",
        'Wibra',
        'Pashuysen Pop-up Store',
        'Riot',
        'Bouquetterie Jacqueline',
        'Fietsen Jacobs',
        'Kreta',
        'Cyaankali',
      ].sort(),
    );
    for (const shop of raw.filter(cinemaWindow)) expect(hasDisplay(shop[3], shop[4]), shop[0]).toBe(true);
    for (const [i, { width }] of rows.entries()) {
      if (i === 8 || i === 11) continue;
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
    .filter(([x, z]) => cinemaUpper(x, z));
  expect(walls).toHaveLength(11);
  for (const wall of walls)
    elevation(wall, 26, () => {
      throw Error('Second wall at ' + wall[0]);
    });
});

it('joins the cinema to the bicycle shop and fits the gable over both halves of 215', () => {
  for (const block of [
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    [10, 11, 12, 13],
  ]) {
    for (let i = 1; i < block.length; i++) {
      const left = block[i - 1],
        right = block[i];
      const a = point(left, rows[left].width / 2, 0),
        b = point(right, -rows[right].width / 2, 0);
      expect(Math.hypot(a.x - b.x, a.z - b.z), rows[right].name).toBeLessThan(0.001);
    }
  }
  expect(rows[11].width).toBeCloseTo(30.49, 2);
  expect(rows[7].width + rows[8].width).toBeCloseTo(9.51, 2);
});

it('keeps the doors approachable without opening a path through their glass', () => {
  const nav = playableGrid();
  for (const [i, { width }] of rows.entries()) {
    if (i === 8 || i === 11) continue;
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
  for (const d of [2.4, 2.85, 3.21]) expect(clearPath(nav, point(11, -14, d), point(11, 14, d))).toBe(true);
});

it('opens both recessed entrances, keeps the pillars solid and lets walkers return from Blauwputgang', () => {
  const nav = playableGrid();
  for (const u of [-4.81, 3.859]) {
    for (const delta of [-0.23, 0, 0.23])
      expect(clearPath(nav, point(11, u + delta, 4.562), point(11, u + delta, -2.36)), String(u)).toBe(true);
    expect(nav.positionOpen(point(11, u, -3.184))).toBe(false);
  }
  for (const u of [-12.18, 12.76]) expect(nav.positionOpen(point(11, u, 0.2))).toBe(false);
  for (const u of [-0.25, 0.15, 0.55]) {
    expect(clearPath(nav, point(8, u, 4.745), point(8, u, -8.22))).toBe(true);
    expect(nav.positionOpen(point(8, u, -9))).toBe(false);
  }
  for (const u of [-1.52, 1.825])
    for (const d of [0.04, -2.9, -6.8]) expect(nav.positionOpen(point(8, u, d))).toBe(false);
});

it('checks the four batches, recessed entrances, glazing and restored upper floors in the actual Blender export', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(dir + 'DiestCinema.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [61.775, 15.631, 40.707],
    tolerance: 0.012,
    parts: { DiestCinema_Frame: 1, DiestCinema_Counter: 1, DiestCinema_Brick: 1, DiestCinema_Glas: 1 },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  scene.position.set(cinemaCentre.x, plan.grade, cinemaCentre.z);
  scene.updateMatrixWorld(true);
  const ray = (i: number, u: number, h = 1.293) => {
    const { x, z } = point(i, u, 4),
      { yaw } = rows[i];
    const [hit] = new Raycaster(
      new Vector3(x, Number(plan.fronts[i][6]) + h, z),
      new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)),
      0,
      15,
    ).intersectObject(scene);
    return { d: 4 - hit.distance, part: hit.object.name };
  };

  for (const [i, u] of doors) {
    const hit = ray(i, u + 0.171);

    expect(hit.part, rows[i].name).toBe('DiestCinema_Glas');
    expect(hit.d, rows[i].name).toBeCloseTo(0.125, 3);
  }
  for (const [i, u] of [
    [0, 0.638],
    [2, -3.699],
    [3, 1.628],
    [4, 0.941],
    [5, -1.852],
    [6, -0.504],
    [7, -0.703],
    [9, 0.713],
    [10, 1.811],
    [12, 1.785],
    [13, 0.785],
  ]) {
    const hit = ray(i, u, 2.683);
    expect(hit.part, rows[i].name).toBe('DiestCinema_Glas');
    expect(hit.d).toBeCloseTo(0.502, 3);
  }
  for (const u of [-4.81, 3.859]) {
    const hit = ray(11, u + 0.394);
    expect(hit.part).toBe('DiestCinema_Glas');
    expect(hit.d).toBeCloseTo(-3.278, 3);
  }
  expect(ray(8, 0.32).d).toBeLessThan(-9);
  expect(ray(8, 0.32, 3.186).d).toBeGreaterThan(0.445);
  expect(ray(11, 5.941).d).toBeGreaterThan(0.364);
  for (const i of [1, 2, 4, 5, 6, 10, 11]) expect(ray(i, 0.028, 8.118).d, rows[i].name).toBeGreaterThan(0.1);
});
