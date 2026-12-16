import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { clearPath } from '../../../shared/game.ts';
import { leiDisplays as rows, leiCentre, leiUpper, leiStands } from '../../../shared/brusselsLei.ts';
import plan from '../../../shared/brusselsLei.json';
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

it('replaces precisely eight old shop pins and the seven shared upper spans', async () => {
  const text = readFileSync(dir + 'windows.json', 'utf8');
  const pins = (list: Shop[]) =>
    list.filter(([, street, , x]) => street === 'Brusselsestraat' && x >= -372 && x < -285);
  expect(
    pins(JSON.parse(text))
      .map(([name]) => name)
      .sort(),
  ).toEqual([
    'Afghan Market',
    'Asian Supermarket',
    'Bakkerij Gielis',
    'Hamza',
    'Multipharma',
    'Objets Trouvés',
    'Slagerij Ox',
    'Yamy food',
  ]);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(text));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(pins(shops)).toEqual([]);
    expect(shops.some(([name]) => name === 'Hollands Hof')).toBe(true);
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
    .filter(([x, z]) => leiUpper(x, z));
  expect(walls.map(([x]) => x).sort((a, b) => a - b)).toEqual([
    -369.25, -331.1875, -320.96875, -317.28125, -313.625, -291.21875, -287.03125,
  ]);
  for (const wall of walls)
    elevation(wall, 22, () => {
      throw Error('Second wall at ' + wall[0]);
    });
});
it('joins the red canopy to the Ox block and wraps the three pharmacy walls around Lei', () => {
  for (const [i, j] of [
    [2, 3],
    [3, 4],
    [4, 5],
    [5, 6],
    [9, 7],
    [7, 8],
  ]) {
    const end = point(i, rows[i].width / 2, 0),
      start = point(j, -rows[j].width / 2, 0);
    expect(Math.hypot(end.x - start.x, end.z - start.z), rows[i].name).toBeLessThan(0.001);
  }
});
it('holds the glass, signs and displays solid while leaving the pavement open', () => {
  const nav = playableGrid();
  for (const [i, { width, name }] of rows.entries()) {
    for (let u = -width / 2 + 0.1; u < width / 2; u += 0.113) {
      if (plan.passages.some(([index, left, right]) => index === i && u > left && u < right)) continue;
      expect(nav.positionOpen(point(i, u, 0.433)), name).toBe(false);
    }
    for (const d of [1.71, 1.88])
      expect(clearPath(nav, point(i, -width / 2 + 0.242, d), point(i, width / 2 - 0.241, d)), name).toBe(true);
  }
  for (const [i, u, d] of leiStands) expect(nav.positionOpen(point(i, u, d)), rows[i].name).toBe(false);
});
const entrances = [
  [0, 0.081],
  [2, -0.4],
  [4, 0.01],
  [7, -0.14],
];
it('walks into all four recessed entrances and stops at the back panes', () => {
  const nav = playableGrid();
  for (const [i, left, right, depth] of plan.passages) {
    const u = entrances.find(([index]) => index === i)![1];
    for (const dx of [-0.1, 0, 0.1]) {
      const from = point(i, u + dx, 2.117),
        to = point(i, u + dx, -depth + 0.92);
      expect(clearPath(nav, from, to), rows[i].name).toBe(true);
      expect(clearPath(nav, to, from), rows[i].name).toBe(true);
      expect(clearPath(nav, to, point(i, u + dx, -depth - 0.47))).toBe(false);
    }
    for (const edge of [left, right])
      for (let d = -0.12; d > -depth; d -= 0.25) expect(nav.positionOpen(point(i, edge, d))).toBe(false);
  }
});
it('checks the four batches, recessed entrances, glazing and upper floors in the actual Blender export', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(dir + 'BrusselsLei.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [88.239, 13.106, 28.552],
    tolerance: 0.012,
    parts: {
      BrusselsLei_Frame: 1,
      BrusselsLei_Counter: 1,
      BrusselsLei_Brick: 1,
      BrusselsLei_Glas: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  scene.position.set(leiCentre.x, plan.grade, leiCentre.z);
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

  for (const [i, u] of entrances) {
    const [, , , depth] = plan.passages.find(([index]) => index === i)!;
    const hit = ray(i, u + 0.1);
    expect(hit.part, rows[i].name).toBe('BrusselsLei_Glas');
    expect(hit.d, rows[i].name).toBeCloseTo(-depth, 3);
  }
  for (const [i, site] of rows.entries()) expect(ray(i, 0.037, 5.484).d, site.name).toBeGreaterThan(0.03);
});
