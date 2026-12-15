import type { PhilipsHome } from '../../../shared/philipsHomes.ts';
import { streetModel } from './streetModel.ts';

const stone = '#aaa89c',
  zinc = '#696e6d',
  iron = '#2d3639',
  shell = '#e5ded0';
export function philipsFront(h: PhilipsHome) {
  const { number: n, door, garage, brick, frame, eaves, width } = h;
  const half = width / 2;
  const terrace = (n >= 69 || (n >= 27 && n <= 53 && width < 10)) && n % 2 === 1;
  const gable = (n >= 42 || n === 34) && !h.rotate;
  const narrowGarage = n === 56 || n === 62;
  const garageWidth = n === 1 ? 4.25 : narrowGarage ? 2.45 : terrace ? 2.81 : 3.08;
  const flat = eaves === h.peak;
  const modern = n === 1 || n === 9 || n === 20 || n === 35 || n === 54 || n === 60;
  const bays = n === 4 || n === 12 || n === 16 || n === 42 || n === 58 || n === 78 || n === 81;
  const shellModel = streetModel(),
    glass = streetModel();
  const { box, rod } = shellModel;
  // Carry the plinth below the downhill end of each wall.
  box(0, eaves / 2 - 0.23, 0.044, width, eaves + 0.46, 0.095, brick, n === 1 || n === 9 ? 0 : 1);
  box(0, -0.04, 0.105, width, 0.86, 0.072, n === 4 ? '#776049' : '#595957');
  box(0, eaves - 0.106, 0.185, width + 0.08, 0.225, 0.4, flat ? zinc : shell);
  box(0, eaves + 0.011, 0.378, width + 0.18, 0.121, 0.11, iron);
  if (!flat && !gable) rod([-half, eaves + 0.03, 0.396], [half, eaves + 0.03, 0.396], 0.056, zinc, 8);
  for (const sign of [-1, 1]) {
    if (terrace && sign === -1) continue;
    const x = sign * (half - 0.19);
    rod([x, -0.36, 0.213], [x, eaves - 0.48, 0.213], 0.056, zinc, 8);
    rod([x, eaves - 0.48, 0.213], [x, eaves - 0.063, 0.371], 0.053, zinc, 8);
    rod([x, -0.4, 0.213], [x, 0.55, 0.213], 0.075, iron, 8);
    for (let y = 0.62; y < eaves - 0.39; y += 1.92) box(x, y, 0.19, 0.177, 0.055, 0.119, iron);
  }
  function opening(x: number, base: number, w: number, height: number, recess: number, panes: number, balcony = false) {
    const y = base + height * 0.5,
      d = 0.123 + recess;
    box(x, y, 0.098 + recess / 2, w + 0.18, height + 0.155, 0.046 + recess, iron);
    box(x, base - 0.068, d + 0.054, w + 0.31, 0.12, 0.238, stone);
    box(x, base + height + 0.1, d, w + 0.265, 0.138, 0.143, n === 4 ? brick : modern ? frame : stone);
    for (const sign of [-1, 1]) {
      box(x, y + sign * (height / 2 - 0.044), d + 0.035, w, 0.09, 0.13, frame);
      if (recess)
        box(x + sign * (w / 2 + 0.065), y, 0.106 + recess * 0.5, 0.135, height + 0.172, recess + 0.15, brick, 1);
    }
    for (let j = 0; j <= panes; j++) box(x - w / 2 + (w * j) / panes, y, d + 0.046, 0.079, height, 0.123, frame);
    glass.box(x, y, d + 0.009, w - 0.035, height - 0.056, 0.018, n % 2 ? '#405d6b' : '#394f64');
    if (!modern) {
      box(x, base + height * 0.71, d + 0.076, w, 0.054, 0.072, frame);
      const blind = ((n + Math.round(x + half)) % 5) * 0.084;
      if (blind > 0.09) box(x, base + height - 0.068 - blind / 2, d + 0.037, w - 0.06, blind, 0.019, '#b4b1a6');
    }
    if (balcony) {
      box(x, base - 0.13, d + 0.231, w + 0.41, 0.133, 0.56, stone);
      for (const a of [0, 0.83]) box(x, base + a, d + 0.462, w + 0.29, 0.043, 0.041, iron);
      for (let i = 0; i <= Math.ceil(w * 6); i++) {
        const t = x + (i / Math.ceil(w * 6) - 0.5) * (w + 0.22);
        rod([t, base, d + 0.461], [t, base + 0.826, d + 0.461], 0.013, iron);
      }
    }
  }
  // Recessed doors, a toplight and an independent brass pull handle.
  const colour = modern ? iron : n % 3 === 0 ? '#344d47' : n % 3 === 1 ? '#824329' : '#604533';
  box(door, 1.05, 0.14, 1.4, 2.88, 0.141, iron);
  box(door, 0.985, 0.224, 1.03, 2.19, 0.063, colour);
  // Carry the landing down to the lower pavement on the hill.
  if (n >= 22) {
    box(door, -0.119, 0.312, 1.6, 0.463, 0.64, '#74736c');
    box(door, 0.106, 0.315, 1.71, 0.092, 0.68, stone);
    if (n === 82 || n === 78 || n === 117 || n === 119) box(door, -0.076, 0.711, 1.72, 0.18, 0.31, stone);
  } else box(door, 0.026, 0.316, 1.64, 0.19, 0.61, stone);
  for (const s of [-1, 1]) box(door + 0.623 * s, 1.102, 0.232, 0.134, 2.675, 0.269, modern ? frame : stone);
  glass.box(door, 2.283, 0.23, 1.088, 0.295, 0.042, '#425f70');
  glass.box(door - 0.16, 1.43, 0.262, modern ? 0.51 : 0.37, modern ? 1.12 : 0.64, 0.02, '#395669');
  for (const y of [0.83, 1.33]) box(door + 0.407, y, 0.304, 0.049, 0.043, 0.145, '#cfb575');
  rod([door + 0.407, 0.8, 0.373], [door + 0.407, 1.36, 0.373], 0.021, '#cfb575');
  const bell = door + (garage && garage > door ? -0.965 : 0.965);
  box(bell, 1.327, 0.12, 0.127, 0.208, 0.05, zinc);
  box(bell, 1.301, 0.157, 0.058, 0.048, 0.045, shell);
  box(door, 2.59, 0.377, modern ? 2.54 : 1.946, 0.167, 0.876, modern ? frame : stone);
  box(door, 2.486, 0.506, 0.382, 0.041, 0.197, '#ffc177', 2);
  if (garage) {
    const w = garageWidth;
    box(garage, 1.08, 0.116, w + 0.31, 2.89, 0.062, iron);
    for (let j = 0; j < 11; j++)
      box(garage, -0.27 + j * 0.257, 0.166, w, 0.241, 0.077, n === 16 || n === 103 || n === 113 ? '#7a5137' : frame);
    for (const sign of [-1, 1]) box(garage + sign * (w / 2 + 0.082), 1.11, 0.185, 0.126, 2.86, 0.24, stone);
    box(garage, 2.575, 0.242, w + 0.38, 0.166, 0.35, stone);
    for (let i = -1; i <= 1; i++) glass.box(garage + i * 0.83, 2.044, 0.216, 0.61, 0.143, 0.019, '#314857');
  }
  // Divide only the bays left between each entrance and the garage.
  const gaps = [[door - 1.11, door + 1.11]];
  if (garage) gaps.push([garage - garageWidth / 2 - 0.3, garage + garageWidth / 2 + 0.3]);
  gaps.push([half - 0.49, half]);
  let at = -half + 0.49;
  for (const [a, b] of gaps.sort(([a], [b]) => a - b)) {
    const size = a - at;
    if (size > 1.27) {
      const count = Math.ceil(size / (modern ? 5.8 : 4.7));
      const span = size / count;
      for (let i = 0; i < count; i++) {
        const w = span - (modern ? 0.47 : 0.711);
        opening(
          at + span * (i + 0.5),
          modern ? 0.49 : 0.721,
          w,
          modern ? 1.91 : 1.67,
          bays && span > 2.8 ? 0.38 : 0,
          Math.ceil(w / 1.125),
        );
      }
    }
    at = b;
  }
  if (terrace) {
    // Separate the garage floor from the living rooms above.
    box(0, 2.846, 0.136, width, 0.163, 0.163, n > 100 ? stone : '#705349');
    for (const sign of [-1, 1]) {
      box(sign * (half - 0.142), eaves / 2, 0.109, 0.26, eaves - 0.29, 0.094, brick, 1);
    }
    if (garage) box(garage, 0.992, 0.238, 0.446, 0.05, 0.067, iron);
  }
  const rows = eaves > (terrace ? 7.1 : 7.93) ? 2 : eaves > 4.18 ? 1 : 0;
  let columns = modern ? 3 : 4;
  if (n === 1) columns = 6;
  else if ([9, 16, 25].includes(n)) columns = 5;
  else if (terrace) columns = [71, 95, 101, 119].includes(n) ? 3 : 2;
  else if (width < 7) columns = 2;
  else if (n >= 22 && width < 10) columns = 3;
  for (let row = 0; row < rows; row++) {
    const y0 = 3.12 + row * 2.7;
    const height = Math.min(1.74, eaves - y0 - 0.46);
    const gap = (width - 1.1) / columns;
    for (let i = 0; i < columns; i++) {
      const x = (i - (columns - 1) * 0.5) * gap;
      const balcony =
        height > 1.51 && (n === 1 || n === 14 || n === 15 || n === 21 || n === 9) && Math.abs(x) < gap * 1.1;
      const projection = terrace && row === 0 && columns === 2 && n % 4 === 1 && i === (garage < 0 ? 0 : 1);
      const w = gap * (modern ? 0.85 : n === 4 ? 0.56 : terrace && row === 0 ? 0.814 : 0.66);
      opening(
        x,
        y0,
        w,
        height,
        projection ? 0.32 : 0,
        n === 20 ? 4 : w > 2.31 ? 3 : 2,
        balcony || (terrace && row === 0 && i === 1 && [71, 91, 99, 107, 115].includes(n)),
      );
      if (projection) box(x, y0 + height + 0.191, 0.316, w + 0.41, 0.123, 0.592, zinc);
    }
  }
  if (terrace && n % 4 === 3) {
    // A shared flue sits just behind the ridge of each pair.
    const x = half - 0.64;
    box(x, h.peak - 0.48, -5.62, 0.61, 2.24, 0.816, brick, 1);
    box(x, h.peak + 0.653, -5.62, 0.74, 0.121, 0.94, stone);
    for (const z of [-5.81, -5.43]) shellModel.disk(x, h.peak + 0.855, z, 0.119, 0.149, 0.298, iron, 8);
  }
  const plate = n === 62 ? '62–64' : String(n);
  return { ...h, plate, body: shellModel.finish(), glass: glass.finish(), bell };
}
