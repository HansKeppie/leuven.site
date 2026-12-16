import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, vertier, vertierLocal } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { KapelstraatPath } from '../../../web/src/game/kapelstraatTraffic.ts';
import { laneOffset, cycleOffset } from '../../../web/src/game/stationTraffic.ts';
import { Path, type StreetRoute } from '../../../web/src/game/routes.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const { left, bend, right, door, x, z, yaw, file } = vertier;
const at = (u: number, d: number) => frontPoint(vertier, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('reserves the bent stable, gable and side entrance for one address at number 20', async () => {
  const pin = vertierLocal(toX(4.6781788220212128), toZ(50.922232696401274));
  expect(pin.u).toBeCloseTo(-1.197, 2);
  expect(pin.v).toBeCloseTo(-9.204, 2);
  for (const [u, d, wx, wz] of [[left, -3.486, -1573.4375, -4734.625], [bend, -0.015, -1579.125, -4725.75],
    [right, -0.023, -1581.9375, -4713.9375], [8.74, -17.49, -1565.1875, -4708.875]]) {
    expect(Math.hypot(at(u, d).x - wx, at(u, d).z - wz)).toBeLessThan(0.012);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Kapelstraat')).toEqual([
      ['Het Vertier', 'Kapelstraat', 'restaurant', x, z, yaw, right - bend],
    ]);
    const reserved = (u: number, d: number) => hasDisplay(at(u, d).x, at(u, d).z);
    for (const [u, d] of [[left, -3.486], [bend, -0.015], [right, 0], [door, 0], [-9.411, -1.751],
      [-13.637, -5.971], [7.942, -4.18], [8.718, -17.433]]) expect(reserved(u, d)).toBe(true);
    expect(reserved(9.719, -4.181)).toBe(false);
    expect(reserved(pin.u, pin.v)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('faces the glazed door, two hanging signs and flower band onto the street and keeps the gable blank', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [32.331, 8.115, 19.753], tolerance: 0.02,
    parts: {
      Vertier_Arcade: 1, Vertier_Tile: 1, Vertier_Timber: 1, Vertier_Glass: 1, Vertier_Drive: 1,
      Vertier_Door: 1, Vertier_Screen: 1, Vertier_Mosaic: 1, Vertier_Brackets: 1, Vertier_Verge: 1,
      Vertier_Footway: 1, Vertier_Privet: 1, Vertier_Forecourt: 1, Vertier_Bin: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  scene.updateMatrixWorld(true);
  const hits = (u: number, y: number, d = 3, du = 0, dy = 0, dd = -1) =>
    new Raycaster(new Vector3(u, y, d), new Vector3(du, dy, dd)).intersectObject(scene);
  for (const u of [door - 0.465, door + 0.206]) {
    const [glass, leaf] = hits(u, 1.596);
    expect(glass.object.name).toBe('Vertier_Screen');
    expect(glass.point.z).toBeCloseTo(-0.085, 3);
    expect(leaf.object.name).toBe('Vertier_Door');
    expect(leaf.point.z).toBeLessThan(-0.092);
  }
  for (const [d, height] of [[0.29, 0.176], [0.012, 0.303]]) {
    const step = hits(door + 0.013, 0.981, d, 0, -1, 0)[0];
    expect(step.object.name).toBe('Vertier_Door');
    expect(step.point.y).toBeCloseTo(height, 2);
  }
  for (const t of [-1, 1]) {
    for (const u of [door - 1.172, door + 1.172])
      expect(hits(u - t * 0.613, 2.145, 0.551, t, 0, 0)[0].object.name).toBe('Vertier_Brackets');
    expect(hits(door + t * 0.917, 0.97)[0].object.name).toBe('Vertier_Mosaic');
  }
  for (const u of [-11.011, -7.113, -1.485]) expect(hits(u, 0.489)[0].object.name).toBe('Vertier_Mosaic');
  for (const u of [1.224, 5.3]) expect(hits(u, 1.81)[0].object.name).toBe('Vertier_Arcade');
  expect(hits(vertier.pole, 2.311)[0].object.name).toBe('Vertier_Verge');
  expect(hits(-16, 1.42, -5.644, 1, 0, 0)[0].object.name).toBe('Vertier_Timber');
  for (const d of [-2.14, -4.339, -5.643])
    expect(hits(11.5, 1.411, d, -1, 0, 0)[0].object.name).toBe('Vertier_Glass');
  for (const [u, d, height] of [[-1.86, -2.131, 4.179], [-8.26, -2.774, 3.873], [4.066, -4.75, 7.238]]) {
    const roof = hits(u, 8, d, 0, -1, 0)[0];
    expect(roof.object.name).toBe('Vertier_Tile');
    expect(roof.point.y).toBeCloseTo(height, 2);
  }
  expect(hits(13.112, 1.028)[0].object.name).toBe('Vertier_Bin');
  expect(hits(11.141, 1.02, -7.207)[0].object.name).toBe('Vertier_Privet');
  expect(hits(door, 3, 1.147, 0, -1, 0)[0].object.name).toBe('Vertier_Footway');
});

it('clears the bent stable and high roof only on load and leaves the separate shed intact', async () => {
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
    visit.shop.position.y = 20.201;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 3);
    function hidden(u: number, d: number) {
      const p = at(u, d);
      for (let i = old; i < uRoomCount.value; i++) {
        const frame = uRooms.value[i], size = uRoomSize.value[i];
        const a = p.x - frame.x, b = p.z - frame.y, depth = a * frame.z + b * frame.w;
        if (depth < 0.44 && depth > -size.w && Math.abs(a * frame.w - b * frame.z) < size.x) return true;
      }
      return false;
    }
    for (const [u, d] of [[left, -3.486], [-12.88, -8.473], [bend, -0.015], [right, -0.023],
      [8.74, -17.49], [0.49, -17.32], [-0.191, -5.655], [-3.692, -5.783]]) expect(hidden(u, d)).toBe(true);
    for (const [u, d] of [[-6.944, -7.834], [-3.484, -6.797], [-2.415, -10.393], [-5.876, -11.43]])
      expect(hidden(u, d)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('walks both approaches and the drive, through the planted verge to the two steps', () => {
  const nav = playableGrid();
  const route = [at(-18.647, -0.709), at(-13.838, 0.748), at(-8.879, 1.879), at(-3.985, 2.736),
    at(0.952, 3.294), at(5.823, 3.503), at(10.944, 3.947), at(15.891, 4.068), at(13.93, 0.164),
    at(11.193, -2.14), at(10.946, -5.27), at(11.031, -7.42), at(11.146, -4.145), at(10.758, -1.92),
    at(9.553, 1.522), at(7.814, 2.877), at(4.231, 3.224), at(1.482, 3.117), at(-0.317, 2.814),
    at(-2.871, 2.875), at(-2.821, 1.797), at(-2.842, 0.817), at(-2.831, 2.421), at(-6.314, 1.989),
    at(-9.473, 1.28), at(-12.463, 0.644), at(-15.225, -0.631), at(-16.738, -2.298), at(-17.336, -5.54),
    at(-16.89, -1.733), at(-13.547, 1.591), at(-9.116, 3.491), at(-5.112, 4.583), at(-0.429, 5.416),
    at(4.912, 5.979), at(9.424, 6.122)];
  for (const [i, p] of route.entries()) {
    expect(nav.positionOpen(p)).toBe(true);
    if (i) expect(clearPath(nav, route[i - 1], p)).toBe(true);
  }
  for (let k = 0; k <= 24; k++) {
    const u = door - 0.599 + 0.05 * k, d = 2.092 + 0.05 * k, lane = 10.21 + 0.05 * k;
    expect(clearPath(nav, at(u, 0.813), at(u, 3.951))).toBe(true);
    expect(clearPath(nav, at(-12.191, d), at(8.381, d))).toBe(true);
    expect(clearPath(nav, at(lane, 1.215), at(lane, -7.77))).toBe(true);
  }
  for (const [u, d] of [[left, -3.486], [bend, 0], [door, 0.251], [right, 0], [vertier.pole, 0.512],
    [7.914, -2.03], [10.513, -9.211], [13.716, -3.433], [13.042, -1.724], ...vertier.posts])
    expect(nav.positionOpen(at(u, d))).toBe(false);
});

it('keeps both lanes on the road and clear of the reflectors throughout both transitions', () => {
  const streets: StreetRoute[] = JSON.parse(gunzipSync(readFileSync(dir + 'streets.json.gz')).toString());
  const points = streets.find(([mode, , name]) => mode === 'road' && name === 'Kapelstraat')![3];
  const path = new KapelstraatPath(points), original = new Path(points), nav = playableGrid();
  let closestPost = Infinity, farthestEdge = 0, narrowest = Infinity, clear = true;
  for (let d = 0; d < path.length; d += 0.1) {
    const middle = original.at(d), { u } = vertierLocal(middle.x, middle.z);
    const inbound = path.at(d, laneOffset, -1), outbound = path.at(d, laneOffset, 1);
    if (u < -29 || u > 24) {
      expect(inbound).toEqual(original.at(d, laneOffset, -1));
      expect(outbound).toEqual(original.at(d, laneOffset, 1));
      continue;
    }
    narrowest = Math.min(narrowest, Math.hypot(inbound.x - outbound.x, inbound.z - outbound.z));
    for (const direction of [-1, 1]) {
      for (const [offset, halfLength, halfWidth] of [[laneOffset, 2.36, 1.04], [cycleOffset, 0.995, 0.342], [4.65, 0.234, 0.21]]) {
        const p = path.at(d, offset, direction), c = Math.cos(p.heading), s = Math.sin(p.heading);
        clear &&= nav.positionOpen(p);
        for (const a of [-halfLength, 0, halfLength]) {
          for (const b of [-halfWidth, halfWidth]) {
            const q = { x: p.x + a * s + b * c, z: p.z + a * c - b * s };
            if (offset !== 4.65) farthestEdge = Math.max(farthestEdge, original.nearest(q).distance);
            const { u: x, v: z } = vertierLocal(q.x, q.z);
            for (const [m, n] of vertier.posts) closestPost = Math.min(closestPost, Math.hypot(m - x, n - z));
            const kerb = 1.362 + (x < bend ? 0.294 : 0.044) * (x - bend);
            if (x > left && x < right && z <= kerb) clear = false;
          }
        }
      }
    }
  }
  expect(clear).toBe(true);
  expect(closestPost).toBeGreaterThan(0.31);
  expect(farthestEdge).toBeLessThan(3.88);
  expect(narrowest).toBeGreaterThan(2.57);
});
