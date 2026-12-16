import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, hermansLocal, harvestClub, harvestSquare, styleTime, immoGve, immoDirk, immoEntry, moochie, layensSites } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender, type BlenderSpec } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const front = frontPoint;
const model = (file: string) => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('separates the shop numbers from the survey pins on the neighbouring walls', async () => {
  for (const [site, lat, lon, u, d] of [
    [harvestClub, 50.87999596266415, 4.699868058035739, 0.005, -4.305],
    [moochie, 50.88022025970461, 4.700119305208349, 0.129, -5.922],
  ] as const) {
    const pin = hermansLocal(site)(toX(lon), toZ(lat));
    expect(pin.u).toBeCloseTo(u, 3);
    expect(pin.v).toBeCloseTo(d, 3);
  }
  for (const [site, x, z, endX, endZ] of [
    [harvestSquare, -41.5625, -14.5, -36.625, -21.625],
    [harvestClub, -36.625, -21.625, -47.4375, -29.0625],
    [styleTime, -47.4375, -29.0625, -52.75, -32.8125],
    [immoDirk, -36.6875, -39.875, -29.5625, -34.8125],
    [immoEntry, -29.5625, -34.8125, -26.8125, -35.25],
    [immoGve, -26.8125, -35.25, -23.125, -40.5625],
    [moochie, -23.125, -40.5625, -19.8125, -47.75],
  ] as const) {
    const start = front(site, -site.half, 0), end = front(site, site.half, 0);
    expect(Math.hypot(start.x - x, start.z - z)).toBeLessThan(0.002);
    expect(Math.hypot(end.x - endX, end.z - endZ)).toBeLessThan(0.002);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    const square = shops.filter(([, street]) => street === 'Mathieu de Layensplein');
    expect(square.map(([name]) => name).sort()).toEqual(['Harvest Club', 'Moochie']);
    for (const { name, trade, walls } of layensSites) {
      const site = walls[0];
      expect(shops.filter(([label]) => label === name)).toHaveLength(1);
      expect(shops).toContainEqual([name, square.some(([label]) => label === name)
        ? 'Mathieu de Layensplein' : 'Dirk Boutslaan', trade, site.x, site.z, site.yaw, 2 * site.half]);
      for (const face of walls) {
        for (const u of [-face.half, 0, face.half]) {
          const p = front(face, u, 0.07);
          expect(hasDisplay(p.x, p.z)).toBe(true);
        }
      }
    }
    for (const p of [front(harvestClub, 0, 1.328), front(moochie, 1.134, 1.334)])
      expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

async function inspect(file: string, spec: BlenderSpec) {
  const { scene } = await model(file);
  checkBlender(scene, spec);
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  scene.updateMatrixWorld(true);
  return (u: number, y: number, d = 3, du = 0, dy = 0, dd = -1) =>
    new Raycaster(new Vector3(u, y, d), new Vector3(du, dy, dd)).intersectObject(scene)[0];
}

it('recesses the Harvest Club door around the corner, clear of the long rail and below the shade', async () => {
  const hit = await inspect(harvestClub.file, {
    metres: [14.896, 14.536, 9.67], tolerance: 0.02,
    parts: {
      HarvestClub_Brick: 1, HarvestClub_Diagonal: 1, HarvestClub_Bay: 1, HarvestClub_Awning: 1,
      HarvestClub_Door: 1, HarvestClub_Screen: 1, HarvestClub_Windows: 1, HarvestClub_Glass: 1,
    },
  });
  for (const u of [-4.856, 0, 4.252]) expect(hit(u, 1.334).object.name).toBe('HarvestClub_Screen');
  expect(hit(-4.11, 5.494).object.name).toBe('HarvestClub_Bay');
  expect(hit(-1.535, 0.716).distance).toBeCloseTo(2.516, 2);
  const door = hit(-10, 1.398, -1.417, 1, 0, 0);
  expect(door.object.name).toBe('HarvestClub_Screen');
  expect(door.distance).toBeCloseTo(4.034, 2);
  expect(hit(-5.77, 1.398, -1.417, 1, 0, 0).distance).toBeGreaterThan(1.51);
  expect(hit(-10, 1.373, -3.287, 1, 0, 0).distance).toBeCloseTo(3.402, 2);
  expect(hit(-10, 1.464, -0.974, 1, 0, 0).object.name).toBe('HarvestClub_Door');
  expect(hit(-10, 2.978, -1.212, 1, 0, 0).object.name).toBe('HarvestClub_Awning');
  expect(hit(-10, 1.166, -7.471, 1, 0, 0).object.name).toBe('HarvestClub_Door');
  const salon = await inspect(styleTime.file, {
    metres: [6.548, 13.299, 5.012], tolerance: 0.02,
    parts: { StyleTime_Brick: 1, StyleTime_Door: 1, StyleTime_Screen: 1, StyleTime_Sign: 1 },
  });
  expect(salon(-1.127, 1.513).object.name).toBe('StyleTime_Screen');
  expect(salon(-1.468, 1.295).object.name).toBe('StyleTime_Door');
});

it('carries office listings around the chamfer and separates the two doors under the Moochie sign', async () => {
  const office = await inspect(immoGve.file, {
    metres: [8.817, 19.371, 11.178], tolerance: 0.02,
    parts: { ImmoGve_Door: 1, ImmoGve_Screen: 1, ImmoGve_Listings: 1, ImmoGve_Glass: 1 },
  });
  expect(office(0, 1.282).object.name).toBe('ImmoGve_Screen');
  expect(office(-8, 1.568, -6.483, 1, 0, 0).object.name).toBe('ImmoGve_Screen');
  expect(office(-4.217, 1.443).object.name).toBe('ImmoGve_Door');
  expect(office(-0.03, 4.729).object.name).toBe('ImmoGve_Glass');
  const hit = await inspect(moochie.file, {
    metres: [8.003, 18.443, 3.407], tolerance: 0.02,
    parts: {
      Moochie_Door: 1, Moochie_Counter: 1, Moochie_Markers: 1, Moochie_Screen: 1,
      Moochie_Glass: 1, Moochie_Sign: 1, Moochie_Wall: 1,
    },
  });
  expect(hit(moochie.door, 1.316).distance).toBeCloseTo(3.069, 2);
  expect(hit(0.124, 1.29).object.name).toBe('Moochie_Door');
  expect(hit(moochie.flat, 1.441).distance).toBeCloseTo(3.188, 2);
  expect(hit(-1.316, 3.187).object.name).toBe('Moochie_Sign');
  expect(hit(-0.89, 8.35).object.name).toBe('Moochie_Glass');
  for (const u of [moochie.board, moochie.bin]) expect(hit(u, 0.491).object.name).toBe('Moochie_Markers');
});

it('retains the Jodenstraat walls beside seven active city openings in either load order', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const { deBlick, deBlickSide, postKruidvat, postSide } = await import('../../../shared/fittedFronts.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const lane = [deBlick, postKruidvat];
  const square = layensSites.map(({ walls }) => walls[0]);
  const files = [...lane, ...square].map(({ file }) => file);
  const loaded = await Promise.all(files.map(model));
  const loader = vi.spyOn(assets, 'modelFile');
  try {
    for (const order of [files, files.slice().reverse()]) {
      const openings = new Set<() => void>();
      for (const file of order) loader.mockResolvedValueOnce(loaded[files.indexOf(file)]);
      const displays = order.map((file) => fittedDisplay(file, openings));
      try {
        expect(openings.size).toBe(0);
        await Promise.resolve();
        for (const display of displays) display.shop.position.y = 22.6;
        uRoomCount.value = 7;
        for (const reveal of openings) reveal();
        expect(uRoomCount.value).toBe(18);
        const hidden = ({ x, z }: ReturnType<typeof frontPoint>) => {
          for (let i = 7; i < uRoomCount.value; i++) {
            const frame = uRooms.value[i], size = uRoomSize.value[i];
            const a = x - frame.x, b = z - frame.y, depth = a * frame.z + b * frame.w;
            if (depth < 0.44 && depth > -size.w && Math.abs(a * frame.w - b * frame.z) < size.x) return true;
          }
          return false;
        };
        for (const { walls } of layensSites) {
          for (const face of walls) {
            for (const u of [-face.half, 0, face.half]) expect(hidden(front(face, u, -0.02))).toBe(true);
          }
        }
        for (const p of [front(deBlick, deBlick.door, 0), front(deBlickSide, -2.942, 0),
          front(postKruidvat, postKruidvat.door, -3.84), front(postSide, postKruidvat.side, 0)])
          expect(hidden(p)).toBe(true);
        for (const p of [front(harvestClub, 1, -2.511), front(moochie, 1.5, -2.401),
          front(styleTime, 3.581, 0), front(moochie, 4.289, 0)]) expect(hidden(p)).toBe(false);
      } finally {
        for (const display of displays) display.dispose();
      }
      expect(openings.size).toBe(0);
    }
  } finally {
    loader.mockRestore();
    uRoomCount.value = old;
  }
});

it('walks both corners, reaches the doors past the fixtures and returns after crossing Jodenstraat', () => {
  const nav = playableGrid();
  function walk(route: ReturnType<typeof front>[]) {
    for (const [i, p] of route.entries()) {
      expect(nav.positionOpen(p)).toBe(true);
      if (i) expect(clearPath(nav, route[i - 1], p, 0.04)).toBe(true);
    }
  }
  walk([
    front(styleTime, 5.971, 5.189), front(styleTime, 2.141, 4.729), front(styleTime, 0.129, 4.921),
    front(styleTime, 0.016, 5.119), front(harvestClub, 5.918, 4.622), front(harvestClub, 3.804, 4.295),
    front(harvestClub, 0.378, 4.011), front(harvestClub, -3.618, 4.731), front(harvestClub, -4.418, 5.198),
    front(harvestClub, -8.437, 5.628), front(harvestClub, -11.831, 6.682), front(harvestSquare, 8.893, 6.929),
    front(harvestSquare, 5.853, 6.492), front(harvestSquare, 1.321, 5.889), front(harvestSquare, 0.087, 6.113),
    front(harvestSquare, -3.247, 5.471), front(harvestSquare, -7.634, 4.694), front(harvestSquare, -4.743, 1.665),
    front(harvestSquare, -0.021, 1.639), front(harvestSquare, 2.769, 1.612), front(harvestSquare, 5.716, 1.725),
    front(harvestClub, -4.71, 1.632), front(harvestClub, -0.089, 1.788), front(harvestClub, 4.954, 1.693),
    front(styleTime, -0.918, 1.705), front(harvestClub, 1.241, 2.411), front(harvestClub, -5.721, 2.956),
    front(harvestClub, -8.311, 2.324), front(immoEntry, -0.167, 8.118), front(immoDirk, -5.744, 5.424),
    front(immoDirk, -0.629, 4.64), front(immoDirk, 3.416, 3.966), front(immoEntry, -0.274, 4.265),
    front(immoEntry, -0.429, 2.149), front(immoGve, -3.459, 1.731), front(immoGve, -3.091, 5.884),
    front(immoGve, -1.228, 7.284), front(immoGve, -0.192, 4.118), front(immoGve, 1.385, 4.976),
    front(moochie, -3.744, 5.306), front(moochie, -0.178, 5.086), front(moochie, 0.117, 5.916),
    front(moochie, 3.611, 4.873), front(moochie, 6.292, 5.114), front(moochie, 7.465, 3.572),
    front(moochie, 4.294, 1.901), front(moochie, 1.915, 1.959), front(moochie, -0.206, 1.973),
    front(moochie, -0.343, 1.615), front(moochie, -2.616, 1.721), front(immoGve, 0.123, 1.635),
    front(immoGve, -3.719, 1.652),
    { x: -16.92, z: -41.866 }, { x: -0.797, z: -62.41 }, { x: 10.414, z: -55.833 },
    { x: 28.232, z: -41.993 }, { x: 32.641, z: -36.689 }, { x: 63.937, z: -65.27 },
    { x: 76.22, z: -68.017 },
  ]);
  walk([{ x: -16.92, z: -41.866 }, front(immoEntry, -0.167, 8.118), front(harvestSquare, 1.321, 5.889)]);
  walk([front(harvestSquare, harvestClub.door, 1.687), front(harvestSquare, harvestClub.door, 0.126)]);
  walk([front(moochie, moochie.door, 1.682), front(moochie, moochie.door, 0.717)]);
  for (const { walls } of layensSites) {
    for (const site of walls) {
      for (let k = 0; k <= 25; k++) {
        const d = 1.17 + k * 0.03;
        walk([front(site, -site.half, d), front(site, site.half, d)]);
      }
    }
  }
  for (const p of [front(harvestSquare, harvestClub.door, -0.624), front(harvestSquare, 0, 0.03),
    front(harvestClub, -1.535, 0.291), front(styleTime, -1.133, 0.032), front(immoDirk, 0, 0),
    front(immoEntry, 0, 0.06), front(moochie, moochie.door, -0.083), front(moochie, moochie.flat, -0.15),
    front(moochie, moochie.board, 0.603), front(moochie, moochie.bin, 0.378)])
    expect(nav.positionOpen(p)).toBe(false);
});
