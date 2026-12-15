import { expect, it } from 'vitest';
import { Raycaster, Mesh, MeshBasicMaterial, DoubleSide, Vector3 } from 'three';
import { clearPath } from '../../../shared/game.ts';
import { apotheek, pharmacyPavement, pharmacyRoof } from '../../../shared/spaanseKroon.ts';
import { spanishCrown } from '../../../web/src/game/spaanseKroon.ts';
import { playableGrid } from './playableGrid.ts';

it('fits the glazed entrance on the splayed corner of Oudebaan and Spaanse-Lindelaan', () => {
  const parts = spanishCrown();
  expect(parts).toHaveLength(3);
  const [door, front, side] = parts;
  const edge = (f: typeof front, r: number) => f.point((r * f.width) / 2, 0);
  const near = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
  expect(door.width).toBeCloseTo(1.9, 2);
  expect(near(edge(door, -1), edge(side, 1))).toBeLessThan(0.001);
  expect(near(edge(door, 1), edge(front, -1))).toBeLessThan(0.001);
  door.glass.computeBoundingBox();
  expect(door.glass.boundingBox!.getSize(new Vector3()).x).toBeCloseTo(0.732);
  for (const part of parts) {
    for (const g of [part.body, part.glass]) {
      g.computeBoundingSphere();
      expect(Number.isFinite(g.boundingSphere!.radius)).toBe(true);
      expect(g.getAttribute('normal').count).toEqual(g.getAttribute('position').count);
    }
  }
});

it('keeps the stone corner solid and recovers the walking lane on both approaches', () => {
  const nav = playableGrid();
  const { avenue, entrance, side } = apotheek;
  for (let d = 1.6; d <= 3.2; d += 0.075) {
    const stops = [
      avenue.point(7, d),
      avenue.point(-7, d),
      entrance.point(0, d),
      side.point(8.5, d),
      side.point(-8, d),
    ];
    for (let j = 1; j < stops.length; j++) expect(clearPath(nav, stops[j - 1], stops[j])).toBe(true);
  }
  for (let u = -0.65; u <= 0.65; u += 0.05) {
    expect(clearPath(nav, entrance.point(u, 4), entrance.point(u, 0.86))).toBe(true);
    const p = entrance.point(u, 0.18);
    expect(pharmacyPavement(p.x, p.z)).toBe(false);
    expect(nav.positionOpen(p)).toBe(false);
  }
  for (const face of Object.values(apotheek)) {
    for (let u = -face.width / 2; u <= face.width / 2; u += 0.05) {
      const p = face.point(u, -0.08);
      expect(pharmacyPavement(p.x, p.z)).toBe(false);
    }
  }
});

it('follows the modelled slate slopes when flying past the pharmacy', () => {
  const front = spanishCrown()[1];
  const mesh = new Mesh(front.body, new MeshBasicMaterial({ side: DoubleSide }));
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
  for (const u of [-5, 1.14, 4.14]) {
    for (let d = 0; d < 9.78; d += 0.111) {
      const p = front.point(u, -d);
      ray.ray.origin.set(u, 15, -d);
      const y = ray.intersectObject(mesh, false)[0].point.y;
      expect(Math.abs(pharmacyRoof(p.x, p.z) - front.base - y)).toBeLessThan(0.025);
    }
  }
  expect(pharmacyRoof(apotheek.entrance.x + 4, apotheek.entrance.z)).toBe(-Infinity);
});
