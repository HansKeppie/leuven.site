import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { toX, toZ } from '../../../shared/geo.ts';
import { fittedFrontFixtures, frontPoint, maes, fikaLab, interBikes } from '../../../shared/fittedFronts.ts';
import { elevation, type StreetWall } from '../../../web/src/game/winkelstraten.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';

const studies = [
  {
    site: maes, label: 'Maes Verwarming & Sanitair', trade: 'bathroom_furnishing', base: 25.648735,
    metres: [16.962, 12.127, 11.462],
    parts: 'ArcadeCaps Brick Doors Footway Letters Roof Screen Showroom Upper',
    survey: [
      [-11.59, -0.06, 4.68968641, 50.88161752], [-7.54, -1.7, 4.68974777, 50.88161173],
      [4.65, -1.67, 4.68989674, 50.88155578], [4.65, -0.01, 4.68988471, 50.88154295],
      [-9.74, 1.67, 4.68969644, 50.88159567],
    ],
    routes: [
      [-11.47, 0.9, 4.56, 0.9], [-9.531, 1.981, -9.531, -10.161],
      [-3.861, 1.213, -3.861, -0.559], [-6.211, 1.183, -6.211, -1.076],
    ],
    blocked: [
      [-11.84, -1.14], [-7.41, -0.09], [-3.733, -1.149], [4.473, -0.176],
    ],
    masked: [
      [-11.578, -0.041], [-9.49, -9.432], [-3.351, -5.45], [4.681, -0.01], [4.739, -1.571],
    ],
    rays: [
      [-7.38, 0.276, -0.009, 'ArcadeCaps'], [-7.38, 0.641, -0.016, 'Brick'],
      [-7.38, 3.015, -0.002, 'ArcadeCaps'], [-5.848, 1.27, -1.79, 'Screen'],
      [-4.492, 1.124, -1.79, 'Screen'], [-4.595, 1.42, -1.613, 'Doors'],
      [-3.197, 1.174, -1.79, 'Screen'], [-3.629, 0.151, -1.037, 'Doors'],
      [-2.64, 0.844, -0.016, 'Brick'], [-1.661, 1.266, -1.79, 'Screen'],
      [1.281, 1.323, -1.79, 'Screen'], [4.489, 1.124, -0.016, 'Brick'],
      [3.563, 5.064, -0.128, 'Screen'], [-4.609, 5.064, 0.047, 'Upper'],
      [-8.976, 3.14, -0.009, 'ArcadeCaps'], [-9.217, 5.044, -0.128, 'Screen'],
      [-2.754, 7.143, 0.559, 'ArcadeCaps'], [-1.341, 8.442, -1.113, 'Roof'],
    ],
    paving: [
      [-9.423, -8.367], [-10.171, -4.213], [-9.284, -0.939], [-10.148, 1.329], [-7.799, 0.614],
      [-6.147, -1.207], [-3.463, -0.434], [-2.331, 1.302], [-0.661, 0.37], [1.528, 1.562],
      [2.984, -1.121], [4.332, 0.962],
    ],
    outside: [-12.114, 4.77, -9.779],
  },
  {
    site: fikaLab, label: 'FIKA LAB', trade: 'pub', base: 24.547305,
    metres: [18.475, 13.55, 14.384],
    parts: 'Bikes Brick Doors Drawings FineStone Footway Letters Roof Screen Upper',
    survey: [
      [-9.51, -1.32, 4.69042711, 50.88125873], [-8.39, -0.11, 4.69043363, 50.88124448],
      [-3.35, -0.01, 4.69049685, 50.8812232], [3.31, 0, 4.69058119, 50.88119604],
      [3.27, -1.7, 4.69059148, 50.88120982], [-3.32, 2.29, 4.69048234, 50.88120462],
    ],
    routes: [
      [-9.367, 1.312, 7.931, 1.312], [-2.054, 1.461, -2.054, 0.653],
      [2.104, 1.334, 2.104, 0.629], [-10.631, 0.932, -9.567, -0.137],
    ],
    blocked: [
      [3.551, -0.313], [4.936, -0.936], [1.281, -0.006],
    ],
    masked: [
      [-9.522, -1.33], [-8.918, -9.921], [3.31, -0.011], [7.789, -2.141],
    ],
    rays: [
      [-8.966, 1.243, -0.884, 'Screen'], [-8.825, 5.847, -0.733, 'Screen'],
      [-5.821, 1.266, -0.162, 'Screen'], [-6.313, 2.702, -0.143, 'Letters'],
      [-4.261, 6.331, -0.028, 'Brick'], [-2.926, 1.321, -0.009, 'FineStone'],
      [-2.131, 1.105, -0.111, 'Screen'], [-1.632, 1.164, 0.061, 'Doors'],
      [0.43, 0.382, 0.021, 'FineStone'], [0.251, 1.873, -0.108, 'Screen'],
      [1.171, 1.376, 0.171, 'Doors'], [2.133, 1.213, -0.105, 'Screen'],
      [2.248, 2.772, -0.105, 'Screen'], [3.631, 1.124, -0.043, 'Doors'],
      [4.541, 1.259, -1.95, 'Screen'], [4.942, 3.281, -1.878, 'Brick'],
      [6.369, 5.115, -2.029, 'Brick'], [-2.241, 5.183, -0.112, 'Screen'],
      [0.173, 7.644, -0.109, 'Screen'], [0.76, 9.156, 0.402, 'Upper'],
      [0.433, 10.891, -2.666, 'Roof'],
    ],
    paving: [
      [-9.573, 1.211], [-7.219, 0.688], [-5.813, 2.319], [-4.737, 0.731], [-3.017, 1.529],
      [-2.107, 0.561], [0.092, 1.135], [2.162, 0.727], [2.712, 1.799], [4.513, -0.343],
      [6.011, 1.021],
    ],
    outside: [-9.875, 8.084, -10.69],
  },
  {
    site: interBikes, label: 'InterBikes Leuven', trade: 'bicycle', base: 23.431535,
    metres: [22.424, 13.179, 12.444],
    parts: 'Arcade Banner Bikes Doors FineStone Footway Letters Lime Roof Screen Showroom Stone Upper',
    survey: [
      [-13.12, 0.55, 4.69135311, 50.88102445], [-4.84, 0.43, 4.69146481, 50.88100088],
      [-4.83, 0.03, 4.69146683, 50.88100428], [2.32, 0.01, 4.69156278, 50.88098316],
      [6.58, 0, 4.69161995, 50.88097058], [2.94, 2.16, 4.69156093, 50.88096311],
    ],
    routes: [
      [-15.53, 1.539, 6.604, 1.539], [-14.303, 1.644, -14.303, -7.588],
      [-1.761, 1.758, -1.761, 0.552], [4.532, 1.317, 4.532, 0.637],
    ],
    blocked: [
      [-2.658, 0.341], [-13.089, -4.391], [-15.522, -0.291],
    ],
    masked: [
      [-15.551, 0.641], [-4.876, 0.478], [-1.373, -2.29], [6.581, -5.929],
    ],
    rays: [
      [-14.319, 3.287, 0.744, 'Stone'], [-14.407, 3.612, 0.649, 'Letters'],
      [-13.102, 1.386, 0.74, 'Arcade'], [-11.834, 1.277, 0.404, 'Screen'],
      [-9.176, 0.726, 0.456, 'Doors'], [-7.018, 1.242, 0.404, 'Screen'],
      [-4.911, 1.213, 0.532, 'Lime'], [-3.373, 2.419, -0.022, 'Letters'],
      [-2.286, 1.325, -0.089, 'Screen'], [-2.72, 1.277, 0.459, 'Letters'],
      [-1.79, 2.249, 0.031, 'Doors'], [-1.761, 1.26, -0.029, 'Screen'],
      [-0.985, 1.366, 0.205, 'Doors'], [1.371, 1.247, -0.095, 'Screen'],
      [4.532, 1.146, -0.141, 'Doors'], [4.816, 1.27, -0.102, 'Doors'],
      [-14.019, 4.598, 0.436, 'Screen'], [-8.528, 5.373, 0.531, 'Lime'],
      [0.844, 4.361, 0.157, 'Upper'], [2.271, 5.583, -0.086, 'Screen'],
      [3.721, 7.196, 0.479, 'Upper'], [-1.729, 3.16, 1.053, 'Letters'],
      [0.162, 8.244, -0.632, 'Roof'],
    ],
    paving: [
      [-14.491, -5.452], [-14.166, -2.075], [-14.584, 0.764], [-13.26, 1.332], [-11.104, 1.823],
      [-8.326, 0.981], [-6.538, 1.518], [-4.625, 0.786], [-3.418, 1.849], [-1.709, 0.652],
      [0.911, 1.486], [3.488, 1.395], [6.133, 0.613],
    ],
    outside: [-15.892, 6.834, -6.554],
  },
] as const;

