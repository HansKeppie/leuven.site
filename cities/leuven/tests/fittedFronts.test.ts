import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { localQuay } from '../../../shared/vaartkom.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import {
  brasserie,
  buurthuis,
  crelanDD,
  deVaart,
  filosofia,
  mediterranee,
  fittedFrontFixtures,
  fittedFronts,
  frontPoint,
  frituur,
  goedhuys,
  lagratcia,
  layensSites,
  loempia,
  minnepoort,
  minnepoortSteps,
  seinhuis,
  seinhuisSteps,
  voltaire,
  wiering,
  wok,
} from '../../../shared/fittedFronts.ts';
import { playableGrid } from './playableGrid.ts';
import { checkBlender } from './checkBlender.ts';

const dir = 'cities/leuven/static/game/';
const shops = JSON.parse(readFileSync(dir + 'windows.json', 'utf8')) as [
  string,
  string,
  string,
  number,
  number,
  number,
  number,
][];
it('has one original window per fitted model, preserving the bearing outside resurveyed sites', () => {
  for (const site of fittedFronts) {
    // Number 8 was pinned on the corner office and 72C on the party wall.
    // Check corrected bearings in the separate street tests.
    const correction = [loempia, filosofia, mediterranee].find((s) => s === site) ?? layensSites.find(({ walls }) => walls[0] === site);
    const [sx, sz] = correction?.pin ?? [site.x, site.z];
    const spans = shops.filter(([, , , x, z]) => x === sx && z === sz);
    expect(spans).toHaveLength(1);
    // The curved entrance at 13B originally followed one chord. The
    // building follows the footway, checked separately in wouters.test.
    if (site === crelanDD) expect(spans[0].slice(5)).toEqual([-1.0281, 2.71]);
    else if (site === mediterranee) expect(spans[0].slice(5)).toEqual([0.8783, 4.87]);
    else if (site === filosofia) expect(spans[0].slice(5)).toEqual([-2.9982, 5.84]);
    else if (site === loempia) expect(spans[0].slice(5)).toEqual([2.0885, 8.35]);
    else if (!correction) expect(spans[0][5]).toBe(site.yaw);
  }
});

async function study(file: string, prefix: string, metres: [number, number, number], parts: string[]) {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');
  checkBlender(scene, {
    metres,
    tolerance: 0.02,
    parts: Object.fromEntries(parts.map((kind) => [prefix + '_' + kind, 1])),
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = material;
  });
  const bounds = (name: string) => new Box3().setFromObject(scene.getObjectByName(prefix + '_' + name)!);
  const ray = (u: number, y: number, d = 3) =>
    new Raycaster(new Vector3(u, y, d), new Vector3(0, 0, -1)).intersectObject(scene)[0];
  return { bounds, ray, scene };
}
it('covers the Naamsesteenweg wall, with a glazed door under dormer four and its terrace to the left', async () => {
  const { bounds, ray } = await study(
    brasserie.file,
    'Brasserie',
    [17.61, 10.31, 13.07],
    ['Lime', 'Base', 'Stone', 'Joinery', 'Tile', 'Glass', '500', 'Terrace', 'Screen'],
  );
  const tile = bounds('Tile');
  expect(tile.min.x).toBeCloseTo(brasserie.left, 2);
  expect(tile.max.x).toBeCloseTo(brasserie.right, 2);
  expect(tile.min.y + 48.507).toBeGreaterThan(52.75);
  expect(bounds('Lime').max.y).toBeGreaterThan(tile.max.y);
  for (const u of [-6.19, -3.58, -0.86, 2.03, 7.27]) expect(ray(u + 0.2, 5.64).object.name).toBe('Brasserie_Glass');
  expect(ray(2.23, 0.73).object.name).toBe('Brasserie_Glass');
  expect(ray(4.86, 0.56).object.name).toBe('Brasserie_Base');
  expect(bounds('Terrace').max.x).toBeLessThan(1.02);
  expect(bounds('Screen').max.x).toBeLessThan(1.02);
});
it('keeps the steps clear while the screen and all four tubs block passage', () => {
  const nav = playableGrid();
  const at = (u: number, d: number) => frontPoint(brasserie, u, d);
  for (let d = 2.61; d < 4.2; d += 0.05) expect(clearPath(nav, at(-10, d), at(11, d))).toBe(true);
  for (let u = 1.6; u < 2.5; u += 0.05) expect(clearPath(nav, at(u, 4), at(u, 1.19))).toBe(true);
  for (let u = -7.5; u < 0.78; u += 0.05) expect(nav.positionOpen(at(u, 1.56))).toBe(false);
  for (const u of [-7.14, -4.72, -2.36, -0.04]) expect(nav.positionOpen(at(u, 2.3))).toBe(false);
});

