import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { nosh, noshOpening, bagelBar, noshArrival, noshPlan } from '../../../shared/nosh.ts';
import { tilesDir } from '../../../server/src/core/load.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const at = bagelBar.at;
it('opens the mapped Nosh on Naamsestraat', () => {
  const windows = JSON.parse(readFileSync('cities/leuven/static/game/windows.json', 'utf8'));
  expect(windows.filter(([name]: string[]) => name === 'Nosh')).toEqual([
    ['Nosh', 'Naamsestraat', 'cafe', nosh.x, nosh.z, nosh.yaw, 8.8],
  ]);
});
it('walks down both sides of the pay booth and back to the street', () => {
  const grid = playableGrid(),
    p = { ...bagelBar.approach };
  const route = [
    bagelBar.entry,
    at(-1.966, -3.3),
    at(-1.966, -11.3),
    at(0.91, -11.3),
    at(1.995, -11.3),
    at(1.995, -4.954),
    at(-1.926, -4.954),
    at(-1.967, -2.628),
    bagelBar.entry,
  ];
  for (const q of [...route, bagelBar.approach]) {
    bagelBar.walk(grid, p, q.x - p.x, q.z - p.z);
    expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeLessThan(0.001);
    if (q !== bagelBar.approach) expect(noshArrival(q)).toBe(q);
  }
  for (const [x, z] of [
    [1, 0],
    [4.643, -2.124],
    [3.13, -6.9],
    [-3.859, -5.19],
    [0.68, -3.45],
    [0, -6.28],
    [1, -7.42],
    [-0.831, -13.1],
  ]) {
    const q = at(x, z);
    const { u, d } = bagelBar.local(q);
    expect(bagelBar.access(u, d)).toBe(false);
    expect(noshArrival(q)).toBeUndefined();
  }
});
it('leaves room for shoulders and shoes along both angled aisles and the blue doorway', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Nosh.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [13.358, 4.169, 17.016],
    tolerance: 0.005,
    parts: {
      Nosh_Front: 1, Nosh_Room: 1, Nosh_Led: 1, Nosh_ShopGlass: 1,
      Nosh_BagelBoard_Room: 1, Nosh_BagelSesame_Room: 1, Nosh_BagelPoppy_Room: 1,
      Nosh_BagelSesameLid_Room: 1, Nosh_BagelPoppyLid_Room: 1,
      Nosh_BagelCheese_Room: 1, Nosh_BagelAvocado_Room: 1, Nosh_BagelTomato_Room: 1,
      Nosh_BagelCucumber_Room: 1, Nosh_BagelWrapped_Room: 1,
    },
  });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = new MeshBasicMaterial({ side: DoubleSide });
  });
  for (const h of [0.267, 0.65, 1.203, 1.876, 2.117]) {
    for (const offset of [-0.267, 0, 0.267]) {
      const ray = (x: number, z: number, skew = 0) =>
        new Raycaster(new Vector3(x + offset - z * skew, h, z), new Vector3(skew, 0, -1).normalize()).intersectObject(
          scene,
        )[0].point.z;
      expect(ray(noshPlan.door, 1.6)).toBeLessThan(-2.01);
      for (const x of [-1.987, 1.996]) expect(ray(x, -4.951, noshPlan.skew)).toBeLessThan(-11.82);
    }
  }
});
it.skipIf(!existsSync(join(tilesDir(), 'g/0_0.bin.gz')))('keeps the tiles above the full slope', () => {
  const mesh = terrainMesh();
  const ground = (x: number, d: number) => {
    const point = at(x, d);
    return mesh(point.x, point.z)!;
  };
  const level = ground(0, 1) + noshPlan.floor;
  for (let i = 0; i < 32; i++)
    for (let j = -10; j <= 10; j++) expect(level - ground(j * 0.499, 0.41 - i * 0.512)).toBeGreaterThan(0.046);
  expect(level - ground(noshPlan.door, 0.49)).toBeLessThan(0.2);
});

it('cuts out the old building at both ends of the skewed passage without opening either neighbour', () => {
  const { x, z, yaw, width, depth } = noshOpening;
  const cut = (u: number, d: number) => {
    const p = at(u, d);
    const across = (p.x - x) * Math.cos(yaw) - (p.z - z) * Math.sin(yaw);
    const back = (p.x - x) * Math.sin(yaw) + (p.z - z) * Math.cos(yaw);
    return Math.abs(across) < width && back < 0.44 && back > -depth;
  };
  for (const z of [0, -5, -11, -15.86]) {
    for (const k of [-1, 1]) {
      expect(cut(k * 4.99, z)).toBe(true);
      expect(cut(k * 5.18, z)).toBe(false);
    }
  }
});
