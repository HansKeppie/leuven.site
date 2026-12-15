import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, ruimtevaart } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const at = (u: number, d: number) => frontPoint(ruimtevaart, u, d);

it('replaces three generic frontages without removing the adjoining house or introducing extra shop records', async () => {
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Valkerijgang')).toHaveLength(1);
    // Original wall details in dressing.json, from west to east.
    expect(hasDisplay(-206.77, -768.1)).toBe(false);
    expect(hasDisplay(-202.31, -770.13)).toBe(true);
    expect(hasDisplay(-198.99, -771.57)).toBe(true);
    expect(hasDisplay(-196.12, -772.82)).toBe(true);
    expect(hasDisplay(-193.21, -774.07)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('carries the white RuimteVaart board on the gate, beyond the stair window and side door', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(dir + ruimtevaart.file + '.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [10.34, 11.145, 3.76],
    tolerance: 0.02,
    parts: {
      Ruimte_Brick: 1,
      Ruimte_Courses: 1,
      Ruimte_Roof: 1,
      Ruimte_Tile: 1,
      Ruimte_Doors: 1,
      Ruimte_Panes: 1,
      Ruimte_Joinery: 1,
      Ruimte_Glass: 1,
      Ruimte_Gate: 1,
      Ruimte_Board: 1,
      Ruimte_Details: 1,
      Ruimte_Wires: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => {
    if (part instanceof Mesh) part.material = material;
  });
  const bounds = (name: string) => new Box3().setFromObject(scene.getObjectByName('Ruimte_' + name)!);
  const probe = (x: number, y: number) =>
    new Raycaster(new Vector3(x, y, 3), new Vector3(0, 0, -1)).intersectObject(scene)[0].object.name;
  expect(bounds('Brick').min.x).toBeCloseTo(ruimtevaart.left, 2);
  expect(bounds('Brick').max.x).toBeCloseTo(ruimtevaart.right, 2);
  expect(bounds('Roof').max.y).toBeLessThan(bounds('Tile').max.y);
  for (const x of [-4.65, -0.934]) {
    expect(probe(x, 1.58)).toBe('Ruimte_Doors');
    expect(probe(x, 5.51)).toBe('Ruimte_Brick');
  }
  for (const x of [0.461, 1.069]) {
    for (const y of [2.11, 4.21]) expect(probe(x, y)).toBe('Ruimte_Panes');
    for (const y of [2.82, 5.61]) expect(probe(x, y)).toBe('Ruimte_Glass');
  }
  for (const x of [ruimtevaart.gate - 0.61, ruimtevaart.gate + 0.61]) {
    for (const y of [0.42, 1.06, 2.77]) expect(probe(x, y)).toBe('Ruimte_Gate');
  }
  // The smaller white notice sits below the name on the same leaf.
  expect(probe(2.51, 1.37)).toBe('Ruimte_Board');
  expect(probe(2.545, 1.946)).toBe('Ruimte_Board');
  expect(probe(2.37, 5.41)).toBe('Ruimte_Brick');
  expect(probe(3.897, 5.41)).toBe('Ruimte_Glass');
  expect(bounds('Board').max.x).toBeLessThan(ruimtevaart.gate);
  material.dispose();
});

it('keeps Valkerijgang clear along the wall and up to both the green door and grey gate', () => {
  const nav = playableGrid();
  for (let d = 1.65; d <= 3.26; d += 0.05) expect(clearPath(nav, at(-7, d), at(9.4, d)), String(d)).toBe(true);
  for (const [centre, halfWidth] of [
    [-0.934, 0.385],
    [ruimtevaart.gate, 1.025],
  ]) {
    for (let x = centre - halfWidth; x < centre + halfWidth; x += 0.05)
      expect(clearPath(nav, at(x, 4.6), at(x, 1.21)), String(x)).toBe(true);
    expect(nav.positionOpen(at(centre, -0.31))).toBe(false);
  }
});
