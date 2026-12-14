import { loopX, loopZ } from '../../../shared/rondelaanLoop.ts';
import { loopHouses } from '../../../shared/neighbourhoodRoofs.ts';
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

// Number 1 stands alone in the loop. The front path reaches the recess
// on the south side. The wider drive ends at the east garage door.
export function islandHouse() {
  const { base, eaves, number } = loopHouses[0];
  const shell = streetModel(),
    glass = streetModel();
  const { box, rod } = shell;
  const brick = '#a86548',
    stone = '#bcb5a2',
    dark = '#393e40',
    trim = '#e1ddcb',
    oak = '#855637';
  const w = Math.hypot(13, 1.125);
  for (const [x, z, width] of [
    [0, 0, w],
    [9.93, 2.13, 6.82],
  ]) {
    box(x, eaves / 2 - 0.155, z + 0.031, width + 0.01, eaves + 0.31, 0.072, brick, 1);
    box(x, 0.082, z + 0.069, width, 0.53, 0.105, '#635e57');
    box(x, eaves - 0.085, z + 0.15, width + 0.48, 0.19, 0.53, trim);
    box(x, eaves - 0.035, z + 0.436, width + 0.54, 0.11, 0.088, dark);
    rod([x - width / 2 + 0.24, 0.08, z + 0.188], [x - width / 2 + 0.24, eaves - 0.055, z + 0.188], 0.045, dark);
  }
  box(6.48, eaves / 2 - 0.16, 1.08, 0.125, eaves + 0.32, 2.21, brick, 1);
  function bay(x: number, z: number, width: number, n: number) {
    box(x, 1.51, z + 0.083, width + 0.21, 1.812, 0.089, dark);
    box(x, 0.561, z + 0.149, width + 0.384, 0.123, 0.284, stone);
    box(x, 2.467, z + 0.127, width + 0.332, 0.16, 0.218, stone);
    glass.box(x, 1.51, z + 0.147, width, 1.72, 0.026, '#405864');
    for (let i = 0; i <= n; i++) box(x + (i / n - 0.5) * width, 1.51, z + 0.174, 0.067, 1.783, 0.084, trim);
    for (const y of [0.66, 1.986, 2.36]) box(x, y, z + 0.178, width + 0.078, 0.057, 0.091, trim);
    for (const d of [-1, 1]) {
      const a = x + d * (width / 2 + 0.29);
      box(a, 1.512, z + 0.113, 0.398, 1.73, 0.085, '#394e48');
      for (let j = 0; j < 15; j++) box(a, 0.76 + j * 0.105, z + 0.161, 0.333, 0.032, 0.035, '#546a61');
    }
  }
  bay(-3.78, 0, 3.3, 4);
  bay(0.61, 0, 2.35, 3);
  bay(9.9, 2.13, 3.75, 4);
  const door = 4.18;
  box(door, 1.203, 0.082, 1.91, 2.495, 0.129, stone);
  box(door, 1.15, 0.158, 1.639, 2.333, 0.103, dark);
  for (let i = 0; i < 7; i++) box(door - 0.716 + i * 0.148, 1.132, 0.229, 0.14, 2.23, 0.078, oak);
  glass.box(door + 0.511, 1.157, 0.217, 0.43, 2.184, 0.032, '#455b62');
  box(door + 0.107, 1.087, 0.31, 0.033, 0.396, 0.063, '#ddb674');
  box(door, 0.044, 0.288, 2.031, 0.127, 0.612, stone);
  box(door, 2.61, 0.456, 2.492, 0.145, 1.131, dark);
  // Weatherboard garage door facing the break in the east hedge.
  box(13.364, eaves / 2 - 0.155, -4.455, 0.132, eaves + 0.31, 13.218, brick, 1);
  box(13.416, 0.079, -4.455, 0.146, 0.535, 13.235, '#635e57');
  box(13.501, eaves - 0.091, -4.448, 0.448, 0.209, 13.693, trim);
  box(13.741, eaves - 0.038, -4.45, 0.094, 0.109, 13.716, dark);
  rod([13.56, 0.061, -10.78], [13.56, eaves - 0.09, -10.78], 0.047, dark);
  for (const z of [0.3, -1.47, -9.41]) {
    box(13.449, 1.644, z, 0.143, 1.439, 1.118, dark);
    box(13.491, 0.853, z, 0.333, 0.132, 1.329, stone);
    glass.box(13.55, 1.64, z, 0.027, 1.28, 0.94, '#425c6c');
    for (const side of [-1, 1]) {
      box(13.561, 1.644, z + side * 0.49, 0.067, 1.351, 0.078, trim);
      box(13.561, 1.644 + side * 0.641, z, 0.066, 0.081, 1.045, trim);
    }
    box(13.561, 1.976, z, 0.066, 0.063, 1.045, trim);
  }
  box(13.448, 1.13, -5.22, 0.187, 2.53, 4.43, dark);
  for (let i = 0; i < 11; i++) box(13.559, 0.092 + i * 0.205, -5.22, 0.099, 0.191, 4.21, trim);
  for (const z of [-6.4, -5.22, -4.04]) glass.box(13.641, 1.928, z, 0.053, 0.29, 0.889, '#33444d');
  box(13.654, 1.009, -5.22, 0.08, 0.063, 0.272, dark);
  box(13.43, 2.454, -5.22, 0.492, 0.185, 4.65, stone);
  return {
    x: loopX + 2.375,
    z: loopZ + 10.5,
    base,
    number,
    angle: -Math.atan2(1.125, 13),
    body: shell.finish(),
    glass: glass.finish(),
    bell: door - 1.153,
  };
}