it('turns the Minnepoort entrance onto the long side and aligns its doors with the steps', async () => {
  const { bounds, ray, scene } = await study(
    minnepoort.file,
    'Minnepoort',
    [20.48, 24.13, 38.45],
    [
      'Ashlar',
      'Coping',
      'Masks',
      'Mullions',
      'WestGlass',
      'Brick',
      'Glass',
      'Sign',
      'Frames',
      'Rail',
      'Garden',
      'Flight',
    ],
  );
  expect(bounds('Masks').min.x).toBeLessThan(minnepoort.left);
  expect(bounds('Masks').max.x).toBeGreaterThan(minnepoort.right);
  expect(bounds('Masks').max.y).toBeGreaterThan(bounds('Coping').min.y);
  for (const height of [4.622, 8.232, 10.97, 14.416])
    expect(ray(-3.59, height).object.name).toBe('Minnepoort_WestGlass');
  expect(ray(-3.59, 1.52).object.name).toBe('Minnepoort_Ashlar');
  expect(bounds('Brick').max.z - bounds('Brick').min.z).toBeCloseTo(37.055, 2);
  expect(bounds('Sign').min.x).toBeGreaterThan(minnepoort.right);
  for (let k = 0; k < 6; k++) {
    const origin = new Vector3(12, 3.8, -minnepoort.door + (k - 2.5) * 0.803);
    const hit = new Raycaster(origin, new Vector3(-1, 0, 0)).intersectObject(scene)[0];
    expect(hit.object.name).toBe('Minnepoort_Glass');
  }
  for (let k = 0; k < 12; k++) {
    const u = minnepoort.right + 1.82 + k * 0.3,
      d = -minnepoort.door;
    const point = frontPoint(minnepoort, u, d);
    const hit = new Raycaster(new Vector3(u, 3, d), new Vector3(0, -1, 0)).intersectObject(scene)[0];
    expect(hit.object.name).toBe('Minnepoort_Flight');
    expect(minnepoortSteps(point.x, point.z)).toBeCloseTo(minnepoort.base + hit.point.y, 2);
  }
});
it('keeps the mural pavement, stair centre and approach from Dirk Boutslaan clear', () => {
  const nav = playableGrid();
  const at = (u: number, d: number) => frontPoint(minnepoort, u, d);
  for (let d = 2; d <= 3.35; d += 0.05) expect(clearPath(nav, at(-11, d), at(13, d))).toBe(true);
  for (let u = 10.4; u <= 12; u += 0.05) expect(clearPath(nav, at(u, 4), at(u, -14))).toBe(true);
  for (let w = -1.9; w <= 1.9; w += 0.1)
    expect(clearPath(nav, at(12, w - minnepoort.door), at(5.83, w - minnepoort.door))).toBe(true);
  for (let u = 5; u < 9.9; u += 0.1) for (const d of [-3.554, -9.086]) expect(nav.positionOpen(at(u, d))).toBe(false);
  const outside = at(10.24, -minnepoort.door);
  expect(minnepoortSteps(outside.x, outside.z)).toBeUndefined();
});

it('leaves a white left panel, off-centre step, glazed return and one roof at Tervuursepoort', async () => {
  const { bounds, ray, scene } = await study(
    frituur.file,
    'Tervuursepoort',
    [8.81, 3.4, 4.46],
    ['Panels', 'Step', 'Trim', 'Screen', 'Counter', 'Sign'],
  );
  expect(ray(-2.8, 1.43).object.name).toBe('Tervuursepoort_Panels');
  for (const u of [-0.94, 0.59, 3.18]) expect(ray(u, 1.43).object.name).toBe('Tervuursepoort_Screen');
  expect(ray(2.28, 1.43).object.name).toBe('Tervuursepoort_Panels');
  const end = new Raycaster(new Vector3(6, 1.37, -1.34), new Vector3(-1, 0, 0)).intersectObject(scene)[0];
  expect(end.object.name).toBe('Tervuursepoort_Screen');
  const step = bounds('Step');
  expect(step.getCenter(new Vector3()).x).toBeCloseTo(0.59, 2);
  expect(step.max.z).toBeLessThan(0.45);
  const roof = bounds('Panels');
  expect(roof.max.y).toBeCloseTo(3.05, 2);
  expect(roof.min.x).toBeLessThan(frituur.left);
  expect(roof.max.x).toBeGreaterThan(frituur.right);
  expect(bounds('Sign').max.y).toBeLessThan(roof.max.y);
  const at = (u: number, d: number) => frontPoint(frituur, u, d);
  const nav = playableGrid();
  for (let d = 1.44; d <= 3.81; d += 0.05) expect(clearPath(nav, at(-6.3, d), at(6.6, d))).toBe(true);
  for (let u = 0.25; u <= 1.02; u += 0.05) expect(clearPath(nav, at(u, 2.1), at(u, 0.77))).toBe(true);
});
it('hides the old kiosk only after loading a replacement and releases its opening on departure', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const model = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(dir + frituur.file + '.glb')).buffer,
    '',
  );
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(model);
  const openings = new Set<() => void>();
  const { uRoomCount, uRoomSize, uRooms } = shopUniforms;
  const old = uRoomCount.value;
  try {
    const first = fittedDisplay(frituur.file, openings);
    first.dispose();
    await Promise.resolve();
    expect(openings.size).toBe(0);
    const visit = fittedDisplay(frituur.file, openings);
    expect(openings.size).toBe(0);
    await Promise.resolve();
    expect(openings.size).toBe(1);
    visit.shop.position.y = 41.163;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    expect(uRooms.value[old].x).toBe(frituur.x);
    expect(uRoomSize.value[old].x).toBeGreaterThan(frituur.right);
    expect(uRoomSize.value[old].z).toBeGreaterThan(45);
    expect(uRoomSize.value[old].w).toBeGreaterThan(frituur.depth);
    visit.dispose();
    expect(openings.size).toBe(0);
  } finally {
    load.mockRestore();
    uRoomCount.value = old;
  }
});

