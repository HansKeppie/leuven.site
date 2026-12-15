import { bx, bz, publicWay, carriageway, kerbs } from '../../../shared/bierbeekstraat.ts';
import { bayLines, centreKerbs } from '../../../shared/korbeekCentre.ts';
import { groundPainter } from './oudebaan.ts';
import type { Sections } from './codec.ts';

const white = 240,
  red = 241,
  stone = 242,
  gutter = 243,
  tactile = 244,
  bitumen = 245,
  concrete = 246;

// Local x follows the N3 toward Tienen. Lay all six zebras, both cycle
// crossings and the dropped kerbs on the same triangles as the road.
export function junctionGround(base: Sections, cx: number, cz: number) {
  const { paint, finish } = groundPainter(base, cx, cz, bx, bz);
  paint(publicWay, 28, concrete);
  paint(carriageway, 30, bitumen);
  // The eastern parking strip spans both road surfaces.
  for (const ring of bayLines)
    if (ring[0] >= centreKerbs[1][0]) paint(ring.map((v, i) => v - (i % 2 ? bz : bx)), 30, white);
  const a = Math.atan2(0.347, 0.938);
  const c = Math.cos(a),
    s = Math.sin(a);
  function stripe(x: number, z: number, angle: number, w: number, d: number, id = white) {
    const u = (Math.cos(angle) * w) / 2,
      v = (Math.sin(angle) * w) / 2,
      m = (-Math.sin(angle) * d) / 2,
      n = (Math.cos(angle) * d) / 2;
    paint(
      [x - u - m, z - v - n, x + u - m, z + v - n, x + u + m, z + v + n, x - u + m, z - v + n],
      id === stone || id === tactile ? 28 : 30,
      id,
    );
  }
  function n3(x: number, z: number, w: number, d: number, id = white) {
    stripe(6 + x * c - z * s, 24.6 + x * s + z * c, a, w, d, id);
  }
  // The concrete edging is flush at crossings. Leave the drain on
  // the carriageway side and keep the gaps free of kerb shadows.
  const landings = [
    [-11.2, 11.4],
    [-15.1, 22.7],
    [26.5, 25.4],
    [22.3, 36.1],
    [-1.8, 11.6],
    [10, 16.3],
    [5.1, 34.4],
    [13, 36.9],
    [3.4, 90.2],
    [9.6, 90.4],
    [1.3, 97.3],
    [1.5, 113.1],
  ];
  for (const edge of kerbs) {
    for (let i = 2; i < edge.length; i += 2) {
      const x = edge[i - 2],
        z = edge[i - 1],
        dx = edge[i] - x,
        dz = edge[i + 1] - z;
      const length = Math.hypot(dx, dz),
        count = Math.ceil(length / 0.98),
        angle = Math.atan2(dz, dx);
      stripe(x + dx / 2 - (dz * 0.11) / length, z + dz / 2 + (dx * 0.11) / length, angle, length + 0.06, 0.23, gutter);
      for (let j = 0; j < count; j++) {
        const u = x + (dx * (j + 0.5)) / count,
          v = z + (dz * (j + 0.5)) / count;
        const lowered = landings.some(([p, q]) => Math.hypot(u - p, v - q) < 2.05);
        stripe(
          u + (dz * 0.07) / length,
          v - (dx * 0.07) / length,
          angle,
          length / count - 0.035,
          0.17,
          lowered ? concrete : stone,
        );
      }
    }
  }
  // Red cycle lanes and interrupted white borders at the turns.
  n3(-5.8, -5.1, 23.2, 2.1, red);
  n3(6, 6.45, 12, 1.9, red);
  for (const [x, y, count] of [
    [-17, -5.1, 16],
    [0.6, 6.45, 8],
  ])
    for (let i = 0; i < count; i++) {
      for (const side of [-1, 1]) n3(x + i * 1.48, y + side, 0.72, 0.16);
    }
  for (const side of [-1, 1]) {
    for (let i = -17; i < 17; i += 3.1) n3(i, side * 1.94, 1.47, 0.15);
    n3(side * 32, side * 1.95, 19, 0.14);
    n3(side * 22.2, -side * 3, 0.45, 5.9);
    n3(side * 29.5, -side * 1.1, 5.8, 0.14);
    // Merging arrow and three-turn pocket.
    n3(side * 29.5, -side * 3, 3.8, 0.23);
    const x = side * 27.3,
      z = -side * 3;
    paint(
      [
        [x, z],
        [x + side * 1.55, z - 0.53],
        [x + side * 1.55, z + 0.53],
      ].flatMap(([u, v]) => [6 + c * u - s * v, 24.6 + s * u + c * v]),
      30,
      white,
    );
  }
  for (const [x, y, n, w, d, angle, spacing] of [
    [-19.45, -1, 10, 4, 0.51, a, 1],
    [19.64, 0.25, 13, 4, 0.51, a, 1],
    [-5.7, -9.6, 14, 4.35, 0.49, a + Math.PI / 2, 0.99],
    [5.58, 10, 7, 3.24, 0.49, a + Math.PI / 2, 0.99],
  ]) {
    const p = 6 + c * x - s * y,
      q = 24.6 + s * x + c * y;
    for (let i = 0; i < n; i++) {
      const t = (i - (n - 1) * 0.5) * spacing;
      stripe(p - Math.sin(angle) * t, q + Math.cos(angle) * t, angle, w, d);
    }
  }
  // Approach stop lines and the marked waiting box for bicycles.
  stripe(6.8, 10.55, a, 5.45, 0.34);
  stripe(7.7, 5, 0.05, 2, 0.48);
  stripe(8.82, 5, 0.05, 0.13, 11.1);
  stripe(6.85, 3.42, 0.05, 0.14, 3.44);
  stripe(9.46, 47, 0.03, 2.95, 0.36);
  for (let i = 0; i < 6; i++) stripe(3.95 + i, 90.18 + i * 0.033, 0.031, 0.51, 3.13);
  for (let i = 0; i < 14; i++) stripe(1.12 - i * 0.027, 98.74 + i * 0.99, 0.03, 3.06, 0.51);
  for (const [x, z] of landings) {
    stripe(x, z, z > 80 ? 0.03 : a, 1.15, 0.62, tactile);
  }
  return finish();
}