// Long bungalow on the outside of the north bend. The small path and
// the garage apron meet the brick wall on different axes.
export function northBungalow() {
  const shell = streetModel(),
    glass = streetModel();
  const { box, rod } = shell;
  const { base, eaves, number } = loopHouses.find((h) => h.number === 6)!;
  const width = Math.hypot(17.5, 1.6875);
  const slate = '#384347',
    cream = '#d0cbbb',
    brick = '#966049',
    stone = '#989589';
  box(0, eaves / 2 - 0.16, 0.052, width + 0.04, eaves + 0.32, 0.137, brick, 1);
  box(0, 0.067, 0.112, width + 0.11, 0.496, 0.151, slate);
  box(0, eaves - 0.146, 0.19, width + 0.49, 0.28, 0.681, cream);
  box(0, eaves - 0.048, 0.539, width + 0.54, 0.112, 0.128, slate);
  for (const x of [-1, 1])
    rod([x * (width / 2 - 0.22), 0.05, 0.21], [x * (width / 2 - 0.22), eaves - 0.089, 0.21], 0.046, slate);
  const garage = -6.29;
  box(garage, 1.177, 0.138, 3.376, 2.52, 0.149, stone);
  for (let i = 0; i < 12; i++) {
    box(garage, i * 0.19 + 0.08, 0.225, 3.122, 0.179, 0.107, '#536161');
    if (i === 9)
      for (let k = -1; k <= 1; k++) glass.box(garage + k * 0.802, 1.765, 0.315, 0.625, 0.228, 0.037, '#324653');
  }
  box(garage, 1.131, 0.316, 0.291, 0.066, 0.061, slate);
  const door = -0.93;
  box(door, 1.209, 0.151, 1.74, 2.531, 0.176, stone);
  box(door, 1.145, 0.257, 1.49, 2.336, 0.099, slate);
  box(door - 0.184, 1.119, 0.333, 0.992, 2.179, 0.073, '#6f5240');
  glass.box(door + 0.511, 1.164, 0.331, 0.338, 2.171, 0.036, '#405767');
  box(door + 0.174, 0.998, 0.402, 0.046, 0.276, 0.061, cream);
  box(door, 2.551, 0.334, 2.133, 0.148, 0.792, slate);
  box(door, 0.044, 0.239, 1.791, 0.138, 0.545, stone);
  for (const [x, w, n] of [
    [-3.22, 1.59, 2],
    [2.43, 3.175, 3],
    [6.58, 2.35, 2],
  ]) {
    box(x, 1.552, 0.163, w + 0.223, 1.735, 0.164, slate);
    box(x, 0.642, 0.194, w + 0.334, 0.133, 0.329, stone);
    glass.box(x, 1.541, 0.269, w, 1.547, 0.022, '#3b5969');
    for (let i = 0; i <= n; i++) box(x + (i / n - 0.5) * w, 1.544, 0.289, 0.081, 1.611, 0.09, cream);
    for (const y of [0.785, 1.933, 2.311]) box(x, y, 0.297, w + 0.069, 0.073, 0.083, cream);
    if (n === 2) for (let j = 0; j < 7; j++) box(x, 2.31 - j * 0.07, 0.343, w + 0.12, 0.057, 0.032, '#99988c');
  }
  return {
    x: loopX + 2.25,
    z: loopZ - 27.21875,
    angle: -Math.atan2(1.6875, 17.5),
    base,
    number,
    body: shell.finish(),
    glass: glass.finish(),
    bell: door + 1.106,
  };
}