it('sets the pharmacy doors back inside the last arch of the Havenkant row', async () => {
  const { bounds, ray, scene } = await study(
    deVaart.file,
    'Vaart',
    [25.56, 17.82, 9.61],
    ['Brick', 'Roof', 'Tile', 'Glass', 'Limestone', 'Joinery', 'Arch', 'Gate', 'Screen', 'Cross', 'Led', 'Decals'],
  );
  expect(bounds('Brick').min.x).toBeCloseTo(deVaart.left, 2);
  expect(bounds('Brick').max.x).toBeCloseTo(deVaart.right, 2);
  expect(bounds('Tile').max.y + 18.65).toBeCloseTo(36.19, 2);
  const bays = [...Array.from({ length: 10 }, (_, i) => -19.45 + i * 2.1), deVaart.door];
  for (const [i, x] of bays.entries()) {
    const ground = i === 10 ? 'Screen' : [2, 6].includes(i) ? 'Gate' : 'Glass';
    expect(ray(x + 0.24, 1.71).object.name).toBe('Vaart_' + ground);
    expect(ray(x + 0.24, 4.43).object.name).toBe('Vaart_Brick');
    for (const y of [5.66, 9.24]) expect(ray(x + 0.24, y).object.name).toBe('Vaart_Glass');
  }
  for (const i of [1, 2, 4, 6, 8, 9]) expect(ray(bays[i] + 0.37, 13.43).object.name).toBe('Vaart_Glass');
  for (const i of [5, 7, 8, 9]) expect(ray(bays[i] + 0.28, 3.04).object.name).toBe('Vaart_Decals');
  expect(ray(deVaart.door, 3.79).object.name).toBe('Vaart_Arch');
  expect(ray(deVaart.door + 0.38, 1.67).point.z).toBeLessThan(0.21);
  expect(ray(deVaart.door + 1.53, 1.67).point.z).toBeGreaterThan(1.23);
  expect(bounds('Cross').min.y).toBeGreaterThan(3.8);
  for (const side of [-1, 1]) {
    const face = new Raycaster(new Vector3(3.94 + side * 2, 4.813, 2.113), new Vector3(-side, 0, 0));
    expect(face.intersectObject(scene)[0].object.name).toBe('Vaart_Led');
  }
  // The earlier mill ran through the arch. Leave room to see the west return.
  const haven = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'Haven.glb')).buffer, '');
  const west = frontPoint(deVaart, deVaart.right, 0);
  const mill = new Box3().setFromObject(haven.scene.getObjectByName('H_Mill')!);
  expect(localQuay(west.x, west.z).u - mill.max.x).toBeGreaterThan(2.5);
});

it('keeps both Havenkant approaches and the gate threshold clear of the plinth', () => {
  const nav = playableGrid();
  const at = (u: number, d: number) => frontPoint(deVaart, u, d);
  // The existing bench begins on the kerb side of this 1.50 m clear route.
  for (let i = 0; i <= 30; i++) {
    const d = 1.7 + 0.05 * i;
    expect(clearPath(nav, at(-21, d), at(7, d)), String(d)).toBe(true);
  }
  expect(nav.positionOpen(at(-6.87, 3.91))).toBe(false);
  for (let u = 1.61; u < 2.95; u += 0.05) expect(clearPath(nav, at(u, 5), at(u, 1.22)), String(u)).toBe(true);
  for (let u = -20.42; u < 0.52; u += 0.13) expect(nav.positionOpen(at(u, 1.09))).toBe(false);
  for (const x of [0.71, 3.85]) expect(nav.positionOpen(at(x, 1.17))).toBe(false);
});

