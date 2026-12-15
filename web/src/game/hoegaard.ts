import * as T from 'three';
import { streetModel } from './streetModel.ts';
import { streetPlate } from './bierbeekstraat.ts';
import { bankEnd, cornerPair, cyclePortal, portalLength, shop84 } from '../../../shared/hoegaard.ts';

const cream = '#ece3d1',
  steel = '#454849',
  stone = '#aaa798',
  slate = '#3d4143',
  zinc = '#848888';
export function westEndWall(h: typeof shop84 | (typeof cornerPair)[number]) {
  const { number: n, width: w, eaves } = h;
  const m = streetModel(),
    glass = streetModel();
  const { box, rod } = m;
  const shop = !('door' in h);
  const brick = shop ? '#995039' : n === 123 ? '#834633' : '#a55b40';
  const frame = n === 121 ? cream : slate;
  const half = w / 2;
  // Keep the existing grocery window and lettering in front of this wall.
  box(0, eaves * 0.5 - 0.26, 0.034, w, eaves + 0.52, 0.098, brick, 1);
  box(0, -0.116, 0.097, w, 1.05, 0.081, steel);
  box(0, eaves - 0.108, 0.161, w + 0.04, 0.207, 0.392, cream);
  box(0, eaves + 0.011, 0.372, w + 0.04, 0.107, 0.166, zinc);
  const end = shop || n === 123 ? -1 : 1;
  const pipe = end * (half - 0.173);
  rod([pipe, -0.28, 0.157], [pipe, eaves - 0.43, 0.157], 0.058, zinc);
  rod([pipe, eaves - 0.43, 0.157], [pipe, eaves - 0.04, 0.367], 0.058, zinc);
  for (let y = 0.41; y < eaves - 0.6; y += 1.38) box(pipe, y, 0.161, 0.148, 0.046, 0.128, steel);
  function windowAt(x: number, y: number, width: number, height: number, lights = 2) {
    box(x, y, 0.111, width + 0.183, height + 0.221, 0.069, frame);
    box(x, y - height / 2 - 0.092, 0.236, width + 0.34, 0.134, 0.329, stone);
    box(x, y + height / 2 + 0.116, 0.153, width + 0.26, 0.135, 0.141, shop ? stone : cream);
    glass.box(x, y, 0.159, width, height, 0.041, '#395365');
    for (let i = 0; i <= lights; i++)
      box(x + (i / lights - 0.5) * width, y, 0.203, 0.071, height + 0.062, 0.088, frame);
    box(x, y + 0.21 * height, 0.203, width, 0.073, 0.093, frame);
  }
  if (shop) {
    for (const x of [-3.45, -1.15, 1.15, 3.45]) windowAt(x, 4.963, 1.557, 1.681);
    for (const sign of [-1, 1]) box(sign * (half - 0.42), 1.81, 0.165, 0.29, 3.65, 0.18, cream);
    return { ...h, body: m.finish(), glass: glass.finish(), bell: -4.41 };
  }
  const door = h.door;
  const city = n === 121;
  const step = city ? 0.21 : 0.07;
  const sink = n === 123 ? -0.1 : 0.13;
  // A shared cornice crosses the pair at the same absolute elevation.
  for (let i = 0; i < 2; i++) {
    const y = i ? eaves - 1.11 : 3.978;
    const count = city ? 3 : 2;
    for (let j = 0; j < count; j++) windowAt(w * ((j + 0.5) / count - 0.5), y, city ? 1.31 : 1.75, i ? 1.228 : 1.61);
  }
  box(0, eaves - 2.147, 0.195, w, 0.148, 0.207, stone);
  box(door, 1.243 + sink, 0.13, 1.317, 2.93, 0.077, steel);
  box(door, 1.032 + sink, 0.207, 1.111, 2.08, 0.129, city ? '#373e44' : '#4b5348');
  glass.box(door, 2.381 + sink, 0.187, 1.116, 0.452, 0.076, '#3b5863');
  box(door, 0.418 + sink, 0.298, 0.401, 0.071, 0.047, zinc);
  rod([door - 0.42, 0.84 + sink, 0.32], [door - 0.42, 1.35 + sink, 0.32], 0.022, '#e1ba7d');
  for (const s of [-1, 1]) box(door + s * 0.659, 1.092 + sink, 0.204, 0.113, 3.193, 0.231, stone);
  box(door, 2.758 + sink, 0.271, 1.667, 0.131, 0.594, cream);
  box(door, step - 0.215, 0.261, 1.59, 0.374, 0.548, stone);
  windowAt(-door * 0.751, 1.436, city ? 3.24 : 2.86, 1.78, 3);
  return { ...h, body: m.finish(), glass: glass.finish(), bell: door + 0.968 };
}

