import * as T from 'three';
import { kx, kz, type CourtHouse } from '../../../shared/korbeekhof.ts';
import { streetModel } from './streetModel.ts';

export function courtLamp() {
  const m = streetModel();
  m.disk(0, 2.1, 0, 0.048, 0.077, 4.32, '#535859');
  m.disk(0, 0.162, 0, 0.114, 0.122, 0.39, '#434946');
  m.disk(0, 4.18, 0, 0.217, 0.074, 0.137, '#626767');
  m.disk(0, 4.306, 0, 0.277, 0.224, 0.119, '#fff6d8');
  m.disk(0, 4.404, 0, 0.14, 0.319, 0.117, '#424e54');
  return m.finish();
}
export function courtFront({ number, ring, base, top, rise }: CourtHouse) {
  const [x, z, u, v, a, b, c, d] = ring,
    w = Math.hypot(u - x, v - z);
  const depth = Math.hypot(a - u, b - v),
    h = top - base;
  const detached = number % 2 === 0;
  const pale = detached || number === 27;
  const wall = streetModel(),
    glass = streetModel();
  const { box, rod } = wall;
  const dark = '#41494d',
    stone = '#adafa8',
    oak = '#906846',
    glassBlue = '#385269';
  const brick = pale
    ? number === 8 || number === 4
      ? '#b4a890'
      : '#dbd6c6'
    : number > 17
      ? '#936348'
      : number > 11
        ? '#946657'
        : '#a44f35';
  const trim = pale ? dark : number > 11 ? '#535751' : '#dbd6c5';
  const jamb = pale ? 1 : number % 4 === 1 ? 1 : -1;
  const door = -jamb * (w / 2 - (pale ? 1.61 : 1.26)),
    bell = door + 0.799 * jamb;
  // Shared roof lines follow the terrace, steps stay at each entrance level.
  const entry = pale ? 0.171 : jamb === 1 ? -0.083 : 0.138;
  box(0, h / 2 - 0.232, 0.034, w - 0.01, h + 0.464, 0.131, brick, 1);
  box(0, 0.024, 0.098, w - 0.01, 0.617, 0.089, '#666664');
  box(0, h - 0.113, 0.155, w - 0.01, 0.213, 0.415, trim);
  box(0, h - 0.036, 0.39, w - 0.01, 0.127, 0.121, dark);
  box(door, entry + 1.179, 0.122, 1.396, 2.432, 0.139, dark);
  box(door, entry + 1.116, 0.196, 1.222, 2.297, 0.071, trim);
  for (let i = 0; i < 7; i++)
    box(door + 0.112 * (i - 4), entry + 1.12, 0.265, 0.103, 2.116, 0.058, pale ? oak : '#484640');
  glass.box(door + 0.411, entry + 1.129, 0.263, 0.255, 2.134, 0.026, glassBlue);
  box(door + 0.161, entry + 1.11, 0.358, 0.039, 0.873, 0.094, stone);
  box(door - 0.121, entry + 0.764, 0.32, 0.412, 0.046, 0.069, dark);
  box(door, entry - 0.077, 0.316, 1.552, 0.334, 0.831, stone);
  box(door, entry + 2.464, 0.43, 1.847, 0.129, 0.905, dark);
  box(bell, entry + 1.201, 0.145, 0.084, 0.162, 0.051, dark);
  box(bell, entry + 1.192, 0.18, 0.043, 0.041, 0.036, stone);
  const pipe = jamb * (w / 2 - 0.16);
  rod([pipe, -0.28, 0.182], [pipe, h - 0.351, 0.182], 0.056, dark, 8);
  rod([pipe, h - 0.351, 0.182], [pipe, h - 0.009, 0.355], 0.061, dark, 8);
  function pane(t: number, y: number, width: number, ht: number, count: number, blind = false) {
    const mid = y + ht / 2;
    box(t, mid, 0.118, width + 0.161, ht + 0.172, 0.143, dark);
    box(t, mid, 0.176, width + 0.037, ht + 0.037, 0.091, trim);
    for (let j = 0; j < count; j++) {
      const a = t + width * ((j + 0.5) / count - 0.5);
      glass.box(a, mid, 0.238, width / count - 0.088, ht - 0.106, 0.027, glassBlue);
      if (blind) {
        const drop = 0.261 + 0.14 * ((number + j) % 3);
        box(a, y + ht - drop / 2, 0.265, width / count - 0.061, drop, 0.039, '#c4bfae');
        box(a, y + ht - drop, 0.281, width / count - 0.041, 0.051, 0.056, dark);
      }
    }
    box(t, y - 0.069, 0.191, width + 0.271, 0.114, 0.292, stone);
    if (!pale) box(t, y + ht + 0.077, 0.15, width + 0.282, 0.126, 0.112, '#8e7663');
  }
  if (pale) {
    const span = w - 4.01;
    pane(1.196, number === 27 ? 0.572 : 0.488, span, 1.942, Math.ceil(span / 1.49), number === 4 || number === 27);
    if (!rise) {
      box(0, h * 0.53, 0.096, w - 0.018, 0.311, 0.175, dark);
      box(0, h + 0.062, -depth / 2, w + 0.087, 0.243, depth + 0.093, dark);
    }
  } else {
    pane(0.943 * jamb, 0.742, w - 3.49, 1.63, w > 6.25 ? 3 : 2, number === 7 || number === 15 || number === 21);
  }
  const n = pale ? 3 : 2;
  for (let j = 0; j < n; j++) {
    const t = w * ((j + 0.5) / n - 0.5);
    pane(t, h - 2.329, Math.min(w / n - 0.91, 2.18), 1.586, 2, j === number % n);
  }
  // Complete the visible returns at the ends of the rows. The opposite
  // end of a shared wall stays within the adjoining house.
  for (const side of [-1, 1]) {
    if (!pale && !(side === 1 ? [21, 17, 11] : [19, 13, 7]).includes(number)) continue;
    const length = side === 1 ? depth : Math.hypot(c - x, d - z);
    const offset = side * (w / 2 + 0.061);
    box(offset, h / 2 - 0.38, -length / 2, 0.162, h + 0.76, length, brick, 1);
    box(offset, 0.043, -length / 2, 0.232, 0.732, length, '#696967');
    if (rise) {
      const shape = new T.BufferGeometry();
      shape.setAttribute(
        'position',
        new T.Float32BufferAttribute(
          [offset, h - 0.02, 0, offset, h - 0.02, -length, offset, h + rise, -length / 2],
          3,
        ),
      );
      shape.setIndex(side === 1 ? [0, 1, 2] : [0, 2, 1]);
      shape.computeVertexNormals();
      wall.paint(shape, brick, 1);
    }
    for (const t of [length * 0.25, length * 0.72]) {
      const pos = side * (w / 2 + 0.17);
      box(pos, h - 1.6, -t, 0.12, 1.632, 1.378, trim);
      glass.box(pos + side * 0.071, h - 1.6, -t, 0.033, 1.527, 1.249, glassBlue);
      box(pos + side * 0.103, h - 2.46, -t, 0.308, 0.112, 1.548, stone);
    }
  }
  // The photographed arrays sit on the south-facing halves of the roofs.
  // Fit the mounting rails to the slope and keep a margin at the gables.
  const rows = rise ? (number >= 13 && number < 27 ? 2 : 3) : 3;
  const cols = pale ? 4 : 3;
  const back = pale && rise > 0;
  const pitch = (back ? -1 : 1) * Math.atan2(rise, depth * 0.5);
  if ([4, 6, 8, 10, 7, 9, 11, 15, 19, 21].includes(number)) {
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const along = (i - (cols - 1) / 2) * 1.177;
        const dist = rise ? (j + 1) * 1.121 : depth * 0.5 + (j - 1) * 1.797;
        const y = h + (rise ? (rise * dist) / (depth * 0.5) : 0.21);
        const z = back ? -depth + dist : -dist;
        for (const frame of [true, false]) {
          const tile = new T.BoxGeometry(
            frame ? 1.155 : 1.081,
            frame ? 0.072 : 0.042,
            (rise ? 1.081 : 1.713) / Math.cos(pitch) - (frame ? 0 : 0.065),
          );
          wall.paint(
            tile.rotateX(pitch).translate(along, y + (frame ? 0.145 : 0.201), z),
            frame ? '#adb0af' : '#31435a',
          );
        }
      }
  }
  return {
    number,
    x: kx + (x + u) / 2,
    z: kz + (z + v) / 2,
    base,
    angle: -Math.atan2(v - z, u - x),
    bell,
    body: wall.finish(),
    glass: glass.finish(),
  };
}