it('recesses the six-panel Goedhuys gate between its letterboxes, below the ladder and four upper windows', async () => {
  const { bounds, ray, scene } = await study(
    goedhuys.file,
    'Goedhuys',
    [6.08, 12.16, 2.55],
    ['Brick', 'Glass', 'Joinery', 'Reveal', 'Gate', 'Boxes', 'Hood', 'Letters'],
  );
  const wall = bounds('Brick');
  expect(wall.min.x).toBeCloseTo(goedhuys.left, 2);
  expect(wall.max.x).toBeCloseTo(goedhuys.right, 2);
  expect(bounds('Joinery').max.y + 18.75).toBeGreaterThan(30.5);
  for (const x of [-1.52, 1.54]) {
    for (const y of [5.33, 9.79]) expect(ray(x, y).object.name).toBe('Goedhuys_Glass');
    expect(ray(x, 7.88).object.name).toBe('Goedhuys_Brick');
  }
  expect(ray(0.066, 3.603).object.name).toBe('Goedhuys_Letters');
  expect(bounds('Hood').min.y).toBeGreaterThan(3.3);
  const pier = ray(2.8, 1.93);
  expect(pier.object.name).toBe('Goedhuys_Reveal');
  for (let i = 0; i < 6; i++) {
    const x = -0.058 + (i - 2.5) * 0.811;
    for (const y of [0.48, 1.53]) {
      const door = ray(x, y);
      expect(door.object.name).toBe('Goedhuys_Gate');
      expect(pier.point.z - door.point.z).toBeCloseTo(1.38, 1);
    }
    expect(ray(x, 2.77).object.name).toBe('Goedhuys_Glass');
  }
  for (const side of [-1, 1]) {
    const depths = side === 1 ? [-0.567, -0.214, 0.139] : [-0.214];
    for (const d of depths)
      for (const y of [1.094, 1.382]) {
        const hit = new Raycaster(new Vector3(0, y, d), new Vector3(side, 0, 0)).intersectObject(scene)[0];
        expect(hit.object.name).toBe('Goedhuys_Boxes');
      }
  }
});

it('passes number 73 both ways and brings the player up to the closed gate between the two piers', () => {
  const nav = playableGrid();
  const at = (u: number, d: number) => frontPoint(goedhuys, u, d);
  for (let d = 1.5; d <= 3.11; d += 0.05) expect(clearPath(nav, at(-6, d), at(7, d)), String(d)).toBe(true);
  for (let u = -2.24; u < 2.22; u += 0.05) expect(clearPath(nav, at(u, 5), at(u, 1.04)), String(u)).toBe(true);
  for (const u of [-2.849, 2.803]) expect(nav.positionOpen(at(u, 0.49))).toBe(false);
  expect(nav.positionOpen(at(0, -0.8))).toBe(false);
});

it('wraps Café Buurthuis around both doors, with a sign between the front door and shutter one', async () => {
  const { bounds, ray, scene } = await study(
    buurthuis.file,
    'Buurthuis',
    [15.315, 10.495, 8.371],
    ['Plaster', 'Tile', 'Doors', 'Stone', 'Glass', 'Shutters', 'Sign', 'Tables'],
  );
  expect(buurthuis.right - buurthuis.left).toBeCloseTo(13.66, 2);
  const wall = bounds('Plaster');
  expect(wall.min.x).toBeLessThan(buurthuis.left);
  expect(wall.max.x).toBeGreaterThan(buurthuis.right);
  const roof = bounds('Tile');
  expect(roof.min.y).toBeLessThan(wall.max.y);
  expect(roof.min.y + 42.02).toBeGreaterThan(49.875);
  expect(roof.min.z).toBeCloseTo(-7.15, 2);
  expect(ray(-8.14, 1.4).object.name).toBe('Buurthuis_Doors');
  for (const u of [-9.09, -8.88]) expect(ray(u, 2.69).object.name).toBe('Buurthuis_Sign');
  expect(ray(-6.66, 1.83).object.name).toBe('Buurthuis_Sign');
  const west = (d: number) => new Raycaster(new Vector3(-12, 1.5, d), new Vector3(1, 0, 0)).intersectObject(scene)[0];
  expect(west(-1.42).object.name).toBe('Buurthuis_Doors');
  expect(west(-4.65).object.name).toBe('Buurthuis_Shutters');
  for (const u of [-5.01, -2.18, 0.65, 3.48]) expect(ray(u, 1.4).object.name).toBe('Buurthuis_Shutters');
  for (const u of [-6.74, -3.69, -0.64, 2.41]) {
    expect(ray(u, 6.71).object.name).toBe('Buurthuis_Shutters');
    expect(ray(u, 7.24).object.name).toBe('Buurthuis_Stone');
  }
  expect(ray(-0.49, 5.84).object.name).toBe('Buurthuis_Glass');
  expect(bounds('Tables').max.z).toBeLessThan(1.04);
});

