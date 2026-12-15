import type { Shelter } from '../../../shared/streetDetails.ts';
import * as THREE from 'three';
import { windbreak } from '../../../shared/rector.ts';
import { streetModel } from './streetModel.ts';

export function platformBench() {
  const mesh = streetModel();
  const { box, rod } = mesh;
  for (const x of [-0.67, 0.67]) {
    box(x, 0.17, 0, 0.063, 0.48, 0.35, '#535b5c');
    box(x, 0.392, 0, 0.098, 0.05, 0.46, '#343c3e');
    rod([x, 0.36, -0.18], [x, 0.9, -0.275], 0.026, '#828889');
  }
  for (let i = 0; i < 5; i++) {
    box(0, 0.438, (i - 2) * 0.091, 1.94, 0.054, 0.081, i % 2 ? '#947455' : '#a28767');
    if (i < 4) box(0, 0.58 + i * 0.09, -0.218 - i * 0.016, 1.94, 0.078, 0.041, i % 2 ? '#95785d' : '#896b4f');
  }
  return mesh.finish();
}

// The platform has a continuous, bowed glass back. Cantilevered ribs run
// across it to the leading edge. All coordinates here are relative to the
// western post, the common roof datum for the five supports.
export function rectorCanopy(m: ReturnType<typeof streetModel>, shelter: Shelter, h: (x: number, z: number) => number) {
  const [ox, oz] = shelter.supports[0];
  const glass: number[] = [],
    indices: number[] = [];
  const { rod, box } = m;
  const steel = '#777e7a',
    chrome = '#aab4af';
  // The mapped outline runs east along the leading edge and
  // returns west against the back of the shelter.
  const lip = shelter.outline.slice(5, 15);
  const back = windbreak.slice(1);
  function point(line: number[][], x: number) {
    const i = line.findIndex((p) => p[0] >= x);
    if (i < 1) return line[i === 0 ? 0 : line.length - 1][1];
    const [a, b] = line[i - 1],
      [u, v] = line[i];
    return b + ((v - b) * (x - a)) / (u - a);
  }
  for (let i = 1; i < windbreak.length; i++) {
    const [ax, az] = windbreak[i - 1],
      [bx, bz] = windbreak[i];
    const count = Math.ceil(Math.hypot(ax - bx, az - bz) / 1.34);
    for (let k = 0; k <= count; k++) {
      const t = k / count,
        x = ax + t * (bx - ax) - ox,
        z = az + t * (bz - az) - oz;
      const bottom = -0.8,
        top = h(x, z) - 0.028,
        base = glass.length / 3;
      glass.push(x, bottom, z, x, top, z);
      if (k) indices.push(base - 2, base - 1, base, base, base - 1, base + 1);
      if (!k && i > 1) continue;
      rod([x, bottom, z], [x, top, z], 0.022, steel, 5);
    }
    const base = new THREE.BoxGeometry(Math.hypot(ax - bx, az - bz), 1.46, 0.022)
      .rotateY(-Math.atan2(bz - az, bx - ax))
      .translate((ax + bx) / 2 - ox, -0.05, (az + bz) / 2 - oz);
    m.paint(base, '#b8ccca');
    for (const y of [0.68, 0.76, 2.38]) {
      rod([ax - ox, y, az - oz], [bx - ox, y, bz - oz], y > 2 ? 0.035 : 0.012, chrome);
    }
  }
  for (let i = 0; i < 24; i++) {
    const a = 145.76 + 1.71 * i;
    const b = Math.max(150.96, a + Math.max(0.18, 1.5 - (a - 149) * 0.038));
    const x = a - ox,
      z = point(lip, a) - oz;
    const u = b - ox,
      v = point(back, b) - oz;
    rod([x, h(x, z) - 0.028, z], [u, h(u, v) - 0.028, v], 0.042, steel);
    if (i % 2) continue;
    const midX = 0.35 * x + 0.65 * u,
      midZ = 0.35 * z + 0.65 * v;
    rod([x * 0.74 + u * 0.26, h(x, z) - 0.05, z * 0.74 + v * 0.26], [midX, 2.32, midZ], 0.028, chrome);
    rod([midX, 2.32, midZ], [u, 2.54, v], 0.028, chrome);
  }
  // Bronze strip over the enclosed end of the windbreak.
  const fascia = new THREE.BoxGeometry(5.83, 0.33, 0.13).rotateY(-0.875).translate(148.82 - ox, 2.15, 81.69 - oz);
  m.paint(fascia, '#b57644');
  for (const [x, z] of shelter.supports) {
    box(x - ox, 2.36, z - oz, 0.17, 0.22, 0.17, steel);
    for (const sign of [-1, 1])
      rod([x - ox, 2.29, z - oz], [x - ox + sign * 0.94, 2.58, z - oz - sign * 0.21], 0.045, chrome);
  }
  const screen = new THREE.BufferGeometry();
  screen.setAttribute('position', new THREE.Float32BufferAttribute(glass, 3));
  screen.setIndex(indices);
  screen.computeVertexNormals();
  return screen;
}
