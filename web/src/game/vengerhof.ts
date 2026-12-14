import * as T from 'three';
import { hofX, hofZ, house77a } from '../../../shared/vengerhof.ts';
import { streetModel } from './streetModel.ts';

export const hofWalls = [
  { name: '77A', edge: [-13.125, 7.625, -22.6875, 2.9375] },
  { name: '77A east', edge: [-17.4375, 16.3125, -13.125, 7.625] },
  { name: '77A west', edge: [-22.6875, 2.9375, -27, 11.625] },
  { name: '77', edge: [7.125, 18.75, 2.125, 16] },
  { name: '77 west', edge: [2.125, 16, -7.4375, 33.1875] },
  { name: '77 east', edge: [4.1875, 24.125, 7.125, 18.75] },
  { name: '77 rear wing', edge: [12.0625, 28.4375, 4.1875, 24.125] },
] as const;
export function hofFront({ name, edge: [x, z, u, v] }: (typeof hofWalls)[number]) {
  const newer = name.startsWith('77A');
  const h = newer ? house77a.eaves : 3.5,
    w = Math.hypot(u - x, v - z);
  const shell = streetModel(),
    glass = streetModel();
  const { box, rod } = shell;
  const iron = '#3c4246',
    cap = '#afa998',
    wood = '#775744',
    trim = newer ? iron : '#e1dac6',
    brick = newer ? '#d4cbb8' : '#ae6341';
  box(0, 0.5 * h - 0.175, 0.048, w, h + 0.35, 0.148, brick, 1);
  box(0, 0.078, 0.115, w + 0.187, 0.517, 0.118, '#65625d');
  box(0, h - 0.154, 0.115, w + 0.32, 0.317, 0.55, trim);
  box(0, h - 0.054, 0.414, w + 0.424, 0.149, 0.106, iron);
  const pipe = w / 2 - 0.128;
  rod([pipe, -0.07, 0.186], [pipe, h - 0.424, 0.186], 0.062, iron);
  rod([pipe, h - 0.424, 0.186], [pipe, h - 0.083, 0.401], 0.065, iron);
  function window(t: number, width: number, base: number, height: number, count: number) {
    const y = base + height / 2;
    box(t, y, 0.138, width + 0.169, height + 0.171, 0.121, iron);
    box(t, y, 0.188, width, height, 0.134, trim);
    for (let j = 0; j < count; j++) {
      const a = t + width * ((j + 0.5) / count - 0.5);
      glass.box(a, y, 0.257, width / count - 0.074, height - 0.111, 0.023, '#385162');
      if (!newer) box(a, y + 0.291, 0.274, width / count, 0.061, 0.041, trim);
    }
    box(t, base - 0.077, 0.222, width + 0.32, 0.123, 0.329, cap);
    if (!newer) {
      for (const side of [-1, 1]) {
        const a = t + side * (width / 2 + 0.319);
        box(a, y, 0.19, 0.433, height + 0.063, 0.11, '#405544');
        for (let j = 0; j < 12; j++) box(a, base + (height * (j + 0.45)) / 12, 0.246, 0.375, 0.072, 0.036, '#536454');
      }
    }
  }
  function entry(t: number) {
    box(t, 1.161, 0.19, 1.413, 2.498, 0.194, trim);
    box(t, 1.152, 0.3, 1.247, 2.289, 0.103, iron);
    for (let i = 0; i < 7; i++) box(t - 0.457 + 0.121 * i, 1.123, 0.368, 0.116, 2.126, 0.053, wood);
    glass.box(t + 0.427, 1.117, 0.365, 0.216, 2.104, 0.029, '#405b6e');
    box(t + 0.214, 1.151, 0.438, 0.046, 0.74, 0.077, cap);
    box(t - 0.159, 0.76, 0.412, 0.416, 0.043, 0.058, iron);
    box(t, 0.013, 0.323, 1.56, 0.207, 0.885, cap);
    box(t, 2.454, 0.484, 1.82, 0.129, 1.057, iron);
  }
  if (name === '77A west' || name === '77A east') {
    // Carry the brick up to the ridge on both gable ends.
    const top = h + house77a.rise;
    const gable = new T.BufferGeometry();
    gable.setAttribute('position', new T.Float32BufferAttribute([-w / 2, h, 0.08, w / 2, h, 0.08, 0, top, 0.08], 3));
    gable.computeVertexNormals();
    shell.paint(gable, brick, 1);
    for (const side of [-1, 1]) rod([(side * w) / 2, h, 0.11], [0, top, 0.11], 0.081, iron, 8);
  }
  if (name === '77A') {
    entry(3.92);
    window(0.971, 3.349, 0.529, 1.942, 3);
    window(-3.06, 2.732, 1.31, 1.155, 3);
    // Three skylights set into the garden pitch, opposite the road.
    const half = 4.845,
      pitch = Math.atan2(house77a.rise, half);
    for (const a of [-2.888, -0.48, 2.34]) {
      for (const frame of [true, false]) {
        const pane = new T.BoxGeometry(frame ? 1.14 : 0.966, frame ? 0.131 : 0.049, frame ? 1.641 : 1.482);
        pane.rotateX(-pitch).translate(a, h + house77a.rise * 0.561 + (frame ? 0.076 : 0.157), -half * 1.439);
        shell.paint(pane, frame ? '#737578' : '#354658');
      }
    }
  } else if (name === '77') {
    entry(1.38);
    window(-1.095, 1.571, 0.716, 1.792, 2);
    // Hipped front projection, meeting the pitched rear wing.
    const corner = w / 2 + 0.279;
    const positions: number[] = [];
    const eaves = [
      [-corner, h, 0.391],
      [corner, h, 0.391],
      [corner, h, -6.27],
      [-corner, h, -6.27],
    ];
    const front = [0, h + 2.55, -1.69],
      back = [0, h + 2.55, -6.27];
    const [a, b, c, d] = eaves;
    for (const p of [a, b, front, b, c, back, b, back, front, d, a, front, d, front, back, d, back, c])
      positions.push(...p);
    const roof = new T.BufferGeometry();
    roof.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    roof.computeVertexNormals();
    shell.paint(roof, '#a05137');
    rod([0, h + 2.56, -1.69], [0, h + 2.56, -6.28], 0.114, '#90432b');
    for (const s of [-1, 1]) rod([s * corner, h, 0.39], [0, h + 2.56, -1.69], 0.094, '#994b34');
  } else if (name === '77 rear wing') {
    window(-2.01, 2.532, 0.816, 1.631, 3);
    window(2.06, 2.435, 0.816, 1.631, 3);
  } else if (name === '77A west') {
    window(-1.428, 4.282, 0.41, 2.208, 4);
    window(2.638, 1.49, 0.738, 1.736, 2);
  } else if (name === '77A east') {
    window(-2.9, 1.91, 0.714, 1.937, 2);
    box(1.48, 1.194, 0.153, 4.357, 2.58, 0.129, iron);
    for (let i = 0; i < 9; i++) box(1.48, 0.154 + i * 0.268, 0.241, 4.168, 0.252, 0.071, '#716960');
  } else if (name === '77 west') {
    for (let j = 0; j < 5; j++) window((j - 2) * 3.916, 1.778, 0.842, 1.656, 2);
  } else {
    window(-0.18, 2.93, 0.621, 1.842, 3);
  }
  return {
    label: 'Oudebaan ' + name,
    x: hofX + (x + u) / 2,
    z: hofZ + (z + v) / 2,
    base: newer ? house77a.base : 47.0625,
    angle: -Math.atan2(v - z, u - x),
    body: shell.finish(),
    glass: glass.finish(),
  };
}
