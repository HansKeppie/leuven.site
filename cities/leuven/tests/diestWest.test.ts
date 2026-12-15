import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { diestDisplays, diestSpot as at, diestCentre } from '../../../shared/diestWest.ts';
import survey from '../../../shared/diestWest.json';
import { diestWindow, diestUpper } from '../../../web/src/game/diestWest.ts';
import { shopSites, type Shop } from '../../../web/src/game/shopSites.ts';
import { elevation, type StreetWall } from '../../../web/src/game/winkelstraten.ts';
import { playableGrid } from './playableGrid.ts';
import { checkBlender } from './checkBlender.ts';

const dir = 'cities/leuven/static/game/';
function point(i: number, u: number, d: number) {
  const { x, z, yaw } = diestDisplays[i];
  return { x: x + Math.cos(yaw) * u + Math.sin(yaw) * d, z: z - Math.sin(yaw) * u + Math.cos(yaw) * d };
}

it('replaces only the eight survey pins and five generated upper façades between the church and number 25', async () => {
  const text = readFileSync(dir + 'windows.json', 'utf8');
  const raw = JSON.parse(text) as Shop[];
  expect(raw.filter(diestWindow)).toHaveLength(8);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(text));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.some(diestWindow)).toBe(false);
    for (const [x, z] of [
      [165.09, -2.8],
      [208.48, -23.95],
    ])
      expect(hasDisplay(x, z)).toBe(true);
    for (const n of ['Etam', 'eyes + more', 'Neckermann'])
      expect(shops.some(([name, street]) => street === 'Diestsestraat' && name === n)).toBe(true);
    expect(diestDisplays).toHaveLength(11);
    for (const [i, { width }] of diestDisplays.entries()) {
      for (let u = -width / 2; u <= width / 2; u += 0.25) {
        const { x, z } = point(i, u, 0.2);
        expect(hasDisplay(x, z)).toBe(true);
      }
    }
  } finally {
    vi.unstubAllGlobals();
  }
  const walls = (JSON.parse(readFileSync(dir + 'winkelstraten.json', 'utf8')).Diestsestraat as StreetWall[]).filter(
    ([x, z]) => diestUpper(x, z),
  );
  expect(walls).toHaveLength(5);
  for (const wall of walls)
    elevation(wall, 26, () => {
      throw Error('Second wall at ' + wall[0]);
    });
});

it('keeps walkers outside the glass and bench and leaves a through route beyond the tree', () => {
  const nav = playableGrid();
  for (const [i, { width }] of diestDisplays.entries()) {
    for (let u = -width / 2; u < width / 2; u += 0.11) expect(nav.positionOpen(point(i, u, 0.47))).toBe(false);
  }
  for (let u = -1.92; u < 0.402; u += 0.052) expect(nav.positionOpen(point(10, u, 0.908))).toBe(false);
  for (let d = 2.51; d < 6.88; d += 0.128) expect(clearPath(nav, at(-3, d), at(60, d)), String(d)).toBe(true);
  for (const [i, u] of [
    [0, 0.731],
    [1, -0.15],
    [2, 0.037],
    [3, 0],
    [4, 0.56],
    [5, 0],
    [6, -1.086],
    [7, 0],
    [8, -0.43],
    [9, 1.08],
    [10, 1.346],
  ])
    expect(clearPath(nav, point(i, u, 5.1), point(i, u, 1.66)), String(i)).toBe(true);
});

it('follows the falling grade, keeps the glass doors behind the vitrines and closes the roof at 19', async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'DiestWest.glb')).buffer, '');
  checkBlender(scene, {
    metres: [61, 17.696, 10.253],
    tolerance: 0.012,
    parts: { DiestWest_Frame: 1, DiestWest_Counter: 1, DiestWest_Brick: 1, DiestWest_Glas: 1 },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  scene.rotation.y = survey.yaw;
  scene.position.set(diestCentre.x, survey.grade, diestCentre.z);
  scene.updateMatrixWorld(true);
  const ray = (i: number, u: number, h: number) => {
    const { x, z } = point(i, u, 2.2),
      { yaw } = diestDisplays[i];
    const [hit] = new Raycaster(
      new Vector3(x, Number(survey.fronts[i][2]) + h, z),
      new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)),
      0,
      5,
    ).intersectObject(scene);
    return { d: 2.2 - hit.distance, part: hit.object.name };
  };
  for (const [i, x, side] of [
    [0, 0.731, -1],
    [1, -0.15, 1],
    [2, 0, 1.07],
    [3, 0.65, 4.2],
    [6, -1.1, -2.4],
    [7, 0, -1.7],
    [8, -0.71, 1.2],
    [10, 1.16, -0.6],
  ]) {
    const door = ray(i, x, 1.3),
      glass = ray(i, side, 1.3);
    expect(door.part, String(i)).toBe('DiestWest_Glas');
    expect(door.d).toBeCloseTo(0.125, 3);
    expect(glass.d).toBeCloseTo(0.502, 3);
  }
  expect(ray(5, 0, 1.317).part).toBe('DiestWest_Frame');
  for (const i of [2, 7]) expect(ray(i, 0, 5.81).d).toBeGreaterThan(0.67);
  expect(ray(8, 0, 9.12).d).toBeGreaterThan(0.1);
  expect(diestDisplays[3].width).toBeCloseTo(14.07, 2);
  material.dispose();
});