it('maps the ground walls, overhangs and pavement edges, with one marker per tenant', async () => {
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    for (const { site, label, trade, survey } of studies) {
      expect(shops.filter(([name]) => name === label)).toEqual([
        [label, 'Brusselsestraat', trade, site.x, site.z, site.yaw, site.right - site.left],
      ]);
      for (const [u, d, lon, lat] of survey) {
        const p = frontPoint(site, u, d);
        expect(Math.hypot(p.x - toX(lon), p.z - toZ(lat))).toBeLessThan(0.015);
      }
      for (const [u, d, x, z] of site.walls) {
        for (let j = 0; j <= 100; j++) {
          const p = frontPoint(site, u + (x - u) * j / 100, d + (z - d) * j / 100);
          expect(hasDisplay(p.x, p.z)).toBe(true);
        }
      }
      for (const d of [0, 1.314]) {
        const p = frontPoint(site, 0, d);
        expect(hasDisplay(p.x, p.z)).toBe(d === 0);
      }
    }
  } finally {
    vi.unstubAllGlobals();
  }
  const { Brusselsestraat } = JSON.parse(readFileSync(dir + 'winkelstraten.json', 'utf8')) as Record<string, StreetWall[]>;
  for (const x of [-706.21875, -701.03125, -695.21875, -690.90625]) {
    const row = Brusselsestraat.find(([a]) => a === x)!;
    const put = vi.fn();
    elevation(row, row[4] - 11, put);
    expect(put.mock.calls.length > 0).toBe(x === -690.90625);
  }
});

