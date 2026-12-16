import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { clearPath } from '../../../shared/game.ts';
import { berlinDisplays as rows, berlinCentre, berlinUpper, berlinStands } from '../../../shared/brusselsBerlin.ts';
import plan from '../../../shared/brusselsBerlin.json';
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

it('replaces precisely eight old shop pins and the twelve shared upper spans', async () => {
  const text = readFileSync(dir + 'windows.json', 'utf8');
  const pins = (list: Shop[]) =>
    list.filter(([, street, , x]) => street === 'Brusselsestraat' && x >= -586 && x <= -505);
  expect(
    pins(JSON.parse(text))
      .map(([name]) => name)
      .sort(),
  ).toEqual([
    'Amin & Co',
    'Bar Berlin',
    'Barbershop Alpha',
    'Capadocië',
    'Cappadocia Kebab',
    'Haghedooren - Pelgroms',
    'Jeveux',
    'Mauros',
  ]);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(text));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(pins(shops)).toEqual([]);
    expect(shops.some(([name]) => name === 'Asian Supermarket')).toBe(true);
    for (const [i, { width }] of rows.entries()) {
      for (let u = -width / 2; u <= width / 2; u += 0.18) {
        const { x, z } = point(i, u, 0.256);
        expect(hasDisplay(x, z), rows[i].name).toBe(true);
      }
    }
  } finally {
    vi.unstubAllGlobals();
  }
  const walls = Object.values(
    JSON.parse(readFileSync(dir + 'winkelstraten.json', 'utf8')) as Record<string, StreetWall[]>,
  )
    .flat()
    .filter(([x, z]) => berlinUpper(x, z));
  expect(walls.map(([x]) => x).sort((a, b) => a - b)).toEqual([
    -582.34375, -562.59375, -557.1875, -550.6875, -546.34375, -544.5625, -538.90625, -533.6875, -531.78125, -528.0625,
    -521.15625, -511.15625,
  ]);
  for (const wall of walls)
    elevation(wall, 22, () => {
      throw Error('Second wall at ' + wall[0]);
    });
});
it('meets the brick corner without a gap and splits the south block at the changes of tenant', () => {
  for (const [i, j] of [
    [1, 5],
    [2, 1],
    [3, 2],
    [4, 3],
    [6, 7],
    [7, 8],
    [8, 9],
    [9, 10],
    [10, 11],
    [11, 12],
    [12, 13],
  ]) {
    const end = point(i, rows[i].width / 2, 0),
      start = point(j, -rows[j].width / 2, 0);
    expect(Math.hypot(end.x - start.x, end.z - start.z), rows[i].name).toBeLessThan(0.001);
  }
});
it('holds the glass, benches, piers and tables solid while leaving the pavement open', () => {
  const nav = playableGrid();
  for (const [i, { width, name }] of rows.entries()) {
    for (let u = -width / 2 + 0.1; u < width / 2; u += 0.113) {
      if (plan.passages.some(([index, left, right]) => index === i && u > left && u < right)) continue;
      expect(nav.positionOpen(point(i, u, 0.433)), name).toBe(false);
    }
    // Foodbar returns into the setback on the west side of the salon.
    for (const d of [1.52, 1.82])
      expect(
        clearPath(nav, point(i, i === 14 ? -4.445 : -width / 2 + 0.242, d), point(i, width / 2 - 0.241, d)),
        name,
      ).toBe(true);
  }
  for (const [i, u, d] of [...berlinStands, [1, -1.89, 0.696], [9, 0.123, 0.702]])
    expect(nav.positionOpen(point(i, u, d)), rows[i].name).toBe(false);
});
const entrances = [
  [0, -2.134],
  [2, 1.303],
  [3, 0],
  [4, 0],
  [7, -1.611],
];
it('walks behind the columns and along the full drive up to each closed door', () => {
  const nav = playableGrid();
  for (const [i, left, right, depth] of plan.passages) {
    const u = entrances.find(([index]) => index === i)![1];
    for (const dx of [-0.25, 0, 0.25]) {
      const from = point(i, u + dx, 2.117),
        to = point(i, u + dx, -depth + 0.92);
      expect(clearPath(nav, from, to), rows[i].name).toBe(true);
      expect(clearPath(nav, to, from), rows[i].name).toBe(true);
      expect(clearPath(nav, to, point(i, u + dx, -depth - 0.47))).toBe(false);
    }
    for (const edge of [left, right])
      for (let d = -0.12; d > -depth; d -= 0.25) expect(nav.positionOpen(point(i, edge, d))).toBe(false);
    if (i >= 2 && i <= 4)
      expect(clearPath(nav, point(i, left + 0.78, -0.933), point(i, right - 0.78, -0.933)), rows[i].name).toBe(true);
  }
});
it('checks the four batches, recessed entrances, glazing and upper floors in the actual Blender export', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(dir + 'BrusselsBerlin.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [80.221, 16.974, 32.914],
    tolerance: 0.012,
    parts: {
      BrusselsBerlin_Frame: 1,
      BrusselsBerlin_Counter: 1,
      BrusselsBerlin_Brick: 1,
      BrusselsBerlin_Glas: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  scene.position.set(berlinCentre.x, plan.grade, berlinCentre.z);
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

  for (const [i, u] of [
    [1, 1.231],
    [8, -1.857],
    [9, -2.189],
    [12, 1.949],
    [13, 1.946],
    [14, 3.47],
  ]) {
    const hit = ray(i, u + 0.156);
    expect(hit.part, rows[i].name).toBe('BrusselsBerlin_Glas');
    expect(hit.d).toBeCloseTo(0.125, 3);
  }
  for (const [i, u] of entrances) {
    const [, , , depth, head] = plan.passages.find(([index]) => index === i)!;
    for (const y of [1.175, 2.117]) {
      const hit = ray(i, u + 0.138, y);
      expect(hit.d, rows[i].name).toBeCloseTo(-depth + (i === 7 ? 0.165 : 0), 2);
      if (i !== 7) expect(hit.part).toBe('BrusselsBerlin_Glas');
    }
    expect(ray(i, u, head + 0.364).d, rows[i].name).toBeGreaterThan(0);
  }
  for (const [i, u, d] of plan.stands) if (i >= 2 && i <= 4) expect(ray(i, u).d).toBeGreaterThan(d);
  for (const [i, site] of rows.entries()) expect(ray(i, 0.037, 5.484).d, site.name).toBeGreaterThan(0.03);
});
