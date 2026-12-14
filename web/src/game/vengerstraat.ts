import { vx, vz } from '../../../shared/vengerstraat.ts';
import { streetModel } from './streetModel.ts';

// Four straight wall runs follow the baked corners of the two plots.
// Keep the narrow return clear where the pedestrian route turns.
export const vengerWalls = [
  { name: 'Vengerstraat 100 · Oudebaan', edge: [25, -6, 15.8125, -2.75], base: 47.25, h: 5.4375, windows: 3 },
  { name: 'Vengerstraat 100 · corner', edge: [15.8125, -2.75, 12.5625, 3.0625], base: 47.25, h: 5.4375, windows: 2 },
  { name: 'Vengerstraat 100', edge: [12.5625, 3.0625, 26.3125, 10.1875], base: 47.25, h: 5.4375, windows: 5 },
  { name: 'Vengerstraat 98', edge: [26.3125, 10.1875, 35.375, 11.125], base: 47.4375, h: 5.625, windows: 3 },
] as const;
export function vengerFront({ name, edge: [x, z, u, v], base, h, windows }: (typeof vengerWalls)[number]) {
  const w = Math.hypot(u - x, v - z);
  const shell = streetModel(),
    glass = streetModel();
  const iron = '#3c4242',
    stone = '#ada698',
    timber = '#624831',
    glassBlue = '#435d68';
  const east = name === 'Vengerstraat 98';
  const brick = east ? '#9c6552' : '#904d39',
    trim = east ? iron : '#e1dac6';
  const { box, rod } = shell;
  box(0, h / 2 - 0.133, 0.038, w, h + 0.266, 0.112, brick, 1);
  box(0, 0.097, 0.092, w + 0.117, 0.496, 0.112, '#605e57');
  box(0, h - 0.134, 0.138, w + 0.124, 0.247, 0.301, trim);
  box(0, h - 0.012, 0.299, w + 0.234, 0.129, 0.117, iron);
  box(0, 2.833, 0.106, w + 0.154, 0.091, 0.114, stone);
  const pipe = w / 2 - 0.161;
  rod([pipe, -0.066, 0.155], [pipe, h - 0.295, 0.155], 0.059, iron, 9);
  rod([pipe, h - 0.295, 0.155], [pipe, h - 0.002, 0.305], 0.061, iron, 9);
  for (let i = 0; i < windows; i++) {
    const a = w * ((i + 0.5) / windows - 0.5),
      door = (windows === 5 && i === 1) || (east && i === 2);
    for (let floor = 0; floor < 2; floor++) {
      if (door && floor === 0) {
        box(a, 1.207, 0.128, 1.45, 2.517, 0.153, stone);
        box(a, 1.145, 0.211, 1.173, 2.273, 0.089, iron);
        box(a, 0.977, 0.264, 1.011, 1.868, 0.065, east ? timber : '#254841');
        glass.box(a, 2.086, 0.278, 1.013, 0.217, 0.024, glassBlue);
        for (const s of [-1, 1]) {
          glass.box(a + s * 0.218, 1.451, 0.308, 0.342, 0.65, 0.021, glassBlue);
          box(a + s * 0.214, 0.52, 0.321, 0.363, 0.629, 0.041, east ? '#77593c' : '#305d54');
        }
        box(a + 0.44, 1.03, 0.358, 0.212, 0.04, 0.063, stone);
        box(a, 0.897, 0.342, 0.363, 0.051, 0.035, iron);
        box(a, 0.01, 0.238, 1.49, 0.18, 0.61, stone);
        box(a, 2.486, 0.353, 1.757, 0.118, 0.716, iron);
        continue;
      }
      const width = windows === 2 ? 1.57 : east && !floor ? 2.151 : floor ? 1.29 : 1.55;
      const height = floor ? 1.483 : 1.656;
      const bottom = floor ? 3.336 : 0.752;
      const center = bottom + height * 0.5;
      box(a, center, 0.11, width + 0.19, height + 0.151, 0.124, iron);
      box(a, center, 0.169, width + 0.046, height + 0.074, 0.087, trim);
      const lights = width > 2 ? 3 : 2;
      for (let j = 0; j < lights; j++) {
        const t = a + width * ((j + 0.5) / lights - 0.5);
        glass.box(t, center, 0.217, width / lights - 0.084, height - 0.082, 0.023, glassBlue);
        if (!east) box(t, bottom + height * 0.68, 0.235, width / lights, 0.047, 0.058, trim);
      }
      box(a, bottom - 0.085, 0.173, width + 0.324, 0.129, 0.259, stone);
      for (let j = 0; j < 11; j++)
        box(
          a + ((width + 0.219) * (j - 5)) / 11,
          bottom + height + 0.136,
          0.132,
          (width + 0.198) / 11 - 0.008,
          0.151,
          0.117,
          j % 3 ? brick : '#734533',
          1,
        );
      if (i === 2 && floor === 1) {
        box(a, bottom + height - 0.347, 0.248, width, 0.75, 0.062, '#9b988d');
        for (let j = 0; j <= 8; j++) box(a, bottom + height - 0.021 - j * 0.085, 0.284, width, 0.015, 0.037, '#676760');
      }
    }
  }
  return {
    label: name,
    x: vx + (x + u) / 2,
    z: vz + (z + v) / 2,
    base,
    angle: -Math.atan2(v - z, u - x),
    body: shell.finish(),
    glass: glass.finish(),
  };
}
