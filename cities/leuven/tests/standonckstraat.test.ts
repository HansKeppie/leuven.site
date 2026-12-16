import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import {
  frontPoint as front, hermansLocal, ristoranteRossi as r, thomasStapleton as p,
} from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender, type BlenderSpec } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = (file: string) => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('locates both addresses on the south side and reserves the entire off-centre pub wall', async () => {
  const two = hermansLocal(r)(toX(4.700869475799913), toZ(50.87741879825662));
  const four = hermansLocal(p)(toX(4.701024060842216), toZ(50.87737781703424));
  expect(two.u).toBeCloseTo(-0.06, 3);
  expect(two.v).toBeCloseTo(-5.287, 3);
  expect(four.u).toBeCloseTo(1.344, 3);
  expect(four.v).toBeCloseTo(-8.5, 3);
  for (const [site, u, d, x, z] of [
    [r, r.right, 0, 22.9375, 258.875], [r, r.left, 0, 31.0625, 260.5625],
    [p, 9.28, -1.42, 31.0625, 260.5625], [p, p.right, 0, 31.3125, 259.1875],
    [p, p.left, 0, 46, 263.125],
  ] as const) {
    const pt = front(site, u, d);
    expect(Math.hypot(pt.x - x, pt.z - z)).toBeLessThan(0.038);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    const street = shops.filter(([, name]) => name === 'Standonckstraat');
    expect(street).toHaveLength(2);
    expect(street).toContainEqual(['Ristorante Rossi', 'Standonckstraat', 'restaurant', r.x, r.z, r.yaw, r.right - r.left]);
    expect(street).toContainEqual(['Thomas Stapleton', 'Standonckstraat', 'pub', p.x, p.z, p.yaw, p.right - p.left]);
    for (const site of [r, p]) {
      for (let u = site.left; u <= site.right; u += 0.411) {
        const pt = front(site, u, 0.092);
        expect(hasDisplay(pt.x, pt.z)).toBe(true);
      }
    }
    for (const pt of [front(r, r.door, 1.33), front(p, p.door, 1.28), front(p, p.left - 1.44, 0)])
      expect(hasDisplay(pt.x, pt.z)).toBe(false);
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

it('keeps the common stair separate from Rossi and lines up the two rows of five upper lights', async () => {
  const hit = await inspect(r.file, {
    metres: [8.314, 12.845, 3.975], tolerance: 0.016,
    parts: {
      Rossi_Brick: 1, Rossi_Glass: 1, Rossi_ShopGlass: 1, Rossi_Join: 1,
      Rossi_Canopy: 1, Rossi_Dining: 1, Rossi_Door: 1,
    },
  });
  for (const u of [-3.415, r.door]) expect(hit(u, 1.661).distance).toBeCloseTo(3.178, 2);
  expect(hit(r.door, 2.553).object.name).toBe('Rossi_Canopy');
  expect(hit(0.173, 3.257).distance).toBeCloseTo(2.447, 2);
  for (const u of [-1.714, 2.198]) expect(hit(u, 1.889).object.name).toBe('Rossi_ShopGlass');
  for (const u of [-3.187, -1.583, 0.021, 1.625, 3.229])
    for (const y of [5.144, 8.371]) expect(hit(u + 0.32, y).object.name).toBe('Rossi_Glass');
});

it('fits the shuttered house, blade sign, double door, pub lettering and side badge to number 4', async () => {
  const hit = await inspect(p.file, {
    metres: [15.437, 12.807, 4.78], tolerance: 0.016,
    parts: {
      Stapleton_Brick: 1, Stapleton_Gable: 1, Stapleton_Shutters: 1, Stapleton_Entry: 1,
      Stapleton_Saloon: 1, Stapleton_Glass: 1, Stapleton_Lamps: 1, Stapleton_Parasol: 1, Stapleton_Return: 1,
    },
  });
  for (const u of [-4.399, -1.593, 1.203]) {
    expect(hit(u + 1.02, 1.366, 0.301).object.name).toBe('Stapleton_Shutters');
    expect(hit(u + 0.312, 1.966).object.name).toBe('Stapleton_Glass');
  }
  expect(hit(1.42, 7.931).object.name).toBe('Stapleton_Glass');
  expect(hit(p.door, 1.517).distance).toBeCloseTo(2.844, 2);
  expect(hit(p.door, 1, 1.04, 0, -1, 0).object.name).toBe('Stapleton_Entry');
  expect(hit(-0.213, 2.952).distance).toBeCloseTo(1.835, 2);
  for (const u of [-5.334, 2.279]) expect(hit(u, 1.547).object.name).toBe('Stapleton_Parasol');
  expect(hit(7.046, 2.935).object.name).toBe('Stapleton_Saloon');
  expect(hit(6.218, 1.152).distance).toBeCloseTo(2.662, 2);
  expect(hit(11.238, 3.893, -0.797, -1, 0, 0).object.name).toBe('Stapleton_Return');
});

it('hides the old walls only after the two exteriors have loaded', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const [restaurant, pub] = await Promise.all([model(r.file), model(p.file)]);
  const loader = vi.spyOn(assets, 'modelFile').mockResolvedValueOnce(restaurant).mockResolvedValueOnce(pub);
  const openings = new Set<() => void>();
  const displays = [r, p].map(({ file }) => fittedDisplay(file, openings));
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    for (const display of displays) display.shop.position.y = 32.4;
    uRoomCount.value = 0;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(2);
    const hidden = ({ x, z }: ReturnType<typeof front>) => {
      for (let i = 0; i < uRoomCount.value; i++) {
        const a = uRooms.value[i], b = uRoomSize.value[i];
        const u = (x - a.x) * a.w - (z - a.y) * a.z;
        const d = (x - a.x) * a.z + (z - a.y) * a.w;
        if (d < 0.44 && d > -b.w && Math.abs(u) < b.x) return true;
      }
      return false;
    };
    for (const site of [r, p]) {
      for (const u of [site.left, 0, site.right]) {
        expect(hidden(front(site, u, -0.02))).toBe(true);
        // The two cuts overlap behind the projecting return.
        const depth = site === p && u === p.right ? -4.944 : -3.523;
        expect(hidden(front(site, u, depth))).toBe(false);
      }
    }
    expect(hidden(front(r, r.right + 0.368, 0))).toBe(false);
    expect(hidden(front(p, p.left - 0.354, 0))).toBe(false);
  } finally {
    for (const display of displays) display.dispose();
    loader.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('walks both directions, around the projecting wall and up the ramp without passing through the doors', () => {
  const nav = playableGrid();
  function walk(route: ReturnType<typeof front>[]) {
    for (const [i, pt] of route.entries()) {
      expect(nav.positionOpen(pt)).toBe(true);
      if (i) expect(clearPath(nav, route[i - 1], pt, 0.035)).toBe(true);
    }
  }
  walk([
    front(r, 12.12, 3.719), front(r, 7.847, 4.294), front(r, 4.415, 4.486),
    front(r, 2.32, 5.132), front(r, 0.075, 5.359), front(r, -0.385, 5.394),
    front(r, -2.681, 4.632), front(r, -4.693, 4.538), front(p, 6.82, 3.72),
    front(p, 4.483, 4.316), front(p, 3.71, 4.18), front(p, 0.11, 4.128),
    front(p, -0.88, 4.415), front(p, -4.184, 4.361), front(p, -8.194, 3.773),
    front(p, -11.225, 3.394), front(p, -6.241, 2.035), front(p, -1.492, 2.136),
    front(p, 3.71, 2.262), front(p, 5.794, 2.235), front(p, 8.618, 2.148),
    front(r, -5.658, 3.72), front(r, -2.796, 2.029), front(r, 0.075, 2.016),
    front(r, 2.277, 2.181), front(r, 8.199, 3.009),
  ]);
  walk([front(r, r.door, 2.016), front(r, r.door, 0.747)]);
  walk([front(p, p.door, 2.262), front(p, p.door, 1.016)]);
  walk([front(p, p.sideDoor, 2.235), front(p, p.sideDoor, 1.016)]);
  for (let k = 0; k < 25; k++) {
    const d = 1.17 + k * 0.04;
    walk([front(r, r.left + 0.652, d), front(r, r.right, d)]);
    walk([front(p, p.left, d), front(p, p.right, d)]);
  }
  for (const pt of [front(r, r.door, 0), front(r, -3.415, 0), front(p, 9.323, -0.783),
    front(p, p.door, 0.381), front(p, p.sideDoor, 0.274), front(p, -5.334, 0.566), front(p, 2.279, 0.566)])
    expect(nav.positionOpen(pt)).toBe(false);
});
