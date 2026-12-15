import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { bakery, marketFronts, marketSpot as at } from '../../../shared/vismarkt.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const studio = 'Atelier der levende kunsten';
function point(name: string, u: number, d: number) {
  const { x, z, yaw } = marketFronts.get(name)!;
  return { x: x + u * Math.cos(yaw) + d * Math.sin(yaw), z: z - u * Math.sin(yaw) + d * Math.cos(yaw) };
}

it('keeps the six window lines solid and leaves the delivery lane and Busleidengang clear', () => {
  const nav = playableGrid();
  for (const [name, { width }] of marketFronts)
    for (let u = -width / 2; u <= width / 2; u += 0.1)
      expect(nav.positionOpen(point(name, u, 0.25)), [name, u].join(' ')).toBe(false);
  for (let d = 5.2; d <= 7.5; d += 0.12) expect(clearPath(nav, at(-63.5, d), at(10.65, d)), String(d)).toBe(true);
  // Pass the menu on the wall side and turn into the gap behind the terrace.
  for (let d = 2.43; d <= 2.61; d += 0.02) {
    expect(clearPath(nav, at(-44.35, 4.65), at(-44.35, d))).toBe(true);
    expect(clearPath(nav, at(-44.35, d), at(-40, d))).toBe(true);
  }
  for (const [u, d] of [
    [7.52, 0.64],
    [3.82, 0.94],
    [1.84, 1.3],
    [-5.94, 1.84],
    [-10.74, -2.62],
    [-29.97, 2.1],
    [-41.5, 4.59],
    [-56, 3.54],
  ])
    expect(clearPath(nav, at(u, 6), at(u, d)), String(u)).toBe(true);
});

it('fits two displays to the right of number 6 and opens the café and pop-up behind the old walls', async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'Vismarkt.glb')).buffer, '');
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = mat;
  });
  scene.rotation.y = bakery.yaw;
  scene.position.set(bakery.x, 0, bakery.z);
  scene.updateMatrixWorld(true);
  const ray = (name: string, ground: number) => (u: number, y: number) => {
    const { x, z } = point(name, u, 2.7),
      { yaw } = marketFronts.get(name)!;
    const hits = new Raycaster(
      new Vector3(x, ground + y, z),
      new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)),
      0,
      8,
    ).intersectObject(scene);
    return hits.map((h) => ({ part: h.object.name, d: 2.7 - h.distance }));
  };
  const jeweller = ray('Sofie Vanoosthuyse', 20.216),
    cafe = ray('De Optimist', 20.09),
    atelier = ray(studio, 19.936);
  expect(jeweller(-1.39, 1.58)[0].d).toBeCloseTo(-1.725, 2);
  for (const u of [0.193, 1.552]) expect(jeweller(u, 1.67)[0].part).toBe('Ramen');
  expect(jeweller(0.13, 12.41)[0].d).toBeCloseTo(0.414, 2);
  for (const u of [-1.242, 2.043]) expect(cafe(u, 1.74)[0].part).toBe('Ramen');
  expect(cafe(-4.109, 1.63)[0].d).toBeCloseTo(-4.071, 2);
  expect(cafe(5.185, 1.47)[0].d).toBeLessThan(-0.3);
  for (const k of [-1, 1]) {
    expect(atelier(k * 1.824, 1.865)[0].part).toBe('Ramen');
    expect(atelier(k * 0.495, 1.865)[0].d).toBeCloseTo(-1.904, 2);
    expect(atelier(k * 1.816, 7.337)[0].part).toBe('Ramen');
  }
  const dress = ray('Tiffany', 20.686),
    cake = ray('Zuut', 20.59),
    flowers = ray('Mirte', 20.531);
  for (const k of [-1, 1]) {
    expect(dress(k * 1.861, 1.5)[0].part).toBe('Ramen');
    expect(flowers(k * 1.813, 2.563)[0].d).toBeGreaterThan(2.5);
  }
  expect(dress(0, 14.07)[0].d).toBeGreaterThan(0.4);
  for (const u of [-1.81, 0]) expect(cake(u, 2.83)[0].d).toBeGreaterThan(0.7);
  expect(cake(1.81, 2.83)[0].d).toBeLessThan(0.64);
  for (const u of [-1.81, 0, 1.81]) expect(cake(u + 0.21, 10.36)[0].part).toBe('Ramen');
  mat.dispose();
});

it('reserves the full café frontage and replaces Queens in the live shop list', async () => {
  const { shopSites } = await import('../../../web/src/game/shopSites.ts');
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    const names = shops.filter(([, street]) => street === 'Vismarkt').map(([name]) => name);
    expect(names.sort()).toEqual([...marketFronts.keys()].sort());
    expect(names).toContain(studio);
    for (const [name, { width }] of marketFronts)
      for (const k of [-1, 0, 1]) {
        const { x, z } = point(name, (k * width) / 2, 0.14);
        expect(hasDisplay(x, z), name).toBe(true);
      }
  } finally {
    vi.unstubAllGlobals();
  }
});