it('keeps the continuous path outside all four table sets and both Buurthuis approaches clear', () => {
  const nav = playableGrid();
  const at = (u: number, d: number) => frontPoint(buurthuis, u, d);
  const terrace = fittedFrontFixtures().filter((p) => Math.hypot(p.x - buurthuis.x, p.z - buurthuis.z) < 10);
  expect(terrace).toHaveLength(12);
  for (const u of [-5.67, -2.94, -0.21, 2.52]) {
    for (const offset of [-0.682, 0, 0.682]) {
      const centre = at(u + offset, 0.692);
      expect(terrace).toContainEqual(expect.objectContaining(centre));
      expect(nav.positionOpen(centre)).toBe(false);
    }
  }
  for (let i = 0; i <= 30; i++) {
    const d = 2.1 + 0.05 * i;
    expect(clearPath(nav, at(-11.45, d), at(4.5, d)), String(d)).toBe(true);
  }
  for (let u = -8.48; u < -7.86; u += 0.05) expect(clearPath(nav, at(u, 3), at(u, 1.59))).toBe(true);
  for (let d = -1.75; d < -1.1; d += 0.05) expect(clearPath(nav, at(-11.45, d), at(-10.2, d))).toBe(true);
});

it('fits three projecting bays above Wok Dynasty and a single canopy at the centre entrance', async () => {
  const { bounds, ray } = await study(
    wok.file,
    'Wok',
    [19.545, 14.544, 3.986],
    [
      'Bands',
      'Brick',
      'Dining',
      'Doors',
      'Fascia',
      'Fittings',
      'Glass',
      'Joinery',
      'Led',
      'Menu',
      'Screen',
      'Stone',
      'Tile',
    ],
  );
  expect(bounds('Brick').min.x).toBeCloseTo(wok.left);
  expect(bounds('Brick').max.x).toBeCloseTo(wok.right);
  expect(bounds('Bands').max.y).toBeGreaterThan(bounds('Tile').min.y);
  expect(bounds('Tile').min.z).toBeLessThan(-1.86);
  for (const x of [-7.51, wok.door, 5.49]) {
    expect(ray(x, 1.53).object.name).toBe('Wok_Doors');
    expect(ray(x, 2.935).object.name).toBe(x === wok.door ? 'Wok_Fascia' : 'Wok_Doors');
    expect(ray(x, 4.48).object.name).toBe(x === wok.door ? 'Wok_Led' : 'Wok_Brick');
    for (const y of [5.933, 9.006]) {
      expect(ray(x, y).object.name).toBe('Wok_Glass');
      expect(ray(x, y + 0.264).object.name).toBe('Wok_Joinery');
    }
    const bay = x - 3.013;
    expect(ray(bay, 5.73).point.z).toBeCloseTo(0.91);
    for (const side of [-1, 1]) {
      expect(ray(bay + side * 0.948, 1.75).object.name).toBe('Wok_Screen');
      for (const y of [5.626, 8.843]) {
        const pane = ray(bay + side * 1.328, y);
        expect(pane.object.name).toBe('Wok_Glass');
        expect(pane.point.z).toBeCloseTo(0.599);
      }
    }
  }
  expect(ray(-3.68, 0.732).object.name).toBe('Wok_Menu');
  expect(bounds('Menu').max.z).toBeLessThan(2.04);
});

it('blocks the menu stand while keeping both approaches to Wok Dynasty and all three doorways clear', () => {
  const nav = playableGrid();
  const at = (u: number, d: number) => frontPoint(wok, u, d);
  const stand = fittedFrontFixtures().filter((p) => Math.hypot(p.x - wok.x, p.z - wok.z) < 8);
  expect(stand).toHaveLength(3);
  for (const u of [-4.02, -3.68, -3.34]) expect(nav.positionOpen(at(u, 1.66))).toBe(false);
  for (let i = 0; i <= 32; i++) {
    const d = 2.6 + 0.05 * i;
    expect(clearPath(nav, at(-13.6, d), at(7.61, d)), String(d)).toBe(true);
  }
  for (const x of [-7.51, wok.door, 5.49]) {
    for (let i = -10; i <= 10; i++) {
      const u = x + i * 0.05;
      expect(clearPath(nav, at(u, 3.5), at(u, 1.31)), String(u)).toBe(true);
    }
  }
});

