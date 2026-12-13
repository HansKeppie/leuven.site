import * as T from 'three';
import { finish as F, propModel, bevel } from './livingFinish.ts';
type Point = [number, number, number];
const rubber = '#242628',
  rim = '#bac1c1',
  dark = '#252b30',
  trim = '#53585e',
  mud = '#805137',
  lens = '#d4dfd9';
const sides = [-1, 1];
export function vehicle(kind: 'car' | 'van' | 'taxi', v: number, near: boolean) {
  const m = propModel(near),
    { box, paint, rod } = m;
  const van = kind === 'van';
  const body = van ? '#dedbc6' : kind === 'taxi' ? '#d5bb78' : ['#b2b9ae', '#804743', '#446e80', '#9c4033'][v];
  const L = van ? 2.4 : 2.13,
    h = van ? 2.13 : 1.41 + (v % 2) * 0.06,
    axle = L - 0.72;
  const panel = (w: number, y: number, d: number, r: number) => bevel(w, y, d, r);
  // Loft the sill, shoulder and bonnet together. Lower rings rise over each tyre.
  const sections = [-L, -L + 0.09, -L + 0.24];
  for (const a of [-axle, axle]) {
    sections.push(a - 0.39);
    for (let j = 0; j <= 12; j++) sections.push(a - 0.374 * Math.cos((j * Math.PI) / 12));
    sections.push(a + 0.39);
  }
  sections.push(L - 0.24, L - 0.09, L);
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
      if (i) {
        const a = (i - 1) * count + j,
          b = (i - 1) * count + ((j + 1) % count);
        indices.push(a, b, a + count, b, b + count, a + count);
      }
    }
    if (i === 0 || i === sections.length - 1)
      for (let k = 1; k < count - 1; k++) {
        const a = i * count;
        indices.push(a, a + k + (i ? 0 : 1), a + k + (i ? 1 : 0));
      }
  }
  const shell = new T.BufferGeometry();
  shell.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  shell.setIndex(indices);
  shell.computeVertexNormals();
  paint(shell, body, F.enamel);
  box(0, 0.235, 0, 2 * L - 0.25, 0.156, 1.31, rubber, F.rubber);
  // Taper both windshields and curve the cabin inward at the roof.
  const back = van ? -2.28 : -1.72,
    front = van ? 1.87 : 1.37;
  const rearTop = van ? -2.25 : v % 2 ? -1.42 : -1.16,
    frontTop = van ? 1.37 : 0.625;
  const mid = (rearTop + frontTop) / 2;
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
      0.846 + t * (h - 0.866),
      z * (0.828 - t * (van ? 0.04 : 0.134) - 0.028 * q * q),
    );
  }
  cabin.computeVertexNormals();
  paint(cabin, '#283944', F.glass);
  paint(
    panel(frontTop - rearTop + 0.09, 0.098, van ? 1.59 : 1.407, 0.045).translate(mid, h - 0.013, 0),
    body,
    F.enamel,
  );
  if (van) box(-0.87, 1.43, 0, 2.88, 1.37, 1.7, body, F.enamel);
  if (kind === 'taxi') box(0, 1.573, 0, 0.49, 0.15, 0.19, '#ecb839', F.enamel);
  for (const side of sides) {
    const z = side * 0.833,
      topZ = side * (van ? 0.789 : 0.692);
    for (const [x, u] of [
      [back + 0.05, rearTop + 0.04],
      [front - 0.055, frontTop - 0.045],
      [van ? 0.57 : -0.24, van ? 0.57 : -0.29],
    ]) {
      rod([x, 0.849, z * 0.963], [u, h - 0.035, topZ * 0.975], 0.056, body, 8);
    }
    rod([back, 0.87, z], [front, 0.87, z], 0.024, trim);
    rod([back + 0.079, 0.933, z * 0.977], [front - 0.101, 0.933, z * 0.977], 0.012, rim);
    rod([rearTop, h - 0.054, topZ], [frontTop, h - 0.054, topZ], 0.023, dark);
    if (v % 2 && !van) {
      for (const x of [-1.17, 0.399]) box(x, h + 0.066, side * 0.546, 0.121, 0.092, 0.065, trim);
      rod([-1.26, h + 0.117, side * 0.546], [0.46, h + 0.117, side * 0.546], 0.025, rim);
    }
    box(0, 0.251, side * 0.862, 2 * axle - 0.77, 0.084, 0.063, trim, F.rubber);
    box(0, 0.414, side * 0.884, 2 * axle - 0.78, 0.038, 0.016, dark);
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
      paint(panel(0.174, 0.114, 0.154, 0.04).translate(0.82, 0.98, side * 0.942), body, F.enamel);
      box(0.732, 0.979, side * 0.942, 0.011, 0.076, 0.114, rim, F.glass);
      for (let i = 0; i < 6; i++)
        rod(
          [-0.64 + i * 0.056, 0.517 - i * 0.011, z * 1.065],
          [-0.17 + i * 0.043, 0.461 - i * 0.01, z * 1.065],
          0.0035,
          i % 2 ? mud : rim,
          4,
        );
    }
    for (const x of [-axle, axle]) {
      const y = 0.326;
      const ring = (r: number, t: number, out: number, c: string, f: number) =>
        paint(new T.TorusGeometry(r, t, near ? 8 : 5, near ? 36 : 20).translate(x, y, side * out), c, f);
      const hub = (r: number, d: number, out: number, c: string, f: number) =>
        paint(new T.CylinderGeometry(r, r, d, near ? 32 : 16).rotateX(Math.PI / 2).translate(x, y, side * out), c, f);
      hub(0.318, 0.198, 0.766, rubber, F.rubber);
      ring(0.274, 0.052, 0.819, rubber, F.rubber);
      hub(0.214, 0.018, 0.87, trim, F.chrome);
      ring(0.203, 0.015, 0.885, rim, F.chrome);
      hub(0.067, 0.041, 0.901, rim, F.chrome);
      if (!near) continue;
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
      paint(new T.TorusGeometry(0.374, 0.016, 5, 24, Math.PI).translate(x, y, 0.887 * side), trim, F.rubber);
    }
  }
  for (const s of sides) {
    const x = s * L;
    paint(
      panel(0.2, 0.19, 1.598, 0.068)
        .translate(x - s * 0.052, 0.315, 0),
      trim,
      F.rubber,
    );
    box(x, 0.59, 0, 0.094, 0.265, 0.88, dark);
    for (let i = 0; i < 6; i++)
      box(x + 0.054 * s, 0.476 + 0.041 * i, 0, 0.024, 0.014, 0.85, trim, F.chrome);
    for (const e of sides) {
      const z = 0.596 * e;
      const c = s === 1 ? lens : '#ac211c';
      paint(panel(0.126, 0.171, 0.391, 0.047).translate(x - 0.03 * s, 0.644, z), c, F.glass);
      box(x + 0.035 * s, 0.608, z, 0.021, 0.036, 0.305, '#d7842b', F.glass);
      for (const offset of [-0.079, 0.079])
        paint(
          new T.CylinderGeometry(0.049, 0.049, 0.024, 12)
            .rotateZ(Math.PI / 2)
            .translate(x + 0.035 * s, 0.68, z + offset),
          s > 0 ? '#edf0da' : '#e54229',
          F.glass,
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
  if (near && !van) {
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