// The guide's view towards Park Abbey shows a grey parapet, a narrow
// opening, a blue name plate and a white utility cabinet on the right.
export function railPassage(floor: (x: number, z: number) => number) {
  const m = streetModel(),
    glass = streetModel();
  const { box, rod } = m;
  const d = portalLength;
  const end = d / 2;
  // The street rises 58 cm through the passage. Bury the bottom of the
  // walls on both banks and keep the lights above the rider.
  for (const side of [-1, 1]) {
    box(side * 1.737, 1.691, -end, 0.726, 4.41, d + 0.06, '#797773');
    box(side * 1.38, 0.191, -end, 0.174, 1.152, d, '#534f48');
    for (const z of [-d, 0]) {
      box(side * 2.961, 1.67, z, 3.09, 4.41, 0.57, '#999a94');
      box(side * 2.977, 3.938, z, 3.22, 0.21, 0.76, stone);
      box(side * 1.606, 1.661, z, 0.443, 3.86, 0.728, '#838581');
      for (let i = 0; i < 3; i++) {
        const x = side * (5.72 + i * 2.41),
          y = 3.63 - 0.48 * i;
        box(x, (y - 0.91) / 2, z, 2.5, y + 0.91, 0.585, '#6c6862');
        box(x, y, z, 2.52, 0.177, 0.727, stone);
      }
    }
    box(side * 3.2, 1.43, -end, 2.38, 4.27, d, '#595a39');
  }
  box(0, 3.72, -end, 8.805, 0.54, d + 0.08, '#898b86');
  box(0, 3.948, -end, 9.27, 0.146, d + 0.47, stone);
  for (let i = 0; i < 8; i++) box(0, 3.47, -0.443 - i * 1.541, 2.996, 0.128, 0.139, steel);
  for (const z of [-0.26, -d + 0.26]) {
    box(0, 4.556, z, 9.159, 0.062, 0.063, zinc);
    box(0, 4.872, z, 9.159, 0.067, 0.067, slate);
    for (let i = -5; i <= 5; i++) box(0.89 * i, 4.454, z, 0.06, 0.906, 0.06, slate);
  }
  // Two track centres measured against the underpass; the approach
  // slopes back into the low-detail rail ribbon on either side.
  const level = (x: number) => {
    const at = cyclePortal.point(x, -end);
    const y = floor(at.x, at.z) - cyclePortal.base;
    const t = Math.max(0, Math.abs(x) - 6) / (bankEnd - 6);
    return 4.12 + (y - 4.19) * t * t * (3 - 2 * t);
  };
  function span(x: number, a: number, z: number, drop: number, height: number, width: number, colour: string) {
    const l = level(x),
      r = level(a);
    m.paint(
      new T.BoxGeometry(Math.hypot(a - x, r - l) + 0.003, height, width)
        .rotateZ(Math.atan2(r - l, a - x))
        .translate((x + a) / 2, (l + r) / 2 + drop, z),
      colour,
    );
  }
  for (let x = -bankEnd; x < bankEnd; x += 2) {
    span(x, x + 2, -end, -0.099, 0.207, 8.35, '#655f57');
    if (Math.abs(x + 1) > 4) {
      const high = level(x + 1) - 0.116;
      box(x + 1, (high - 1.11) / 2, -end, 2.01, high + 1.11, 8.21, '#666238');
      // Extend the turf down both faces of the rail bank.
      for (const sign of [-1, 1]) {
        const y = high + 1.12;
        m.paint(
          new T.BoxGeometry(2.027, 0.255, Math.hypot(y, 2.39))
            .rotateX(sign * Math.atan2(y, 2.39))
            .translate(x + 1, high - y * 0.5, -end + sign * 5.25),
          '#596333',
        );
      }
    }
    for (const track of [-4.73, -8.56]) {
      const z = track + x * (track === -4.73 ? 0.02 : 0.011);
      for (const side of [-1, 1]) span(x, x + 2, z + side * 0.718, 0.119, 0.122, 0.096, steel);
      for (let j = 0; j < 3; j++) {
        const pos = x + ((j + 0.5) * 2) / 3;
        box(pos, level(pos) + 0.039, z, 0.18, 0.091, 2.47, '#898880');
      }
    }
  }
  // The headwall carries a small red and white clearance marker.
  for (let i = 0; i < 5; i++) box((i - 2) * 0.276, 3.717, 0.224, 0.277, 0.287, 0.082, i % 2 ? '#b83732' : '#e3ddcf');
  // Slatted litter bin with a rain hood to the left of the opening.
  const pine = '#244537';
  m.disk(-2.39, 0.397, 0.87, 0.286, 0.245, 0.914, pine, 12);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    rod(
      [-2.39 + 0.255 * Math.sin(a), 0.046, 0.87 + 0.255 * Math.cos(a)],
      [-2.39 + 0.284 * Math.sin(a), 0.84, 0.87 + 0.284 * Math.cos(a)],
      0.015,
      '#41624d',
    );
  }
  m.disk(-2.39, 0.838, 0.87, 0.254, 0.252, 0.038, '#192422', 12);
  m.disk(-2.39, 1.103, 0.87, 0.127, 0.329, 0.096, pine, 12);
  for (const x of [-2.633, -2.147]) box(x, 0.955, 0.87, 0.047, 0.246, 0.05, pine);
  // Linear lights in the soffit, with a conduit along the right jamb.
  rod([1.197, 3.272, 0], [1.197, 3.272, -d], 0.051, steel);
  for (const z of [-1.77, -5.85, -10.31]) {
    box(0.971, 3.283, z, 0.32, 0.182, 0.932, steel);
    box(0.971, 3.163, z, 0.226, 0.083, 0.814, '#ffdea5', 2);
  }
  box(2.42, 0.545, 0.574, 0.628, 1.372, 0.476, '#cecfc8');
  box(2.42, 0.753, 0.829, 0.563, 0.782, 0.056, '#e4e6d9');
  glass.box(2.612, 0.746, 0.872, 0.027, 0.154, 0.038, '#383835');
  for (let i = 0; i < 5; i++) box(2.42, 0.167 + i * 0.034, 0.832, 0.42, 0.015, 0.022, slate);
  m.disk(3.47, 1.163, 0.665, 0.044, 0.058, 3.062, zinc);
  box(3.47, 2.478, 0.666, 1.427, 0.253, 0.099, steel);
  const signs = () => {
    const name = streetPlate('Norbertijnerweg');
    name.position.set(3.47, 2.478, 0.726);
    return [name];
  };
  return { ...cyclePortal, number: 1, body: m.finish(), glass: glass.finish(), signs };
}