it('locates the iron gate between the rental notice and three panes under the Wieringstraat oriel', async () => {
  const { bounds, ray } = await study(
    wiering.file,
    'Wiering',
    [8.79, 15.625, 2.308],
    ['Arcade', 'Limestone', 'Glass', 'Joinery', 'Oriel', 'Gate', 'Dormer', 'Decal'],
  );
  expect(bounds('Arcade').min.x).toBeCloseTo(wiering.left, 2);
  expect(bounds('Arcade').max.x).toBeCloseTo(wiering.right, 2);
  expect(ray(-2.968, 2.24).object.name).toBe('Wiering_Decal');
  expect(ray(wiering.door + 0.263, 1.96).point.z).toBeLessThan(-0.74);
  const treads = [0.09, 0.281, 0.455, 0.626].map((h) => ray(wiering.door + 0.26, h));
  for (const [i, step] of treads.entries()) {
    expect(step.object.name).toBe('Wiering_Gate');
    expect(step.point.z).toBeCloseTo(0.424 - i * 0.278, 2);
  }
  for (const u of [1.01, 2.145, 3.342]) expect(ray(u, 2.6).object.name).toBe('Wiering_Glass');
  for (const u of [1.395, 2.975]) expect(ray(u, 2.6).object.name).toBe('Wiering_Limestone');
  expect(ray(2.185, 1.782).object.name).toBe('Wiering_Decal');
  expect(ray(2.185, 6.43).point.z).toBeGreaterThan(ray(0.674, 6.43).point.z + 0.34);
  expect(bounds('Dormer').max.y).toBeGreaterThan(bounds('Arcade').max.y + 2.6);
  expect(ray(2.076, 13.62).object.name).toBe('Wiering_Glass');
});

it('keeps the Wieringstraat lane clear up to the steps and stops at the stone base', () => {
  const nav = playableGrid(),
    p = (u: number, d: number) => frontPoint(wiering, u, d);
  for (let d = 2.18; d <= 5.13; d += 0.04) expect(clearPath(nav, p(-10, d), p(8.82, d)), String(d)).toBe(true);
  for (let u = -4.15; u <= 4.3; u += 0.05) {
    expect(clearPath(nav, p(u, 5.15), p(u, 1.3)), String(u)).toBe(true);
    expect(nav.positionOpen(p(u, 0.462)), String(u)).toBe(false);
  }
});

it('sets the salon glazing and number 9 behind three brick arches and four levels of balcony rails', async () => {
  const { bounds, ray } = await study(
    lagratcia.file,
    'Lagratcia',
    [17.609, 16.914, 8.162],
    ['Arcade', 'Bronze', 'Display', 'Door', 'Facade', 'Glass', 'Paving', 'Poster', 'Rails', 'Screen', 'Sign', 'Slabs'],
  );
  expect(bounds('Arcade').min.x).toBeCloseTo(lagratcia.left);
  expect(bounds('Arcade').max.x).toBeCloseTo(lagratcia.right);
  expect(bounds('Glass').max.y).toBeLessThan(bounds('Slabs').max.y);
  for (const x of [-12.765, lagratcia.plinth, -1.445, 4.185])
    expect(ray(x, 1.53, 2).object.name).toBe('Lagratcia_Arcade');
  for (let i = 0; i < 6; i++) {
    const centre = -11.3525 + i * 2.825;
    for (let n = 0; n < 4; n++) {
      const y = 4.185 + n * 3.005;
      expect(ray(centre, y + 0.658).object.name).toBe('Lagratcia_Rails');
      expect(ray(centre, y + 1.39).object.name).toBe('Lagratcia_Glass');
    }
  }
  expect(ray(lagratcia.plinth, 0.581, 6).object.name).toBe('Lagratcia_Paving');
  expect(ray(lagratcia.plinth, 1.91, 6).object.name).toBe('Lagratcia_Bronze');
  expect(ray(-9.62, 1.53).object.name).toBe('Lagratcia_Poster');
  expect(ray(-10.95, 3.51).object.name).toBe('Lagratcia_Sign');
  expect(ray(-1.445, 3.433).object.name).toBe('Lagratcia_Rails');
  for (const u of [-6.3, -4.2, 2.5]) {
    const window = ray(u, 1.671);
    expect(window.object.name).toBe('Lagratcia_Screen');
    expect(window.point.z).toBeCloseTo(-2.972 - 0.199 * u, 2);
  }
  const entrance = ray(lagratcia.door, 1.531);
  expect(entrance.object.name).toBe('Lagratcia_Door');
  expect(entrance.point.z).toBeCloseTo(-3.087, 2);
});

