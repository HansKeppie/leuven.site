import * as T from 'three';
import { rondX, rondZ, rondHouses } from '../../../shared/rondelaan.ts';
import { streetModel } from './streetModel.ts';

export function rondFront(house: (typeof rondHouses)[number]) {
  const west = house.number === 64;
  const [x, z, u, v] = west ? [-23.4375, -5.375, -11.875, -10.4375] : [3.1875, -16.1875, 11.625, -16.8125];
  const w = Math.hypot(u - x, v - z);
  const h = house.eaves;
  const depth = west ? 10.43 : 17.19;
  const side = west ? 1 : -1;
  const shell = streetModel(),
    glass = streetModel();
  const brick = west ? '#b9a998' : '#875542';
  const base = '#62615c',
    trim = west ? '#525956' : '#e0dbcc',
    iron = '#3d4140',
    cap = '#bbb7a9';
  // Each facade uses its own street-facing plane and an adjoining return.
  // Local x runs along the wall, local z projects out of it.
  function wall(back: boolean) {
    function part(
      m: typeof shell,
      t: number,
      y: number,
      d: number,
      span: number,
      ht: number,
      th: number,
      c: string,
      grain = 0,
    ) {
      if (back) m.box(side * (w / 2 + d), y, -t, th, ht, span, c, grain);
      else m.box(t, y, d, span, ht, th, c, grain);
    }
    const mid = back ? depth / 2 : 0,
      len = back ? depth : w;
    part(shell, mid, h / 2 - 0.138, 0.072, len + 0.028, h + 0.276, 0.178, brick, 1);
    part(shell, mid, 0.13, 0.171, len + 0.078, 0.531, 0.162, base);
    part(shell, mid, h - 0.057, 0.18, len + 0.35, 0.217, 0.59, cap);
    part(shell, mid, h + 0.02, 0.46, len + 0.38, 0.151, 0.093, iron);
    part(shell, mid, h * 0.51, 0.17, len + 0.095, 0.123, 0.114, west ? cap : base);
    function sash(a: number, bottom: number, width: number, ht: number, lights: number, shade = false) {
      const y = bottom + ht / 2;
      part(shell, a, y, 0.171, width + 0.12, ht + 0.091, 0.094, iron);
      for (const s of [-1, 1]) part(shell, a, y + s * (ht / 2 - 0.034), 0.251, width, 0.096, 0.124, trim);
      part(shell, a, bottom - 0.085, 0.281, width + 0.25, 0.138, 0.359, cap);
      part(shell, a, bottom + ht + 0.084, 0.231, width + 0.19, 0.136, 0.136, west ? base : cap);
      for (let j = 0; j <= lights; j++) {
        const t = a + width * (j / lights - 0.5);
        part(shell, t, y, 0.241, 0.077, ht, 0.139, trim);
        if (j === lights) break;
        const u = t + width / (2 * lights);
        part(glass, u, y, 0.226, width / lights - 0.063, ht - 0.096, 0.019, '#425c6d');
        if (shade) {
          const stop = 0.3 + (j % 2) * 0.178;
          part(shell, u, bottom + ht - 0.07 - stop / 2, 0.247, width / lights - 0.085, stop, 0.024, '#b2ad9e');
          for (let k = 0; k < stop; k += 0.074)
            part(shell, u, bottom + ht - 0.081 - k, 0.275, width / lights - 0.085, 0.013, 0.024, '#77746b');
        }
      }
      if (!west) part(shell, a, y + ht * 0.175, 0.26, width, 0.059, 0.113, trim);
    }
    function entry(a: number) {
      part(shell, a, 1.203, 0.243, 1.47, 2.52, 0.184, cap);
      part(shell, a, 1.181, 0.312, 1.248, 2.37, 0.132, iron);
      part(glass, a, 2.146, 0.391, 1.063, 0.3, 0.026, '#48606c');
      part(shell, a, 1.016, 0.402, 1.056, 1.864, 0.069, west ? '#645146' : '#384b46');
      part(glass, a - 0.242, 1.318, 0.442, 0.34, 0.998, 0.018, '#425e6e');
      part(shell, a + 0.369, 1.103, 0.482, 0.034, 0.633, 0.08, cap);
      part(shell, a + 0.196, 0.723, 0.461, 0.46, 0.046, 0.09, iron);
      part(shell, a, 0.054, 0.394, 1.55, 0.177, 0.906, base);
      part(shell, a, 2.497, 0.526, 1.891, 0.105, 0.844, iron);
    }
    if (!back && west) {
      entry(3.82);
      sash(-3.561, 0.747, 3.83, 1.61, 4, true);
      sash(0.62, 0.694, 2.745, 1.738, 3);
      for (const a of [-4.25, -1.43, 1.43, 4.25]) sash(a, 3.574, 1.69, 1.613, 2, a < 0);
    } else if (!back) {
      entry(0.058);
      for (const s of [-1, 1]) {
        sash(s * 2.39, 0.682, 2.175, 1.464, 2);
        sash(s * 2.39, 3.115, 1.861, 1.445, 2, s < 0);
      }
      sash(0.06, 3.16, 1.14, 1.369, 2);
    } else {
      const positions = west ? [2.17, 5.31, 8.29] : [2.15, 5.29, 8.57, 11.88, 15.17];
      for (const [j, t] of positions.entries()) {
        if (!west && j === 1) entry(t);
        else sash(t, 0.89, j % 2 ? 1.27 : 2.06, 1.379, 2, j % 2 === 0);
        sash(t, west ? 3.646 : 3.162, 1.632, 1.325, 2, j % 2 === 1);
      }
    }
  }
  wall(false);
  wall(true);
  for (const s of [-1, 1]) {
    const a = s * (w / 2 - 0.11);
    shell.rod([a, -0.06, 0.228], [a, h - 0.27, 0.228], 0.065, iron, 10);
    shell.rod([a, h - 0.27, 0.228], [a, h, 0.443], 0.069, iron, 10);
  }
  if (!west) {
    // Three dormers on the long western face.
    for (const t of [4.76, 8.5, 12.24]) {
      shell.box(-2.801, h + 0.581, -t, 2.343, 1.312, 1.428, base);
      shell.box(-2.873, h + 1.228, -t, 2.514, 0.116, 1.593, iron);
      shell.box(-3.994, h + 0.608, -t, 0.09, 0.969, 1.281, trim);
      for (const s of [-1, 1]) glass.box(-4.046, h + 0.603, -t + 0.298 * s, 0.023, 0.836, 0.536, '#354e61');
    }
  } else {
    // Roof-mounted panels on the western half of the rear pitch.
    const pitch = Math.atan2(house.rise, depth / 2);
    for (let i = 0; i < 3; i++) {
      const a = i * 1.14 - 2.27;
      shell.paint(
        new T.BoxGeometry(1.116, 0.071, 1.91)
          .rotateX(-pitch)
          .translate(a, h + house.rise * 0.551 + 0.11, -depth * 0.7245),
        '#788589',
      );
      shell.paint(
        new T.BoxGeometry(1.04, 0.04, 1.821)
          .rotateX(-pitch)
          .translate(a, h + house.rise * 0.551 + 0.177, -depth * 0.7245),
        '#344760',
      );
    }
  }
  return {
    x: rondX + (x + u) / 2,
    z: rondZ + (z + v) / 2,
    angle: -Math.atan2(v - z, u - x),
    body: shell.finish(),
    glass: glass.finish(),
  };
}
