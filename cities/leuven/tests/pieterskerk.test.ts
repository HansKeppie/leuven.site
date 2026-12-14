import { readFileSync } from 'node:fs';
import { Box3, DoubleSide, Raycaster, Vector3, type Mesh, type Material } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it } from 'vitest';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { clearPath } from '../../../shared/game.ts';
import { portal, portalPoint as point, portalHeight } from '../../../shared/pieterskerk.ts';
import { playableGrid } from './playableGrid.ts';
import { checkBlender } from './checkBlender.ts';

const nav = playableGrid();
it('reaches either door from Grote Markt, stops at the wood and cannot cross either stone screen', () => {
  for (const sign of [-1, 1]) {
    for (const margin of [-0.32, 0, 0.32]) {
      const u = sign * 1.04 + margin;
      const street = point(u, 29),
        door = point(u, 1.42);
      expect(clearPath(nav, street, door) && clearPath(nav, door, street)).toBe(true);
      expect(nav.positionOpen(point(u, 0.78))).toBe(false);
    }
    for (let d = 1.5; d < 6; d += 0.25) expect(nav.positionOpen(point(sign * 2.88, d))).toBe(false);
    expect(nav.positionOpen(point(sign * 5.08, 1.34))).toBe(false);
  }
  expect(clearPath(nav, point(-4, 6.65), point(4, 6.65))).toBe(true);
  expect(nav.positionOpen(point(0, 1.09))).toBe(false);
  expect(portalHeight(0, 0)).toBeUndefined();
});

async function model() {
  const data = readFileSync('cities/leuven/static/game/Pietersportaal.glb');
  return (await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, '')).scene;
}

it('sets the clock above the six lights and the bronze figure on the western buttress', async () => {
  const scene = await model();
  checkBlender(scene, {
    metres: [12.554, 36.915, 8.13],
    tolerance: 0.012,
    parts: {
      Zuidportaal: 1,
      Maaswerkglas: 1,
      Uurwerk: 1,
      Meester_Jan: 1,
      Eiken_deuren: 1,
      Dorpels: 1,
    },
  });
  const bounds = (name: string) => new Box3().setFromObject(scene.getObjectByName(name)!);
  const clock = bounds('Uurwerk');
  expect(clock.min.y).toBeGreaterThan(bounds('Maaswerkglas').max.y + 5);
  expect(clock.getSize(new Vector3()).x).toBeCloseTo(3.96);
  expect(bounds('Meester_Jan').max.x).toBeLessThan(clock.min.x);
  expect(bounds('Eiken_deuren').max.z).toBeLessThan(0.88);
});

it.runIf(tilesCity() === 'leuven')(
  'matches the sloping paving and both sill tops with a continuous walking surface',
  async () => {
    const floor = readStreetGround(tilesDir());
    const steps = (await model()).getObjectByName('Dorpels') as Mesh;
    (steps.material as Material).side = DoubleSide;
    steps.position.set(portal.x, portal.y, portal.z);
    steps.rotation.y = portal.yaw;
    steps.updateMatrixWorld(true);
    const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
    for (const u of [-1.81, -1.04, 0, 1.04, 1.81]) {
      let prev = 0;
      for (let i = 0; i <= 105; i++) {
        const d = 6.22 - i * 0.05;
        const { x, z } = point(u, d);
        const y = floor(x, z);
        if (i) expect(Math.abs(y - prev)).toBeLessThan(0.024);
        prev = y;
        if (d > 6.1) continue;
        ray.ray.origin.set(x, 28, z);
        const hit = ray.intersectObject(steps)[0];
        // The collision slope blends the two short risers over 32 cm.
        const blending = (d > 1.64 && d <= 1.96) || (d > 1.22 && d <= 1.54);
        expect(Math.abs(y - hit.point.y), JSON.stringify({ u, d, y })).toBeLessThan(blending ? 0.059 : 0.009);
      }
    }
  },
);
