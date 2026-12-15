import * as T from 'three';
import { finish as F, propModel, bevel } from './livingFinish.ts';
type Point = [number, number, number];
const rubber = '#242628',
  rim = '#bac1c1',
  dark = '#252b30',
  trim = '#53585e',
  lens = '#d4dfd9';
const sides = [-1, 1];
type Vehicle = 'car' | 'van' | 'taxi';
function halfLength(kind: Vehicle, v: number) {
  return kind === 'van' ? 2.4 : [1.987, 2.184, 2.15, 2.222][v];
}
export const axleOffset = (kind: Vehicle, v: number) => halfLength(kind, v) - 0.72;
export const tyreRadius = 0.326;
export function vehicle(kind: Vehicle, v: number, near: boolean, rolling = false, openCab?: string) {
  const m = propModel(near),
    { box, paint, rod } = m;
  const van = kind === 'van';
  const body = openCab ?? (van ? '#dedbc6' : kind === 'taxi' ? '#d5bb78' : ['#eff0eb', '#254767', '#91989c', '#c82c2e'][v]);
  const L = halfLength(kind, v),
    h = van ? 2.13 : [1.488, 1.622, 1.351, 1.46][v],
    axle = axleOffset(kind, v);
  const panel = (w: number, y: number, d: number, r: number) => bevel(w, y, d, r);
  // Loft the sill, shoulder and bonnet together. Lower rings rise over each tyre.
  const sections = [-L, -L + 0.09, -L + 0.24];
  for (const a of [-axle, axle]) {
    sections.push(a - 0.39);
    for (let j = 0; j <= 12; j++) sections.push(a - 0.374 * Math.cos((j * Math.PI) / 12));
    sections.push(a + 0.39);
  }
  sections.push(L - 0.24, L - 0.09, L);
  // The driveable estate keeps both wings and lamps, with a clear
  // footwell and door opening in place of the solid middle section.
  const gap = openCab ? sections.findIndex((x) => x > 0) : -2;
  const verts: number[] = [],
    indices: number[] = [];
  for (const [i, x] of sections.entries()) {
    const end = Math.max(0, Math.abs(x) - L + 0.26) / 0.26;
    const dx = Math.abs(Math.abs(x) - axle);
    const low = dx <= 0.375 ? 0.326 + Math.sqrt(Math.max(0, 0.375 ** 2 - dx ** 2)) : 0.188;
    const width = 0.883 - 0.127 * end ** 2;
    const top = 0.896 - 0.09 * end - (0.065 * x) / L;
    const ring = [
      [0, top],
      [0.78, top - 0.009],
      [0.94, top - 0.043],
      [0.994, top - 0.095],
      [1, low + 0.043],
      [0.945, low],
      [0.69, low],
      [0.69, 0.184],
      [0, 0.184],
    ];
    const outline = [
      ...ring,
      ...ring
        .slice(1, -1)
        .reverse()
        .map(([z, y]) => [-z, y]),
    ];
    const count = outline.length;
    for (const [j, [z, y]] of outline.entries()) {
      verts.push(x, y, z * width);
      if (i && i !== gap) {
        const a = (i - 1) * count + j,
          b = (i - 1) * count + ((j + 1) % count);
        indices.push(a, b, a + count, b, b + count, a + count);
      }
    }
    if (i === 0 || i === sections.length - 1 || i === gap || i === gap - 1)
      for (let k = 1; k < count - 1; k++) {
        const a = i * count;
        const end = i !== 0 && i !== gap;
        indices.push(a, a + k + (end ? 0 : 1), a + k + (end ? 1 : 0));
      }
  }
  const shell = new T.BufferGeometry();
  shell.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  shell.setIndex(indices);
  shell.computeVertexNormals();
  paint(shell, body, F.paintwork);
  if (!openCab) box(0, 0.235, 0, 2 * L - 0.25, 0.156, 1.31, rubber, F.rubber);
  // Taper both windshields and curve the cabin inward at the roof.
  const back = van ? -2.28 : [-1.838, -2.015, -1.778, -2.128][v],
    front = van ? 1.87 : [1.341, 1.313, 1.489, 1.335][v];
  const rearTop = van ? -2.25 : [-1.408, -1.595, -0.908, -1.81][v],
    frontTop = van ? 1.37 : [0.662, 0.57, 0.539, 0.632][v];
  const mid = (rearTop + frontTop) / 2;
  if (!openCab) {
    const cabin = new T.BoxGeometry(2, 1, 2, 4, 1, 4),
      p = cabin.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) + 0.5,
        q = p.getX(i),
        z = p.getZ(i);
      const length = T.MathUtils.lerp(front - back, frontTop - rearTop, t);
      p.setXYZ(
        i,
        T.MathUtils.lerp((front + back) / 2, mid, t) + q * (length * 0.5 - 0.053 * z * z),
        0.846 + t * (h - 0.866) + 0.032 * t * (1 - z * z),
        z * (0.828 - t * (van ? 0.04 : 0.134) - 0.028 * q * q),
      );
    }
    cabin.computeVertexNormals();
    paint(cabin, '#152331', F.glass);
    if (!van && v !== 2) {
      paint(panel(0.238, 0.062, 1.348, 0.027).translate(rearTop - 0.068, h + 0.015, 0), body, F.paintwork);
      box(rearTop - 0.181, h + 0.009, 0, 0.022, 0.031, 0.632, '#c91218', F.tailLight);
    }
    paint(
      panel(frontTop - rearTop + 0.09, 0.098, van ? 1.59 : 1.407, 0.045).translate(mid, h - 0.013, 0),
      body,
      F.paintwork,
    );
    if (van) box(-0.87, 1.43, 0, 2.88, 1.37, 1.7, body, F.paintwork);
    if (kind === 'taxi') box(0, h + 0.107, 0, 0.49, 0.15, 0.19, '#ecb839', F.paintwork);
    for (const side of sides) {
      const z = side * 0.833,
        topZ = side * (van ? 0.789 : 0.692);
      for (const [x, u] of [
        [back + 0.05, rearTop + 0.04],
        [front - 0.055, frontTop - 0.045],
        [van ? 0.57 : -0.24, van ? 0.57 : -0.29],
      ]) {
        rod(
          [x, 0.849, z * 0.963],
          [u, h - 0.035, topZ * 0.975],
          x === -0.24 ? 0.071 : 0.057,
          x === -0.24 ? dark : body,
          8,
        );
      }
      rod([back, 0.87, z], [front, 0.87, z], 0.024, trim);
      rod([back + 0.079, 0.933, z * 0.977], [front - 0.101, 0.933, z * 0.977], 0.012, rim);
      rod([rearTop, h - 0.054, topZ], [frontTop, h - 0.054, topZ], 0.023, dark);
      if (v % 2 && !van) {
        for (const x of [-1.17, 0.399]) box(x, h + 0.066, side * 0.546, 0.121, 0.092, 0.065, trim);
        rod([-1.26, h + 0.117, side * 0.546], [0.46, h + 0.117, side * 0.546], 0.025, rim);
      }
      box(0, 0.251, side * 0.862, 2 * axle - 0.77, 0.084, 0.063, trim, F.rubber);
      if (v === 1 || van) box(0, 0.335, side * 0.884, 2 * axle - 0.78, 0.031, 0.016, trim);
      if (near) {
        for (const x of [-axle + 0.396, -0.229, axle - 0.398]) {
          rod([x, 0.292, 0.886 * side], [x, 0.79, 0.877 * side], 0.007, dark, 4);
          rod([x, 0.79, 0.877 * side], [x - 0.026, 0.875, 0.836 * side], 0.007, dark, 4);
        }
        for (const x of [-0.84, -0.066]) {
          box(x, 0.731, side * 0.877, 0.204, 0.062, 0.025, dark);
          box(x, 0.744, side * 0.898, 0.171, 0.033, 0.036, rim, F.chrome);
        }
        rod([0.882, 0.914, z], [0.815, 0.965, 0.949 * side], 0.022, dark);
        paint(panel(0.174, 0.114, 0.154, 0.04).translate(0.82, 0.98, side * 0.942), body, F.paintwork);
        box(0.732, 0.979, side * 0.942, 0.011, 0.076, 0.114, rim, F.glass);
      }
    }
  }
  for (const side of sides) {
    for (const x of [-axle, axle]) {
      const y = tyreRadius;
      if (!rolling) wheel(m, x, y, side, near);
      if (near) paint(new T.TorusGeometry(0.374, 0.016, 5, 24, Math.PI).translate(x, y, 0.887 * side), trim, F.rubber);
    }
  }
  for (const s of sides) {
    const x = s * L;
    paint(panel(0.2, 0.19, 1.598, 0.068).translate(x - s * 0.052, 0.315, 0), trim, F.rubber);
    const head = s > 0;
    const lensY = head ? 0.658 : 0.72;
    if (head) {
      paint(panel(0.094, 0.237, 0.784, 0.04).translate(x, 0.575, 0), dark, F.rubber);
      for (let i = 0; i < 4; i++) box(x + 0.054, 0.518 + 0.047 * i, 0, 0.024, 0.009, 0.73, trim, F.chrome);
    } else {
      paint(panel(0.052, 0.109, 1.28, 0.022).translate(x - 0.007, lensY, 0), dark, F.glass);
      if (v === 1 || v === 2) box(x - 0.04, lensY, 0, 0.019, 0.02, 0.938, '#da1725', F.tailLight);
      box(x - 0.022, 0.597, 0, 0.047, 0.061, 0.125, rim, F.chrome);
    }
    for (const e of sides) {
      const z = 0.578 * e;
      const light = head ? F.headlamp : F.tailLight;
      const color = head ? lens : '#ed1122';
      paint(
        panel(0.124, 0.132, 0.408, 0.045).translate(x - 0.028 * s, lensY, z),
        head ? '#202932' : '#70151c',
        F.glass,
      );
      box(x + 0.04 * s, lensY + 0.026, z, 0.019, 0.022, 0.344, color, light);
      box(x + 0.04 * s, lensY - 0.014, z + 0.161 * e, 0.019, 0.064, 0.021, color, light);
      if (near) {
        box(x + 0.041 * s, lensY - 0.025, z - 0.019 * e, 0.014, 0.026, 0.188, color, light);
        if (head) box(x + 0.043 * s, lensY - 0.025, z - 0.144 * e, 0.016, 0.045, 0.045, lens, light);
      }
      paint(
        panel(0.29, 0.048, 0.042, 0.016)
          .rotateY(-s * e * 0.282)
          .translate(x - 0.121 * s, lensY + 0.022, 0.792 * e),
        color,
        light,
      );
    }
    {
      box(x + s * 0.059, 0.448, 0, 0.022, 0.134, 0.521, '#e3dfce');
      box(x + s * 0.073, 0.448, 0.235 * s, 0.011, 0.127, 0.045, '#31579b');
      if (near)
        for (let i = 0; i < 23; i++)
          if (i % 6 !== 0)
            box(x + s * 0.073, 0.446, s * (0.205 - i * 0.018), 0.009, i % 3 ? 0.07 : 0.05, 0.009, '#8d2934');
    }
  }
  if (near && !van && !openCab) {
    for (const s of sides) {
      rod([rearTop - 0.091, h - 0.049, s * 0.655], [back + 0.042, 0.892, s * 0.791], 0.023, trim);
      rod([frontTop + 0.014, h - 0.05, s * 0.659], [front - 0.054, 0.892, s * 0.794], 0.025, dark);
    }
    const wind = (t: number, z: number): Point => [
      front + (frontTop - front) * t - 0.055 * Math.abs(z) + 0.014,
      0.846 + t * (h - 0.866),
      z,
    ];
    for (const s of [-1, 1]) rod(wind(0.04, 0.31 * s), wind(0.155, 0.31 * s - 0.41), 0.012, rubber);
  }
  return m.finish();
}

