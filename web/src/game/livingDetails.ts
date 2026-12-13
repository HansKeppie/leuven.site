import * as T from 'three';
import { propModel, finish as F } from './livingFinish.ts';
import type { DetailKind } from '../../../shared/livingCity.ts';

const grey = '#828787',
  iron = '#414744',
  cream = '#e4dcc7',
  leaf = '#647b40';
export function streetDetail(kind: DetailKind, v: number) {
  const m = propModel(kind === 'suitcase' || kind === 'niche' || kind === 'wall'),
    { box, paint, disk, rod } = m;
  switch (kind) {
    case 'river':
      paint(new T.SphereGeometry(1, 10, 6).scale(0.26, 0.13, 0.129).translate(0, 0.086, 0), '#775b45');
      disk(0.173, 0.24, 0, 0.074, 0.079, 0.173, '#245d49');
      box(0.262, 0.234, 0, 0.11, 0.027, 0.063, '#da9135');
      for (const s of [-1, 1]) {
        box(0.197, 0.28, s * 0.068, 0.017, 0.017, 0.018, iron);
        rod([-0.12, 0.022, s * 0.12], [-0.65, 0.022, s * 0.31], 0.009, '#b5ccc8');
      }
      break;
    case 'bank':
      for (let i = 0; i < 18; i++)
        rod([i * 0.077 - 0.7, 0, -0.34], [i * 0.075 - 0.74, 0.38 + 0.21 * Math.sin(i), -0.43], 0.024, leaf);
      for (const s of [-1, 1]) box(s * 0.96, 0.49, -0.24, 0.06, 1.08, 0.06, iron);
      for (const h of [0.48, 0.99]) box(0, h, -0.24, 2.1, 0.048, 0.048, iron);
      disk(0, 0.018, -0.22, 0.36, 0.33, 0.043, '#62753f');
      break;
    case 'niche':
      box(1.11, 2.55, 0, 0.44, 0.67, 0.092, '#65372c');
      box(1.11, 2.24, 0.074, 0.49, 0.089, 0.29, grey);
      disk(1.11, 2.48, 0.094, 0.065, 0.132, 0.398, '#657fa3');
      disk(1.11, 2.723, 0.1, 0.07, 0.07, 0.129, cream);
      for (const s of [-1, 1]) rod([1.11, 3.04, 0.075], [1.11 + s * 0.28, 2.86, 0.075], 0.052, iron);
      break;
    case 'suitcase':
      box(0, 0.36, 0, 0.393, 0.61, 0.233, v ? '#a24938' : '#4a696b', F.cloth);
      box(0, 0.36, 0, 0.4, 0.616, 0.014, iron, F.rubber);
      for (const side of [-1, 1]) {
        for (let i = -2; i <= 2; i++)
          box(0.058 * i, 0.362, side * 0.117, 0.026, 0.49, 0.009, v ? '#93422f' : '#436064', F.cloth);
        for (const y of [0.15, 0.54]) box(0, y, side * 0.12, 0.391, 0.034, 0.014, '#573d30', F.rubber);
        for (const y of [0.15, 0.54]) box(0.098, y, side * 0.13, 0.045, 0.041, 0.008, '#bc975a', F.chrome);
      }
      paint(new T.BoxGeometry(0.061, 0.108, 0.008).rotateZ(-0.32).translate(0.064, 0.765, 0.023), cream);
      rod([0.081, 0.81, 0.026], [0.09, 0.86, 0], 0.004, iron);
      for (const s of [-1, 1]) {
        box(s * 0.089, 0.81, 0, 0.018, 0.38, 0.018, grey);
        disk(s * 0.137, 0.05, 0, 0.038, 0.038, 0.1, iron);
      }
      box(0, 1, 0, 0.22, 0.031, 0.034, iron);
      break;
    case 'toy':
      paint(new T.IcosahedronGeometry(0.125, 1).translate(0.13, 0.13, 0), '#db823b');
      box(-0.17, 0.071, 0, 0.225, 0.093, 0.122, '#529ba7');
      for (const s of [-1, 1]) box(-0.17 + s * 0.071, 0.04, 0, 0.048, 0.069, 0.154, iron);
      break;
    case 'bags':
      for (const s of [-1, 1]) {
        paint(new T.IcosahedronGeometry(1, 1).scale(0.21, 0.275, 0.21).translate(s * 0.2, 0.265, 0), '#68a7bd');
        disk(s * 0.2, 0.55, 0, 0.066, 0.029, 0.082, '#84bccd');
      }
      break;
    case 'lantern':
      disk(0, 1.7, 0, 0.038, 0.081, 3.4, iron);
      for (const s of [-1, 1]) {
        rod([0, 2.79, 0], [s * 0.38, 3.22, 0], 0.033, iron);
        disk(s * 0.38, 3.47, 0, 0.157, 0.088, 0.46, '#ebc989', 6);
        disk(s * 0.38, 3.78, 0, 0.031, 0.21, 0.18, iron, 6);
      }
      break;
    case 'dock':
      disk(0, 0.28, 0, 0.179, 0.221, 0.56, '#754230');
      disk(0, 0.56, 0, 0.263, 0.263, 0.082, iron);
      for (let i = 0; i < 8; i++)
        paint(new T.TorusGeometry(0.056, 0.016, 5, 10).rotateX((i % 2) * 1.57).translate(i * 0.09, 0.065, 0), iron);
      break;
    case 'ends':
    case 'scraps': {
      const paper = v === 1 ? '#e1b144' : '#d7d1bd';
      const sheet = new T.PlaneGeometry(v === 0 ? 0.077 : 0.183, v === 0 ? 0.235 : 0.164, 6, 6).rotateX(-Math.PI / 2);
      const points = sheet.getAttribute('position');
      for (let i = 0; i < points.count; i++) {
        const z = points.getZ(i);
        points.setY(i, 0.023 + 2.6 * z * z + 0.008 * Math.sin(i * 2.7));
      }
      sheet.computeVertexNormals();
      paint(sheet.rotateY(0.39), paper);
      if (v === 0) for (let i = 0; i < 5; i++) box(0.008 * i, 0.035, 0.01 * i, 0.039, 0.003, 0.003, iron);
      if (v === 1) box(0.01, 0.033, 0, 0.056, 0.004, 0.094, '#923424');
      if (v === 2) {
        paint(new T.CylinderGeometry(0.036, 0.036, 0.129, 12).rotateZ(1.42).translate(0.31, 0.045, -0.1), '#a13727');
        disk(-0.13, 0.019, 0.082, 0.018, 0.018, 0.012, '#aa873d');
      }
      if (kind === 'ends')
        for (let j = 0; j < 4; j++) {
          rod([j * 0.1, 0.021, 0.2], [j * 0.1 + 0.034, 0.021, 0.21], 0.007, '#b67e3e');
          rod([j * 0.1 + 0.034, 0.021, 0.21], [j * 0.1 + 0.064, 0.021, 0.22], 0.007, '#dad0b6');
        }
      disk(0.29, 0.012, 0.22, 0.022, 0.028, 0.009, '#999184', 7);
      break;
    }
    case 'leaves':
      for (let j = 0; j < 9; j++)
        paint(
          new T.OctahedronGeometry(1)
            .scale(0.052, 0.009, 0.027)
            .rotateY(j * 3.46)
            .translate(j * 0.12 - 0.5, 0.022, 0.19 * Math.sin(j * 4.73)),
          j % 2 ? '#9c672e' : '#797039',
        );
      break;
    case 'hardware': {
      const rust = '#90522f';
      rod([-1.22, 0, 0], [-1.22, 4.7, 0], 0.059, grey);
      rod([-1.22, 4.68, 0], [1.41, 4.68, 0], 0.067, grey);
      for (const h of [0.31, 1.66, 3.8]) disk(-1.22, h, 0, 0.072, 0.072, 0.049, rust);
      for (let i = -4; i < 4; i++)
        rod(
          [i * 0.35, 3.46 + i * i * 0.013, 0.054],
          [(i + 1) * 0.35, 3.46 + (i + 1) ** 2 * 0.013, 0.054],
          0.014,
          '#282826',
        );
      for (const x of [0.21, 0.59]) for (const y of [1.32, 1.61]) box(x, y, 0.016, 0.028, 0.028, 0.021, iron);
      if (v === 0) {
        box(0.62, 3.06, 0.186, 0.91, 0.52, 0.36, '#aaa799');
        paint(new T.CylinderGeometry(0.198, 0.198, 0.04, 14).rotateX(Math.PI / 2).translate(0.48, 3.05, 0.378), iron);
        for (let i = 0; i < 7; i++) box(0.48, 2.91 + i * 0.047, 0.403, 0.37, 0.012, 0.012, grey);
      } else if (v === 1) {
        rod([0.85, 3.15, 0], [0.85, 3.15, 0.33], 0.03, iron);
        paint(new T.BoxGeometry(0.145, 0.145, 0.29).rotateX(0.42).translate(0.85, 3.14, 0.36), cream);
        box(0.85, 3.08, 0.491, 0.09, 0.078, 0.04, iron);
      } else {
        box(0.42, 3.9, 0.033, 1.04, 1.13, 0.068, '#343c42');
        for (const s of [-1, 1]) {
          if (v === 2) box(0.42 + s * 0.7, 3.9, 0.042, 0.32, 1.13, 0.062, '#496357');
          box(0.42 + s * 0.355, 3.9, 0.079, 0.26, 1.12, 0.016, '#b69d86');
        }
        if (v === 3) for (let i = 0; i < 8; i++) box(0.42, 4.43 - i * 0.07, 0.099, 0.97, 0.05, 0.021, grey);
        box(0.42, 3.36, 0.138, 1.26, 0.072, 0.28, grey);
        disk(0.49, 3.46, 0.112, 0.103, 0.071, 0.18, '#934035');
        for (let i = 0; i < 5; i++)
          rod([0.49, 3.54, 0.12], [0.36 + i * 0.063, 3.73 - 0.034 * (i % 2), 0.12], 0.028, leaf);
      }
      break;
    }
    case 'paving':
      if (v === 0) {
        disk(0, 0.016, 0.68, 0.317, 0.317, 0.027, iron, 20);
        for (let i = -3; i <= 3; i++) box(i * 0.069, 0.032, 0.68, 0.024, 0.009, 0.46 - Math.abs(i) * 0.041, grey);
      } else if (v === 1) {
        box(0, 0.012, 0, 0.49, 0.023, 0.34, iron);
        for (let i = -4; i <= 4; i++) box(i * 0.052, 0.026, 0, 0.021, 0.01, 0.306, grey);
      } else if (v === 2) {
        box(0, 0.014, -0.47, 0.65, 0.025, 0.51, grey);
        box(0, 0.029, -0.47, 0.61, 0.009, 0.47, '#646360');
      } else {
        paint(new T.BoxGeometry(0.37, 0.024, 0.34).rotateZ(0.037).translate(0, 0.016, -0.81), '#847f75');
        for (let i = -2; i <= 2; i++)
          rod([0.21, 0, -0.8 + i * 0.034], [0.24 + i * 0.024, 0.076, -0.8 + i * 0.05], 0.012, leaf, 4);
      }
      break;
    case 'crossing':
      for (let j = -4; j <= 4; j++) box(0, 0.018, j * 0.68, 2.52, 0.019, 0.36, cream);
      for (const s of [-1, 1]) {
        box(0, 0.02, 3.8 * s, 1.3, 0.023, 0.59, '#c7aa72');
        for (let i = -5; i <= 5; i++)
          for (let j = -2; j <= 2; j++) disk(i * 0.105, 0.038, 3.8 * s + j * 0.094, 0.022, 0.026, 0.015, cream, 6);
      }
      break;
    case 'bump':
      box(0, 0.038, 0, 1.3, 0.075, 5.08, iron);
      for (let i = -3; i <= 3; i++) box(0, 0.08, i * 0.74, 0.91, 0.012, 0.31, '#dfba63');
      break;
    case 'signal':
      disk(0, 1.31, 0, 0.05, 0.06, 2.62, iron);
      box(0, 2.43, 0, 0.29, 0.88, 0.36, iron);
      for (let i = 0; i < 3; i++)
        paint(
          new T.CylinderGeometry(0.102, 0.102, 0.049, 12).rotateZ(Math.PI / 2).translate(0.15, 2.7 - i * 0.27, 0),
          i === 0 ? '#d43421' : i === 1 ? '#795324' : '#295440',
        );
      break;
    case 'tree':
      rod([-0.51, 0.024, 0.2], [0.14, 0.033, 0.62], 0.029, '#715238');
      rod([-0.19, 0.041, 0.44], [-0.12, 0.025, 0.68], 0.014, '#785733');
      break;
    case 'wall':
      box(-0.67, 1.22, 0, 0.28, 0.385, 0.17, v % 2 ? iron : '#822f25', F.enamel);
      box(-0.67, 1.4, 0, 0.304, 0.032, 0.199, v % 2 ? grey : '#ac4338', F.enamel);
      box(-0.67, 1.34, 0.097, 0.238, 0.018, 0.032, iron);
      box(-0.67, 1.228, 0.089, 0.118, 0.043, 0.012, grey, F.chrome);
      box(-0.67, 1.228, 0.096, 0.105, 0.032, 0.005, cream);
      for (const x of [-0.778, -0.562]) for (const y of [1.648, 1.772]) rod([x, y, 0.015], [x, y, 0.023], 0.005, grey);
      paint(
        new T.CylinderGeometry(0.013, 0.013, 0.012, 12).rotateX(Math.PI / 2).translate(-0.67, 1.128, 0.09),
        grey,
        F.chrome,
      );
      box(-0.67, 1.128, 0.097, 0.004, 0.014, 0.002, iron);
      box(-0.67, 1.315, 0.09, 0.22, 0.025, 0.012, '#201e18');
      box(-0.42, 1.415, 0, 0.065, 0.132, 0.061, grey);
      box(-0.42, 1.415, 0.037, 0.036, 0.034, 0.018, cream);
      box(-0.67, 1.71, 0, 0.24, 0.174, 0.035, '#214570');
      // Enamel number plaque.
      for (let i = 0; i < 2; i++) {
        const digit = (v * 3 + 1 + i) % 10;
        const segments = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg'][
          digit
        ];
        for (const [j, l] of [...'abcdefg'].entries()) {
          if (!segments.includes(l)) continue;
          const x = [0, 1, 1, 0, -1, -1, 0][j],
            y = [2, 1, -1, -2, -1, 1, 0][j];
          box(
            -0.71 + i * 0.085 + x * 0.028,
            1.71 + y * 0.029,
            0.021,
            x ? 0.011 : 0.058,
            x ? 0.058 : 0.011,
            0.006,
            cream,
          );
        }
      }
      if (v === 1) {
        for (let i = 0; i < 14; i++) {
          const x = 0.74 + 0.086 * Math.sin(i),
            y = i * 0.218;
          disk(x, y, 0, 0.14, 0.07, 0.29, leaf, 5);
          rod([x, y, 0], [0.74, y + 0.28, 0], 0.023, leaf);
        }
      } else if (v === 2) {
        for (let i = -4; i <= 4; i++)
          paint(
            new T.BoxGeometry(0.339, 0.05, 1.07).rotateX(0.27).translate(i * 0.333, 2.76, 0.49),
            i % 2 ? cream : '#863f34',
          );
        box(0, 2.52, 0.99, 3, 0.19, 0.05, '#863f34');
        box(0.66, 0.62, 0, 0.92, 1.22, 0.13, '#433c35');
        for (let i = 0; i < 3; i++) {
          box(0.66, 0.16 + i * 0.38, 0.116, 0.88, 0.036, 0.16, cream);
          for (let j = 0; j < 5; j++)
            disk(0.332 + j * 0.163, 0.295 + i * 0.38, 0.11, 0.058, 0.067, 0.24, j % 2 ? '#945633' : '#857444', 8);
        }
      }
      break;
    default:
      throw Error('Missing detail ' + kind);
  }
  return m.finish();
}