it('keeps the doors, Maes drive and Verbrande Poort clear of the walls and street furniture', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (const { site, blocked, routes } of studies) {
      for (const [u, d, x, z] of site.walls)
        for (let i = 0; i <= 100; i++)
          expect(grid.positionOpen(frontPoint(site, u + (x - u) * i / 100, d + (z - d) * i / 100))).toBe(false);
      for (const [u, d] of blocked)
        expect(grid.positionOpen(frontPoint(site, u, d)), site.file + ' obstacle at ' + [u, d]).toBe(false);
      for (const [u, d, x, z] of routes) {
        for (const offset of [-0.092, 0, 0.092]) {
          const a = frontPoint(site, u + (u === x ? offset : 0), d + (u === x ? 0 : offset));
          const b = frontPoint(site, x + (u === x ? offset : 0), z + (u === x ? 0 : offset));
          expect(clearPath(grid, a, b, 0.025) && clearPath(grid, b, a, 0.025), site.file + ' walk at ' + [u, d, offset]).toBe(true);
        }
      }
    }
    for (const u of maes.piers) expect(grid.positionOpen(frontPoint(maes, u, -0.162))).toBe(false);
  }
});

for (const { site, metres, parts, rays, base, paving, masked, outside } of studies) {
  const { file } = site;
  const front = (u: number, d: number) => frontPoint(site, u, d);
  const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

  it('fits the doors, display cases, sign and cornice at ' + file, async () => {
    const { scene } = await model();
    checkBlender(scene, {
      metres, tolerance: 0.005,
      parts: Object.fromEntries(parts.split(' ').map((part) => [file + '_' + part, 1])),
    });
    const bounds = (name: string) => new Box3().setFromObject(scene.getObjectByName(file + '_' + name)!, true);
    expect(bounds('Letters').max.y).toBeLessThan(bounds('Upper').max.y);
    const both = new MeshBasicMaterial({ side: DoubleSide });
    scene.traverse((m) => { if (m instanceof Mesh) m.material = both; });
    for (const [u, y, depth, part] of rays) {
      const [hit] = new Raycaster(new Vector3(u, y, 1.399), new Vector3(0, 0, -1)).intersectObject(scene);
      expect(hit.object.name).toBe(file + '_' + part);
      expect(hit.point.z).toBeCloseTo(depth, 3);
    }
    // A sightline at head height all the way through each passage.
    if (site !== fikaLab) {
      for (const offset of [-0.66, 0, 0.66]) {
        const x = site === maes ? -9.567 : -14.33;
        const ray = new Raycaster(new Vector3(x + offset, 2.013, 1.3), new Vector3(0, 0, -1));
        expect(ray.intersectObject(scene)).toEqual([]);
      }
    }
    both.dispose();
  });

  it('clips the old walls and roof only after loading ' + file, async () => {
    const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
    const { shopUniforms } = await import('../../../web/src/engine/env.ts');
    const assets = await import('../../../web/src/game/pedestrian.ts');
    const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(await model());
    const openings = new Set<() => void>();
    const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
    const old = uRoomCount.value;
    const visit = fittedDisplay(file, openings);
    try {
      expect(openings.size).toBe(0);
      await Promise.resolve();
      visit.shop.position.y = base;
      const reveal = () => { for (const update of openings) update(); };
      uRoomCount.value = uRooms.value.length;
      reveal();
      expect(uRoomCount.value).toBe(uRooms.value.length);
      uRoomCount.value = old;
      reveal();
      expect(uRoomCount.value).toBe(old + 1);
      const f = uRooms.value[old], dims = uRoomSize.value[old];
      const inside = (u: number, d: number, y: number) => {
        const p = front(u, d);
        const dx = p.x - f.x, dz = p.z - f.y, depth = dx * f.z + dz * f.w;
        return y > dims.y && y < dims.z && depth > -dims.w && depth < 0.44 && Math.abs(dx * f.w - dz * f.z) < dims.x;
      };
      for (const [u, d] of masked) {
        expect(inside(u, d, base - 0.4)).toBe(true);
        expect(inside(u, d, base + 12.21)).toBe(true);
      }
      expect(inside(outside[0], 0, base + 4.1)).toBe(false);
      expect(inside(outside[1], 0, base + 4.1)).toBe(false);
      expect(inside(0, outside[2], base + 4.1)).toBe(false);
    } finally {
      visit.dispose();
      load.mockRestore();
      uRoomCount.value = old;
    }
    expect(openings.size).toBe(0);
  });

  it.skipIf(!existsSync(join(tilesDir(), 'g/-1_0.bin.gz')))('grades the paving at ' + file, async () => {
    const { scene } = await model();
    scene.updateMatrixWorld(true);
    const ground = terrainMesh();
    const p = front(0, 1);
    expect(ground(p.x, p.z)).toBeCloseTo(base, 4);
    for (const [u, d] of paving) {
      const q = front(u, d);
      const [hit] = new Raycaster(new Vector3(u, 1.06, d), new Vector3(0, -1, 0))
        .intersectObject(scene.getObjectByName(file + '_Footway')!);
      expect(hit, 'Ground under ' + [u, d]).toBeDefined();
      const rise = hit.point.y + base - ground(q.x, q.z)!;
      expect(rise).toBeGreaterThan(0.021);
      expect(rise).toBeLessThan(0.046);
    }
  });
}
