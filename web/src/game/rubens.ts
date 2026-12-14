import * as T from 'three';
import type { streetModel } from './streetModel.ts';
import { lettering, paintedSign } from './mechelsestraatSignArt.ts';

// Both fasciae and sills are level. The pavement falls half a metre from
// the centre of the Grote Markt front to the far end on Mechelsestraat.
export const rubens = {
  fascia: 3.94,
  eave: 11.58,
  attic: 1.6,
  upper: [
    { sill: 5.3, height: 2.45 },
    { sill: 8.86, height: 1.31 },
  ],
  glass: 0.402,
  stone: 0.565,
};
export function rubensBays(width: number, side: boolean) {
  const pitch = width / 4;
  return Array.from({ length: 4 }, (_, i) => {
    const x = (i - 1.5) * pitch;
    const door = i === (side ? 3 : 0);
    const ground = side ? -0.345 + 0.03 * x : 0.0344 * x;
    const span = door ? 1.15 : pitch - 0.39;
    return { x, span, door, ground };
  });
}

export function fitRubens(
  root: T.Group,
  mesh: ReturnType<typeof streetModel>,
  panes: T.BufferGeometry[],
  width: number,
  side: boolean,
) {
  const { box, rod } = mesh;
  const stone = '#c6bda8',
    light = '#e1d8c6',
    warm = '#faf2e1',
    frame = '#50493f',
    trim = '#ebe8db';
  const half = width / 2,
    pitch = width / 4,
    dir = side ? 1 : -1;
  const bays = rubensBays(width, side);
  root.name = side ? 'Rubens · Mechelsestraat' : 'Rubens · Grote Markt';
  function label(x: number, y: number, z: number, w: number, h: number, words: string, ink: string) {
    const sign = paintedSign(
      w,
      h,
      (c) => lettering(c, words, '600 @ Georgia,serif', h * 0.8, ink, w, 0, 0, h * 0.07),
      768,
    );
    sign.position.set(x, y, z);
    root.add(sign);
  }
  function shade(x: number, y: number, span: number, depth: number, drop: number) {
    const tip = 0.55 + depth;
    mesh.paint(
      new T.BoxGeometry(span, 0.046, Math.hypot(drop, depth))
        .rotateX(Math.atan2(drop, depth))
        .translate(x, y - drop / 2, 0.55 + depth / 2),
      warm,
    );
    box(x, y - drop - 0.072, tip, span, 0.155, 0.05, light);
    box(x, y - drop - 0.145, tip, span, 0.016, 0.06, '#998976');
    for (const d of [-1, 1]) {
      const u = x + d * (span / 2 - 0.078);
      rod([u, y - 0.04, 0.57], [u, y - drop - 0.045, tip], 0.02, frame);
      rod([u, y - 0.48, 0.55], [u, y - drop - 0.055, tip - 0.11], 0.016, frame);
    }
    if (span < 2) label(x, y - drop - 0.063, tip + 0.027, 1, 0.112, 'RUBENS', '#743b36');
  }
  // Bring the two cornices into the acute joint beyond the footprint.
  box(dir * 0.21, 3.54, 0.285, width + 0.42, 0.83, 0.5, stone);
  box(dir * 0.252, rubens.fascia, 0.35, width + 0.504, 0.53, 0.69, trim);
  for (const [y, h, depth, tone] of [
    [3.62, 0.11, 0.73, stone],
    [3.71, 0.045, 0.735, light],
    [4.19, 0.07, 0.74, frame],
    [4.26, 0.092, 0.765, light],
  ] as const)
    box(dir * 0.27, y, depth / 2, width + 0.54, h, depth, tone);
  label(0, rubens.fascia, 0.698, 2.38, 0.39, 'RUBENS', '#332e2b');
  for (const d of [-1, 1]) label(d * width * 0.37, 3.94, 0.699, 1.84, 0.119, 'STELLA ARTOIS', frame);
  for (const { x, span, door, ground } of bays) {
    const sill = door ? ground + 0.075 : side ? 0.18 : 0.34;
    const top = door ? 2.48 : 3.26;
    const mid = (top + sill) / 2;
    const pier = (pitch - span) / 2;
    for (const d of [-1, 1]) {
      const u = x + (d * (span + pier)) / 2;
      box(u, 1.48, 0.29, pier, 4.14, 2 * (rubens.stone - 0.29), stone);
      box(u, 0.03, 0.35, pier + 0.025, 1.2, 0.51, '#a9a495');
      box(u, 0.64, 0.34, pier + 0.025, 0.081, 0.555, light);
      for (const y of [1.01, 1.53, 2.05, 2.57, 3.09]) box(u, y, 0.568, pier, 0.012, 0.014, '#928977');
      box(u, 3.22, 0.34, pier + 0.064, 0.14, 0.56, light);
      box(u, 3.34, 0.33, pier + 0.107, 0.084, 0.646, stone);
      box(x + (d * span) / 2, mid, 0.33, 0.079, top - sill, 0.45, light);
      box(x + d * (span / 2 - 0.053), mid, 0.4, 0.06, top - sill, 0.081, door ? frame : trim);
    }
    box(x, (sill - 0.62) / 2, 0.31, span, sill + 0.62, 0.51, '#a19d91');
    box(x, sill - 0.034, 0.362, span + 0.062, 0.086, 0.557, stone);
    panes.push(new T.PlaneGeometry(span - 0.07, top - sill).translate(x, mid, rubens.glass));
    if (door) {
      box(x, 2.94, 0.36, span + 0.15, 0.93, 0.414, stone);
      box(x, 2.99, 0.565, span + 0.012, 0.59, 0.096, light);
      box(x, 2.99, 0.618, span - 0.082, 0.48, 0.022, stone);
      box(x, sill + 0.18, 0.411, span, 0.36, 0.069, frame);
      for (const y of [0.83, 1.84, 2.42]) box(x, y, 0.42, span, 0.077, 0.081, frame);
      box(x, 1.57, 0.412, 0.042, 1.72, 0.067, frame);
      rod([x + 0.39, 0.81, 0.508], [x + 0.39, 1.19, 0.508], 0.024, '#bf9e62');
      shade(x, 2.63, 1.47, 0.66, 0.17);
      const menu = x - dir * (span / 2 + 0.24);
      box(menu, 1.36, 0.62, 0.394, 0.57, 0.1, frame);
      box(menu, 1.36, 0.675, 0.336, 0.51, 0.02, trim);
      label(menu, 1.5, 0.688, 0.25, 0.056, 'MENU', frame);
      for (let j = 0; j < 7; j++) box(menu, 1.405 - 0.036 * j, 0.688, 0.235 - 0.035 * (j % 3), 0.007, 0.01, frame);
    } else {
      box(x, 1.85, 0.427, span, 0.104, 0.104, trim);
      box(x, 3.23, 0.437, span, 0.087, 0.116, trim);
      box(x, mid, 0.421, 0.047, top - sill, 0.064, trim);
      for (let j = -2; j <= 2; j++) {
        box(x + (j * span) / 6, 2.54, 0.419, 0.018, 1.275, 0.033, frame);
        box(x + (j * span) / 6, (sill + 0.88) / 2, 0.419, 0.021, 0.88 - sill, 0.029, '#665b48');
      }
      box(x, 0.88, 0.419, span, 0.024, 0.044, frame);
      for (let j = 0; j < 18; j++)
        box(
          x + ((j - 8.5) * span) / 18,
          1.08,
          0.309,
          span / 18 + 0.003,
          0.83 + 0.02 * Math.sin(j),
          0.018,
          j % 2 ? '#bfb49d' : '#d9d4c6',
        );
      box(x, sill + 0.05, 0.431, span, 0.095, 0.105, trim);
    }
  }
  if (!side) shade(pitch * 0.5, 3.56, 3 * pitch - 0.16, 0.92, 0.19);
  // At this 63.8 degree turn, each return needs an extra 62 mm
  // per 100 mm of relief plus 67 mm to the mapped wall intersection.
  const cap = (y: number, h: number, depth: number, run: number, color: string) => {
    const end = 0.069 + 0.623 * depth;
    box(dir * (half + end - run / 2), y, depth / 2, run, h, depth, color);
  };
  cap(1.49, 4.17, 0.588, 0.449, stone);
  cap(0.028, 1.202, 0.617, 0.469, '#a9a495');
  cap(0.64, 0.082, 0.626, 0.478, light);
  cap(7.93, 7.36, 0.414, 0.345, '#ad7961');
  for (let i = 0; i < 22; i++) cap(4.47 + i * 0.325, 0.312, 0.465, i % 2 ? 0.33 : 0.47, light);
  cap(11.53, 0.1, 0.543, 0.461, '#a69980');
  cap(11.6, 0.083, 0.605, 0.491, stone);
  cap(11.66, 0.054, 0.66, 0.51, light);
}
