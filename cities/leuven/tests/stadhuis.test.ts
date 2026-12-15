import { readFileSync } from 'node:fs';
import { Box3, Mesh, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it } from 'vitest';
import { clearPath } from '../../../shared/game.ts';
import { hallPoint, hall, spireApproach, westEnd } from '../../../shared/stadhuis.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

it('lets walkers turn from Grote Markt uphill around both towers but keeps the cellar solid', () => {
  const nav = playableGrid();
  for (const offset of [-0.5, 0, 0.5]) {
    const path = [
      [-10, -12],
      [-17, -12],
      [-20.8, -11],
      [-21.45, -7],
      [-21.45, 12],
    ].map(([u, v]) => hallPoint(u + offset, v));
    for (const [i, to] of path.slice(1).entries()) {
      expect(clearPath(nav, path[i], to) && clearPath(nav, to, path[i])).toBe(true);
    }
  }
  expect(clearPath(nav, hallPoint(-19.5, -9), hallPoint(-19.5, 9))).toBe(true);
  for (const z of westEnd.drums) expect(nav.positionOpen(hallPoint(-19.05, z))).toBe(false);
  for (const z of westEnd.centres) {
    expect(nav.positionOpen(hallPoint(-19.05, z))).toBe(true);
    expect(nav.positionOpen(hallPoint(-18.65, z))).toBe(false);
  }
});

it('centres both stone caps under the original lanterns and keeps all nine lights inside their surrounds', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Raadhuis.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [15.39, 25.684, 3.506],
    tolerance: 0.01,
    parts: { Kalkzandsteen: 1, Glasramen: 1, Kelder: 1 },
  });
  function vertices(name: string) {
    const part = scene.getObjectByName(name) as Mesh;
    const points = part.geometry.getAttribute('position');
    return Array.from({ length: points.count }, (_, i) =>
      new Vector3().fromBufferAttribute(points, i).applyMatrix4(part.matrixWorld),
    );
  }
  const stone = vertices('Kalkzandsteen');
  for (const z of [-5.86, 6.03]) {
    const cap = new Box3().setFromPoints(stone.filter((p) => Math.abs(p.y - 24.91) < 0.001 && Math.abs(p.x - z) < 2));
    const centre = cap.getCenter(new Vector3());
    expect(westEnd.x - centre.z).toBeCloseTo(-16.75);
    expect(centre.x).toBeCloseTo(z);
    expect(westEnd.base + centre.y).toBeCloseTo(52.26);
  }
  const glass = vertices('Glasramen');
  for (const z of westEnd.centres)
    for (const sill of westEnd.sills) {
      const light = new Box3().setFromPoints(
        glass.filter((p) => Math.abs(p.x - z) < 1 && p.y > sill && p.y < sill + 5),
      );
      expect(light.min.x).toBeCloseTo(z - 0.967);
      expect(light.max.x).toBeCloseTo(z + 0.967);
      expect(light.min.y).toBeCloseTo(sill + 0.27);
      expect(light.max.y).toBeCloseTo(sill + 4.85);
    }
});

it('keeps low flights over the Stadhuis finials clear without lifting the whole block', () => {
  for (const side of [-1, 1]) {
    const dx = side * Math.cos(hall.yaw);
    const dz = -side * Math.sin(hall.yaw);
    const tip = hallPoint(-16.8, 0.02);
    const path = (ahead: number, offset = 0) =>
      spireApproach(tip.x - ahead * dx - offset * dz, tip.z - ahead * dz + offset * dx, dx, dz);
    expect(path(0)).toBeCloseTo(78.6, 3);
    expect(path(0, 0.95)).toBeCloseTo(78.6, 3);
    expect(path(10)).toBeLessThan(75.5);
    expect(path(10)).toBeGreaterThan(path(20));
    expect(path(0, 13)).toBe(-Infinity);
    expect(path(80)).toBe(-Infinity);
  }
});
