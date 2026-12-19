import { bicycle } from './livingCycles.ts';
import { vehicle } from './livingVehicles.ts';
import * as T from 'three';
import { propModel, finish as F } from './livingFinish.ts';
import type { Furniture } from '../../../shared/livingCity.ts';

const grey = '#929d9e',
  steel = '#465251',
  black = '#242729',
  cream = '#ede8d3',
  red = '#b5392d',
  blue = '#21559b';
const sides = [-1, 1];
export function streetObject(kind: Furniture, v: number, near = true, missing = 0) {
  const m = propModel(near),
    { paint, rod, disk, box, finish } = m;
  const wood = v ? '#bc9156' : '#856046';
  function hoop(x: number, y: number, z: number, r: number, t: number, color: string, bend = 0) {
    paint(new T.TorusGeometry(r, t, 5, 20).rotateY(bend).translate(x, y, z), color);
  }
  const bike = (z: number, style: number, cargo = false) => bicycle(m, z, style, cargo, near, false);
  switch (kind) {
    case 'rack':
      for (const s of sides) {
        for (const x of [-0.64, 0.64]) rod([x, 0, s * 0.31], [x, 0.71, s * 0.31], 0.024, grey, 6, F.chrome);
        rod([-0.64, 0.71, s * 0.31], [0.64, 0.71, s * 0.31], 0.024, grey, 6, F.chrome);
      }
      if (!(missing & 1)) bike(-0.56, v);
      if (!(missing & 2)) bike(0.02, 2);
      if (v && !(missing & 4)) bike(0.59, 3);
      break;
    case 'fallen':
    case 'bike':
    case 'cargo':
      bike(0, v, kind === 'cargo');
      break;
    case 'hedge':
      for (let j = 0; j < 7; j++)
        paint(
          new T.SphereGeometry(1, 9, 6).scale(0.27, 0.406, 0.32).translate(j * 0.19 - 0.57, 0.38, 0),
          j % 2 ? '#52683c' : '#4c6339',
        );
      if (near)
        for (let i = 0; i < 136; i++) {
          const angle = i * 2.4,
            x = 1.19 * (((i * 41) % 137) / 136 - 0.5);
          paint(
            new T.SphereGeometry(1, 5, 3)
              .scale(0.098, 0.046, 0.069)
              .rotateZ(i)
              .translate(x, 0.38 + 0.39 * Math.cos(angle), 0.305 * Math.sin(angle)),
            ['#5e723b', '#475d38', '#728344'][i % 3],
          );
        }
      break;
    case 'picnic':
      for (const s of sides) {
        box(0, 0.44, 0.64 * s, 1.97, 0.071, 0.25, wood, F.wood);
        for (const z of sides) rod([0.72 * s, 0, 0.71 * z], [0.72 * s, 0.74, 0.19 * z], 0.056, steel);
        box(0.72 * s, 0.393, 0, 0.079, 0.067, 1.46, wood, F.wood);
      }
      for (let j = -2; j <= 2; j++) box(0, 0.751, j * 0.151, 2, 0.07, 0.142, wood, F.wood);
      break;
    case 'stack':
      for (let i = 0; i < 5; i++) {
        box(0, 0.43 + i * 0.09, 0, 0.48, 0.054, 0.49, wood, F.wood);
        box(0, 0.675 + i * 0.09, -0.22, 0.48, 0.36, 0.045, wood, F.wood);
        for (const x of sides)
          for (const z of sides) box((0.22 + i * 0.012) * x, 0.21 + i * 0.09, 0.21 * z, 0.033, 0.42, 0.033, steel);
      }
      break;
    case 'taxi':
    case 'van':
    case 'car':
      return vehicle(kind, v, near);
    case 'wheelie':
    case 'litterBin': {
      const rolling = kind === 'wheelie',
        w = rolling ? 0.62 : 0.46;
      const c = rolling ? (v ? '#425d4a' : '#43484a') : steel;
      const tub = new T.BoxGeometry(w, 0.86, w, 1, 1, 1);
      const points = tub.getAttribute('position');
      for (let i = 0; i < points.count; i++)
        if (points.getY(i) < 0) {
          points.setX(i, points.getX(i) * 0.83);
          points.setZ(i, points.getZ(i) * 0.83);
        }
      tub.computeVertexNormals();
      paint(tub.translate(0, 0.48, 0), c, F.enamel);
      box(0, 0.881, 0, w + 0.022, 0.036, w + 0.029, black);
      for (const s of sides) {
        for (const u of [-1, 1])
          rod([s * w * 0.346, 0.112, u * w * 0.42], [s * w * 0.413, 0.873, u * w * 0.506], 0.013, c);
        box(s * (w / 2 + 0.011), 0.806, -w * 0.31, 0.034, 0.15, 0.13, steel);
        if (near)
          for (let i = 0; i < 3; i++) box(s * 0.054, 0.541 + 0.016 * i, w / 2 + 0.011, 0.049, 0.006, 0.003, steel);
      }

      box(0, 0.96, 0, w + 0.047, 0.096, w + 0.04, c);
      if (rolling) {
        for (const s of sides)
          paint(
            new T.CylinderGeometry(0.104, 0.104, 0.079, 10).rotateZ(Math.PI / 2).translate(s * 0.315, 0.105, -0.2),
            black,
          );
        rod([-0.326, 1.015, -0.246], [0.326, 1.015, -0.246], 0.037, black, 12);
        for (const x of [-0.21, 0.21]) {
          rod([x, 0.96, -0.27], [x, 1.06, -0.27], 0.028, c);
          box(x, 1.024, 0.016, 0.029, 0.031, 0.433, c);
        }
        box(0, 1.013, 0.248, 0.199, 0.052, 0.09, black);
      } else box(0, 0.788, 0.232, 0.36, 0.16, 0.017, black);
      box(0, 0.55, w / 2 + 0.005, 0.12, 0.08, 0.008, cream);
      break;
    }
    case 'cabinet':
      box(0, 0.603, 0, 1.09, 1.173, 0.47, v ? '#7b877c' : '#a7a894', F.enamel);
      box(0, 0.063, 0, 1.028, 0.126, 0.475, steel, F.rust);
      box(0, 1.204, 0, 1.107, 0.046, 0.493, grey, F.enamel);
      for (const side of sides) {
        for (const h of [0.236, 0.714, 1.081]) disk(0.518 * side, h, 0.235, 0.017, 0.017, 0.081, steel, 8, F.chrome);
        for (const y of [0.14, 1.132]) box(0.265 * side, y, 0.237, 0.491, 0.007, 0.006, steel);
        box(0.504 * side, 0.634, 0.237, 0.006, 0.99, 0.004, steel);
      }
      box(-0.213, 0.678, 0.24, 0.153, 0.083, 0.005, cream);
      for (let i = 0; i < 11; i++) box(-0.27 + i * 0.011, 0.68, 0.244, i % 2 ? 0.003 : 0.006, 0.044, 0.005, steel);
      box(0, 0.6, 0.24, 0.012, 1.16, 0.009, steel);
      for (const s of sides)
        for (let i = 0; i < 6; i++) box(s * 0.3, 0.84 + i * 0.046, 0.24, 0.33, 0.017, 0.009, steel);
      box(0.07, 0.6, 0.25, 0.06, 0.12, 0.03, black);
      break;
    case 'hydrant':
      disk(0, 0.35, 0, 0.123, 0.14, 0.7, red);
      for (const y of [0.062, 0.34, 0.642]) {
        disk(0, y, 0, 0.15, 0.15, 0.036, red, 16, F.enamel);
        if (near)
          for (let i = 0; i < 8; i++)
            disk(0.132 * Math.cos(i * 0.785), y + 0.025, 0.132 * Math.sin(i * 0.785), 0.016, 0.016, 0.029, steel, 6);
      }
      for (const side of sides) rod([side * 0.177, 0.48, 0], [side * 0.229, 0.48, 0], 0.099, steel, 12);
      disk(0, 0.72, 0, 0.073, 0.15, 0.14, red);
      rod([-0.2, 0.48, 0], [0.2, 0.48, 0], 0.084, grey);
      break;
    case 'post':
      if (v) {
        box(0.028, 0.69, 0.085, 0.043, 0.033, 0.014, grey);
        disk(0, 0.12, 0, 0.107, 0.113, 0.055, '#814a2b');
      }
      disk(0, 0.45, 0, 0.078, 0.106, 0.9, steel);
      disk(0, 0.8, 0, 0.09, 0.09, 0.07, cream);
      break;
    case 'meter':
    case 'sign': {
      const h = kind === 'sign' ? 2.31 : 1.28;
      disk(0, h / 2, 0, 0.046, 0.056, h, grey);
      box(0, h, 0, 0.39, 0.49, kind === 'sign' ? 0.057 : 0.3, blue);
      // Parking sign and coin slot.
      const z = kind === 'sign' ? 0.032 : 0.155;
      box(-0.068, h, z, 0.045, 0.32, 0.01, cream);
      hoop(0.008, h + 0.066, z, 0.079, 0.023, cream);
      if (kind === 'meter') box(0.02, h - 0.19, z, 0.13, 0.024, 0.016, black);
      break;
    }
    case 'menu':
      for (const s of sides)
        paint(new T.BoxGeometry(0.61, 1.09, 0.04).rotateX(s * 0.22).translate(0, 0.54, -s * 0.12), wood, F.wood);
      paint(new T.BoxGeometry(0.55, 0.88, 0.03).rotateX(-0.22).translate(0, 0.59, 0.14), black);
      for (let i = 0; i < 7; i++) box(0, 0.38 + i * 0.08, 0.214 - i * 0.018, i % 2 ? 0.28 : 0.41, 0.014, 0.016, cream);
      break;
    case 'crates':
      for (let i = 0; i < 2; i++) {
        box(0, 0.134 + i * 0.27, 0, 0.76, 0.244, 0.45, v ? red : '#637846');
        for (const s of sides) box(s * 0.216, 0.16 + i * 0.27, 0.228, 0.2, 0.055, 0.021, black);
      }
      for (let i = -2; i <= 2; i++) disk(i * 0.131, 0.538, 0, 0.03, 0.046, 0.109, '#535632');
      break;
    case 'table':
      disk(0, 0.74, 0, 0.43, 0.43, 0.054, wood, F.wood);
      disk(0, 0.39, 0, 0.046, 0.068, 0.77, steel);
      for (const s of sides) {
        if (v && s === 1) {
          box(0.69, 0.24, 0.1, 0.45, 0.46, 0.057, wood, F.wood);
          box(0.89, 0.24, -0.11, 0.05, 0.46, 0.43, wood, F.wood);
          for (const x of [-0.18, 0.18]) for (const y of [0.07, 0.41]) box(0.69 + x, y, 0.34, 0.04, 0.04, 0.44, steel);
          continue;
        }
        box(0.74 * s, 0.46, 0, 0.45, 0.06, 0.46, wood, F.wood);
        box(0.94 * s, 0.72, 0, 0.05, 0.43, 0.46, wood, F.wood);
        for (const x of sides) for (const z of sides) box(0.74 * s + x * 0.18, 0.22, z * 0.17, 0.04, 0.44, 0.04, steel);
        disk(s * 0.23, 0.84, 0.13, 0.044, 0.035, 0.15, '#c6af7b');
      }
      disk(0, 1.22, 0, 0.019, 0.02, 2.44, grey);
      disk(0, 2.347, 0, 0.08, 1.02, 0.29, v ? cream : red, 8);
      disk(0.11, 0.79, -0.08, 0.067, 0.067, 0.038, steel);
      break;
    case 'guard':
      for (const x of sides)
        for (const z of sides) {
          box(0.4 * x, 0.96, 0.4 * z, 0.043, 1.92, 0.043, steel);
          box(0.4 * x, 1.65, 0, 0.037, 0.06, 0.84, steel);
          box(0, 1.65, 0.4 * z, 0.84, 0.06, 0.037, steel);
        }
      break;
    case 'skip':
      box(0, 0.67, 0, 3.45, 1.16, 1.74, '#b67329');
      for (let i = -3; i <= 3; i++) box(i * 0.49, 0.68, 0, 0.059, 1.2, 1.8, wood, F.wood);
      box(0, 1.26, 0, 3.28, 0.04, 1.59, '#534739');
      break;
    case 'stall':
      for (const x of [-1.1, 1.1])
        for (const z of [-0.54, 0.54]) {
          box(x, 0.4, z, 0.08, 0.8, 0.08, steel, F.enamel);
          box(x, 0.047, z, 0.113, 0.09, 0.116, black);
          rod([x, 0.38, z], [x * 0.69, 0.78, z], 0.021, grey);
        }
      for (let j = -3; j <= 3; j++) box(0, 0.823, j * 0.183, 2.47, 0.077, 0.179, j % 2 ? wood : '#966644', F.wood);
      for (const s of sides) {
        for (let j = -2; j <= 2; j++)
          box(s * 1.1, 0.425, j * 0.203, 0.044, 0.71, 0.198, j % 2 ? wood : '#785538', F.wood);
        for (const y of [0.133, 0.67]) box(s * 1.14, y, 0, 0.048, 0.089, 1.07, wood, F.wood);
        box(0, 0.755, s * 0.573, 2.42, 0.082, 0.062, steel, F.rust);
        for (let i = -5; i <= 5; i++) {
          const x = i * 0.193;
          box(x, 0.425, s * 0.53, 0.189, 0.71, 0.042, i % 2 ? '#8f6748' : '#785538', F.wood);
          if (near) for (const y of [0.133, 0.67]) rod([x, y, s * 0.562], [x, y, s * 0.599], 0.009, grey);
        }
        for (const y of [0.133, 0.67]) box(0, y, s * 0.569, 2.13, 0.089, 0.042, wood, F.wood);
        for (const z of [-0.54, 0.54]) box(s * 1.1, 0.767, z, 0.143, 0.122, 0.098, grey, F.chrome);
      }
      break;
    case 'works':
      for (let i = -2; i <= 2; i += 2) {
        for (const z of [-0.71, 0.12]) box(i, 2.3, z, 0.058, 4.6, 0.058, grey);
        disk(i, 0.29, 0.63, 0.027, 0.175, 0.58, '#eb6622');
        disk(i, 0.31, 0.63, 0.115, 0.129, 0.072, cream);
      }
      for (const y of [2, 4]) box(0, y, -0.28, 4.27, 0.086, 0.95, wood, F.wood);
      for (let i = -2; i <= 2; i += 2) rod([i - 1, 0, 0.24], [i + 1, 2, 0.24], 0.019, grey);
      for (let i = -13; i <= 13; i++) box(i * 0.2, 0.6, 0.42, 0.019, 1.2, 0.019, grey);
      box(0, 1.2, 0.42, 5.4, 0.05, 0.05, grey);
      disk(1, 0.32, -0.28, 0.13, 0.76, 0.64, '#c8a572');
      break;
    default:
      throw Error('Missing model ' + kind);
  }
  return finish();
}