it('passes the Mercator plinth and reaches the salon under the arcade without crossing glass or piers', () => {
  const nav = playableGrid();
  const at = (u: number, d: number) => frontPoint(lagratcia, u, d);
  for (const u of [-12.765, lagratcia.plinth, -1.445, 4.185]) expect(nav.positionOpen(at(u, 0.075))).toBe(false);
  expect(nav.positionOpen(at(lagratcia.plinth, 3.12))).toBe(false);
  for (let i = 0; i <= 28; i++) {
    const d = 0.85 + i * 0.05;
    expect(clearPath(nav, at(-11.45, d), at(9.29, d)), String(d)).toBe(true);
    expect(clearPath(nav, at(-9.57, d + 3.46), at(4.44, d + 3.46)), String(d)).toBe(true);
  }
  for (let i = -10; i <= 10; i++) {
    const u = lagratcia.door + i * 0.05;
    expect(clearPath(nav, at(u, 3.84), at(u, -2.16)), String(u)).toBe(true);
  }
  expect(clearPath(nav, at(lagratcia.door, -2.16), at(-3.81, -1.19))).toBe(true);
  const fixtures = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (let i = 0; i <= 286; i++) {
    const u = -11.2 + i * 0.05;
    expect(fixtures.positionOpen(at(u, -2.985 - 0.199 * u)), String(u)).toBe(false);
    expect(nav.positionOpen(at(u, -2.985 - 0.199 * u)), String(u)).toBe(false);
  }
});