// A single tyre centred at the origin, mirrored on the left side.
// Parked models bake the same geometry directly into their body.
export const halfTrack = 0.766;
export function rollingTyre() {
  const m = propModel();
  wheel(m, 0, 0, 1, true);
  return m.finish().translate(0, 0, -halfTrack);
}
function wheel(m: ReturnType<typeof propModel>, x: number, y: number, side: number, near: boolean) {
  const { paint, box } = m;

  const ring = (r: number, t: number, out: number, c: string, f: number) =>
    paint(new T.TorusGeometry(r, t, near ? 8 : 5, near ? 36 : 20).translate(x, y, side * out), c, f);
  const hub = (r: number, d: number, out: number, c: string, f: number) =>
    paint(new T.CylinderGeometry(r, r, d, near ? 32 : 16).rotateX(Math.PI / 2).translate(x, y, side * out), c, f);
  hub(0.318, 0.198, halfTrack, rubber, F.rubber);
  ring(0.274, 0.052, 0.819, rubber, F.rubber);
  hub(0.214, 0.018, 0.87, trim, F.chrome);
  ring(0.203, 0.015, 0.885, rim, F.chrome);
  hub(0.067, 0.041, 0.901, rim, F.chrome);
  if (!near) return;
  ring(0.237, 0.004, 0.858, '#454648', F.rubber);
  ring(0.169, 0.008, 0.882, dark, F.chrome);
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5;
    paint(
      new T.BoxGeometry(0.152, 0.033, 0.036)
        .rotateZ(a + 0.14)
        .translate(x + 0.132 * Math.cos(a), y + 0.132 * Math.sin(a), side * 0.895),
      rim,
      F.chrome,
    );
    if (i % 2 === 0) box(x + 0.044 * Math.cos(a), y + 0.044 * Math.sin(a), side * 0.925, 0.018, 0.018, 0.009, dark);
  }
  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI) / 18;
    paint(
      new T.BoxGeometry(0.012, 0.026, 0.148)
        .rotateX(0.18)
        .rotateZ(a)
        .translate(x + 0.319 * Math.cos(a), y + 0.319 * Math.sin(a), side * 0.759),
      '#343537',
      F.rubber,
    );
  }
}

// A single rigid plane through the four tyre contacts. Averaging the two
// axle slopes keeps the chassis steady across a terrain triangle seam.
export function parkVehicle(
  matrix: T.Matrix4,
  kind: Vehicle,
  variant: number,
  x: number,
  z: number,
  yaw: number,
  floor: (x: number, z: number) => number,
) {
  const a = axleOffset(kind, variant),
    b = 0.819;
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const h = (u: number, v: number) => floor(x + c * u + s * v, z - s * u + c * v);
  const fl = h(a, -b),
    fr = h(a, b),
    rl = h(-a, -b),
    rr = h(-a, b);
  const pitch = Math.atan((fl + fr - rl - rr) / (4 * a));
  const roll = Math.atan((fl + rl - fr - rr) / (4 * b));
  matrix.makeRotationFromEuler(new T.Euler(roll, yaw, pitch, 'YZX')).setPosition(x, (fl + fr + rl + rr) / 4, z);
}
