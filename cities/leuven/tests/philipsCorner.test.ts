import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { clearPath } from '../../../shared/game.ts';
import { shop84 } from '../../../shared/hoegaard.ts';
import { philipsCorner } from '../../../web/src/game/philipsCorner.ts';
import { playableGrid } from './playableGrid.ts';

it('fits the corner shutter and the three single and one wider upstairs windows to number 84', () => {
  const { body, glass } = philipsCorner();
  const surface = new MeshBasicMaterial({ side: DoubleSide });
  const panels = new Mesh(body, surface);
  const glazing = new Mesh(glass, surface);
  const hit = (x: number, y: number) =>
    new Raycaster(new Vector3(x, y, 2), new Vector3(0, 0, -1)).intersectObjects([panels, glazing])[0];
  expect(hit(-4.52, 0.109).point.z).toBeCloseTo(0.54, 2);
  expect(hit(-1.43, 0.109).point.z).toBeLessThan(0.2);
  for (const u of [-4.1, -2.26, -0.43, 2.107, 3, 3.893]) expect(hit(u, 4.76).object.id).toBe(glazing.id);
  for (const u of [-3.22, -1.34, 0.9]) expect(hit(u, 4.76).object.id).toBe(panels.id);
  for (const u of [1.93, 2.41]) expect(hit(u, 1.22).object.id).toBe(glazing.id);
  const side = new Raycaster(new Vector3(-8, 1.5, -1.29), new Vector3(1, 0, 0)).intersectObject(panels)[0];
  expect(side.point.x).toBeLessThan(-shop84.width / 2 - 0.24);
  body.computeBoundingBox();
  const { min, max } = body.boundingBox!;
  expect(shop84.width).toBeCloseTo(10.74, 2);
  expect(max.x).toBeGreaterThan(shop84.width / 2);
  expect(min.x).toBeLessThan(-shop84.width / 2);
  expect(max.y).toBeCloseTo(shop84.peak, 2);
  expect(max.z).toBeLessThan(0.55);
  surface.dispose();
  body.dispose();
  glass.dispose();
});

it('keeps the through pavement between the shop and the corner pole open, with access to both doors', () => {
  const nav = playableGrid();
  const p = shop84.point;
  for (let d = 1.1; d <= 2.6; d += 0.05) expect(clearPath(nav, p(-8, d), p(6, d))).toBe(true);
  for (const door of [-4.52, 2.17]) expect(clearPath(nav, p(door, 2.45), p(door, 1.05))).toBe(true);
});