it('reserves the whole arcade for one salon without suppressing the frontage round the corner', async () => {
  const { shopSites } = await import('../../../web/src/game/shopSites.ts');
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Mercatorpad').map(([name]) => name)).toEqual(['Lagratcia']);
    for (const u of [-12.77, -9.61, lagratcia.door, 4.18]) {
      const p = frontPoint(lagratcia, u, 0.04);
      expect(hasDisplay(p.x, p.z)).toBe(true);
    }
    const next = frontPoint(lagratcia, 7.02, -1.76);
    expect(hasDisplay(next.x, next.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('faces the Seinhuis door towards the station between the oriel and the narrow street wing', async () => {
  const { ray, scene, bounds } = await study(
    seinhuis.file,
    'Seinhuis',
    [13.5, 9.757, 25.142],
    ['Arch', 'Brick', 'Frames', 'Glass', 'Led', 'Lime', 'Planting', 'Screen', 'Sign', 'Stone', 'Tile', 'Zinc'],
  );
  expect(seinhuis.right - seinhuis.left).toBeCloseTo(4.52);
  for (const x of [-0.75, 0, 0.75]) {
    expect(ray(x, 1.81).object.name).toBe('Seinhuis_Screen');
    for (const y of [2.91, 5.21, 7.77]) expect(ray(x, y).object.name).toBe('Seinhuis_Glass');
  }
  expect(ray(-1.7, 5.18).object.name).toBe('Seinhuis_Sign');
  expect(bounds('Sign').max.z).toBeGreaterThan(1);
  const a = Math.SQRT1_2;
  const door = (u: number, y: number) => {
    const start = new Vector3(seinhuis.doorU + (u - 3) * a, y, seinhuis.doorD + (u + 3) * a);
    return new Raycaster(start, new Vector3(a, 0, -a)).intersectObject(scene)[0];
  };
  expect(door(0, 0.235).object.name).toBe('Seinhuis_Stone');
  expect(door(0, 1.778).distance).toBeCloseTo(3.35);
  expect(door(0, 2.994).object.name).toBe('Seinhuis_Glass');
  for (const x of [-0.56, 0.56]) expect(door(x, 2.994).object.name).toBe('Seinhuis_Arch');
  expect(door(0, 3.588).object.name).toBe('Seinhuis_Sign');
  for (const x of [-0.64, 0, 0.64]) expect(door(x, 4.62).object.name).toBe('Seinhuis_Glass');
  const bay = (z: number) =>
    new Raycaster(new Vector3(-10, 1.91, z), new Vector3(1, 0, 0)).intersectObject(scene)[0];
  for (const z of [-10.03, -9.04, -7.33]) expect(bay(z).object.name).toBe('Seinhuis_Glass');
  expect(bay(-10.03).point.x).toBeLessThan(bay(-9.04).point.x);
  expect(bay(-9.04).point.x).toBeLessThan(bay(-7.33).point.x);
});

it('keeps a walking strip on Sint-Lambertusstraat and a turn around the planting bed to the diagonal steps', () => {
  const nav = playableGrid();
  const p = (u: number, d: number) => frontPoint(seinhuis, u, d);
  for (let i = 0; i <= 30; i++) {
    const d = 2.15 + i * 0.05;
    expect(clearPath(nav, p(-11, d), p(8, d)), String(d)).toBe(true);
  }
  expect(clearPath(nav, p(-8.37, 2.7), p(-7.87, -1.81))).toBe(true);
  expect(clearPath(nav, p(-7.87, -1.81), seinhuisSteps(0, 3.98))).toBe(true);
  for (let i = -8; i <= 12; i++) {
    const u = i * 0.05;
    expect(clearPath(nav, seinhuisSteps(u, 4.16), seinhuisSteps(u, 1.88)), String(u)).toBe(true);
    expect(nav.positionOpen(seinhuisSteps(u, 0.6))).toBe(false);
  }
  expect(nav.positionOpen(p(-2.71, -0.935))).toBe(false);
  for (let i = 0; i <= 20; i++) expect(nav.positionOpen(p(-10.82 + i * 0.1, -1.032))).toBe(false);
  expect(nav.positionOpen(p(-7.1, -10.03))).toBe(false);
});

it('sets the Voltaire arch left of two frosted windows and keeps the Boardhouse portal separate', async () => {
  const { ray, scene, bounds } = await study(
    voltaire.file,
    'Voltaire',
    [26.62, 12.341, 20.107],
    ['Arch', 'Details', 'Frames', 'Glass', 'Letters', 'Post', 'Pots', 'Render', 'Zinc'],
  );
  expect(bounds('Render').max.x).toBeCloseTo(voltaire.right);
  expect(bounds('Render').min.y).toBeLessThan(-0.63);
  const end = (d: number, y: number) =>
    new Raycaster(new Vector3(-13, y, d), new Vector3(1, 0, 0)).intersectObject(scene)[0];
  expect(end(-8.432, 8.018).point.x).toBeCloseTo(voltaire.left);
  for (const z of [-8.432, -15.86]) {
    expect(end(z, 2.02).object.name).toBe('Voltaire_Glass');
    expect(end(z, 5.018).object.name).toBe('Voltaire_Glass');
  }
  expect(ray(voltaire.door, 0.061).object.name).toBe('Voltaire_Zinc');
  for (const y of [1.42, 2.77, 3.151]) expect(ray(voltaire.door, y).object.name).toBe('Voltaire_Arch');
  expect(ray(voltaire.door, 4.677).object.name).toBe('Voltaire_Glass');
  const letters = bounds('Letters');
  expect(letters.min.x).toBeCloseTo(voltaire.door, 0);
  expect(letters.min.y).toBeGreaterThan(bounds('Arch').max.y);
  expect(letters.max.y).toBeLessThan(4.44);
  for (const x of [-2.031, 1.176]) {
    expect(ray(x, 1.011).object.name).toBe('Voltaire_Details');
    expect(ray(x, 1.83).object.name).toBe('Voltaire_Glass');
    expect(ray(x, 4.677).object.name).toBe('Voltaire_Glass');
  }
  expect(ray(voltaire.portal, 3.775).object.name).toBe('Voltaire_Glass');
  expect(ray(voltaire.portal, 1.482).object.name).toBe('Voltaire_Frames');
});

it('leaves room to pass both avenue trees and turn into the Voltaire entrance between the tubs', () => {
  const nav = playableGrid();
  const p = (u: number, d: number) => frontPoint(voltaire, u, d);
  const fixtures = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const u of [-6.25, -4.044, 3.452, 5.617, 10.434, 12.52]) {
    expect(fixtures.positionOpen(p(u, 0.5))).toBe(false);
    expect(nav.positionOpen(p(u, 0.5))).toBe(false);
  }
  expect(fixtures.positionOpen(p(-3.684, 0.741))).toBe(false);
  expect(fixtures.positionOpen(p(voltaire.door, 0.569))).toBe(false);
  // Stay inside the trunks at 3.03 m and 3.13 m. The window run
  // between them also has room to step back from the kerb.
  for (const d of [2.35, 2.4, 2.45]) expect(clearPath(nav, p(-11, d), p(19.5, d))).toBe(true);
  for (let i = 0; i <= 16; i++) {
    const d = 2.35 + i * 0.05;
    expect(clearPath(nav, p(-4.8, d), p(8.2, d)), String(d)).toBe(true);
  }
  for (let i = -10; i <= 10; i++) {
    const u = voltaire.door + i * 0.05;
    expect(clearPath(nav, p(u, 2.45), p(u, 1.91)), String(u)).toBe(true);
  }
  expect(clearPath(nav, p(-9.79, 2.394), p(-9.81, -3.96))).toBe(true);
});
