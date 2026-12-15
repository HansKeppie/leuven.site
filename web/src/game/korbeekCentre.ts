import * as T from 'three';
import type { CentreHome } from '../../../shared/korbeekHomes.ts';
import { streetModel } from './streetModel.ts';

export function kerbLamp() {
  const m = streetModel();
  m.disk(0, 3.54, 0, 0.066, 0.113, 7.25, '#717671');
  m.disk(0, 0.29, 0, 0.123, 0.144, 0.68, '#595d58');
  m.box(0, 1.08, -0.09, 0.135, 0.49, 0.038, '#464d4b');
  m.disk(0, 6.69, 0, 0.092, 0.092, 0.27, '#494c4a');
  m.rod([0, 6.73, 0], [0, 7.12, 1.36], 0.05, '#858b85');
  m.rod([0, 6.39, 0], [0, 7.02, 1.05], 0.027, '#59615f');
  m.box(0, 7.12, 1.68, 0.321, 0.104, 0.81, '#545a5d');
  m.box(0, 7.053, 1.7, 0.252, 0.045, 0.69, '#fff6d8');
  return m.finish();
}

const colours = {
  brick: '#9a6048',
  brown: '#734633',
  sand: '#af8464',
  cream: '#d4cfc1',
  red: '#a54d34',
};

export function villageFront(home: CentreHome) {
  const { number: n, style, width: w, eaves: h, depth, base, x, z, angle, peak, roof } = home;
  const shell = streetModel(),
    glass = streetModel();
  const { box, rod } = shell;
  const finish = colours[style],
    grain = style === 'cream' ? 0 : 1;
  const stone = '#a29f97',
    dark = '#343d41',
    timber = '#785038';
  const trim = [36, 30, 26, 18, 43, 33, 45].includes(n) ? '#eee5d3' : dark;
  const paint = [32, 26, 38, 27, 6].includes(n) ? timber : [20, 28, 43].includes(n) ? '#3f5956' : dark;
  const door = (4100 + home.door - x) / Math.cos(angle);
  const width = w / 2;
  const floors = h > 8 ? 3 : h >= 4.8 ? 2 : 1,
    step = h / floors;
  const apartment = n === 6;
  const deep = n === 30 || n === 32 || n === 20;
  box(0, h / 2 - 0.155, 0.036, w - 0.02, h + 0.31, 0.123, finish, grain);
  box(0, 0.093, 0.122, w, 0.48, 0.088, stone);
  box(0, h - 0.136, 0.168, w + 0.035, 0.24, 0.46, trim);
  box(0, h - 0.014, 0.398, w + 0.058, 0.104, 0.125, dark);
  for (const side of w > 14 ? [-1, 1] : [door < 0 ? 1 : -1]) {
    const u = (width - 0.128) * side;
    rod([u, -0.117, 0.18], [u, h - 0.368, 0.18], 0.055, dark, 8);
    rod([u, h - 0.368, 0.18], [u, h - 0.066, 0.385], 0.055, dark, 8);
    for (let i = 0.42; i < h - 0.44; i += 2.45) shell.disk(u, i, 0.18, 0.069, 0.069, 0.053, stone);
  }
  function entrance(u: number, side: number) {
    box(u, 0.034, 0.243, 1.35, 0.145, 0.49, stone);
    box(u, 1.23, 0.135, 1.286, 2.447, 0.146, trim);
    box(u, 1.188, 0.204, 1.102, 2.247, 0.067, paint);
    if (apartment || n === 20 || n === 26) {
      glass.box(u, 1.34, 0.249, 0.81, 1.766, 0.019, '#455361');
      box(u, 0.915, 0.268, 0.84, 0.061, 0.041, trim);
    } else {
      for (let i = -3; i <= 3; i++) box(u + 0.145 * i, 1.132, 0.243, 0.134, 2.054, 0.031, paint);
      glass.box(u, 1.795, 0.266, n === 33 ? 0.64 : 0.84, 0.46, 0.021, '#455861');
      box(u, 1.793, 0.291, 0.037, 0.462, 0.035, trim);
      box(u, 0.733, 0.287, 0.337, 0.064, 0.043, '#25272a');
    }
    rod([u + side * 0.409, 0.98, 0.309], [u + side * 0.409, 1.405, 0.309], 0.028, stone, 8);
    box(u, 2.497, 0.25, 1.531, 0.119, 0.45, stone);
    if (deep || n === 31) {
      box(u, 2.555, 0.58, 1.98, 0.14, 1.006, paint);
      rod([u - 0.824, 2.97, 0.146], [u - 0.824, 2.598, 0.96], 0.022, dark);
      rod([u + 0.824, 2.97, 0.146], [u + 0.824, 2.598, 0.96], 0.022, dark);
    }
    box(u + side * 0.76, 1.369, 0.156, 0.085, 0.164, 0.065, dark);
  }
  function windowAt(u: number, bottom: number, span: number, height: number, project = 0.142) {
    const count = span >= 2.7 ? 3 : span > 1.3 ? 2 : 1;
    box(u, bottom + height / 2, project, span, height, project * 2 - 0.094, trim);
    const c = (span - 0.123) / count;
    for (let i = 0; i < count; i++) {
      const a = u + (i - (count - 1) / 2) * c;
      glass.box(
        a,
        bottom + height / 2,
        project * 2 - 0.035,
        c - 0.047,
        height - 0.147,
        0.02,
        (i + n) % 3 ? '#3e5363' : '#546976',
      );
    }
    if (height > 1.36 && !apartment)
      box(u, bottom + height * 0.751, project * 2 - 0.016, span - 0.079, 0.058, 0.045, trim);
    box(u, bottom - 0.055, project + 0.094, span + 0.16, 0.109, project * 2 + 0.051, stone);
    if ([36, 38, 41, 43, 45, 22].includes(n)) {
      box(u, bottom + height + 0.07, project, span + 0.177, 0.136, 0.146, '#d0bfa1');
      for (const s of [-1, 1])
        box(u + s * (span * 0.5 + 0.053), bottom + height * 0.5, 0.135, 0.088, height, 0.091, '#c7b698');
    }
  }
  function garage(u: number, span: number) {
    box(u, 1.185, 0.151, span, 2.442, 0.196, trim);
    for (let i = 0; i < 11; i++) box(u, 0.109 + i * 0.205, 0.247, span - 0.188, 0.197, 0.056, paint);
    box(u, 0.93, 0.295, 0.33, 0.041, 0.045, stone);
    if ([18, 30, 32].includes(n))
      for (const t of [-1, 0, 1]) glass.box(u + t * span * 0.266, 1.944, 0.281, span * 0.207, 0.19, 0.021, '#3a4850');
  }
  const facing = door < 0 ? 1 : -1;
  entrance(door, facing);
  let left = -width + 0.29,
    right = width - 0.29;
  if (n === 18) {
    // The tile merges the smaller address beside 18.
    box(-7.14, 3.01, 0.108, 10.96, 5.975, 0.1, '#635a50', 1);
    garage(-10.68, 3.25);
    entrance(-5.4, -1);
    windowAt(-3.166, 0.661, 2.21, 1.55);
    windowAt(-7.564, 0.661, 1.51, 1.55);
    box(-1.65, h / 2, 0.207, 0.19, h, 0.163, '#e1d7bc');
    left = -1.38;
  }
  if (n === 26) {
    entrance(4.65, -1);
    right = 3.63;
  }
  if (n === 33) {
    // The second half of the bungalow sits 2.76 m back from its door.
    // Keep the side path visible in front of this wing.
    const u = -6.03,
      rear = -2.72;
    box(u, 1.5, rear, 6.62, 3.33, 0.134, finish, grain);
    box(u, h - 0.12, rear + 0.12, 6.64, 0.21, 0.37, trim);
    box(u, 0.083, rear + 0.06, 6.63, 0.4, 0.11, stone);
    for (const centre of [u - 1.42, u + 1.42]) {
      box(centre, 1.57, rear + 0.12, 2.31, 1.64, 0.16, trim);
      for (const side of [-1, 1]) glass.box(centre + side * 0.541, 1.57, rear + 0.219, 1.031, 1.47, 0.025, '#435765');
      box(centre, 0.7, rear + 0.19, 2.52, 0.11, 0.286, stone);
    }
    rod([u - 3.13, -0.04, rear + 0.126], [u - 3.13, h - 0.02, rear + 0.126], 0.053, dark);
  }
  const garageSide = (
    { 32: -1, 30: -1, 34: 1, 28: 1, 31: -1, 20: 1, 6: 1, 2: -1, 18: 1, 16: -1 } as Record<number, number>
  )[n];
  if (garageSide) {
    const span = n === 6 ? 3.77 : 2.772;
    garage(garageSide * (width - 0.32 - span * 0.5), span);
    if (garageSide < 0) left += span + 0.34;
    else right -= span + 0.34;
  }
  for (const [a, b] of [
    [left, door - 0.986],
    [door + 0.986, right],
  ]) {
    const span = b - a;
    if (span < 0.885) continue;
    const count = Math.ceil(span / (deep || apartment || floors === 1 ? 4.7 : 3.58));
    for (let i = 0; i < count; i++)
      windowAt(
        a + ((i + 0.5) * span) / count,
        deep ? 0.53 : 0.68,
        (span / count) * (deep || floors === 1 ? 0.881 : 0.745),
        Math.min(1.761, step - 0.968),
        deep ? 0.285 : 0.142,
      );
  }
  for (let storey = 1; storey < floors; storey++) {
    const bays = Math.max(2, Math.round(w / (apartment ? 4.77 : 3.29)));
    const bay = (w - 0.45) / bays;
    for (let i = 0; i < bays; i++) {
      const centre = -width + 0.225 + (i + 0.5) * bay;
      windowAt(
        centre,
        step * storey + (apartment ? 0.204 : 0.684),
        bay * (apartment ? 0.79 : 0.583),
        apartment ? 2.287 : Math.min(1.59, step - 1.026),
      );
      if (apartment) {
        box(centre, step * storey, 0.56, bay - 0.127, 0.175, 1.118, stone);
        glass.box(centre, step * storey + 0.53, 1.063, bay - 0.282, 0.762, 0.058, '#64757b');
        box(centre, step * storey + 0.988, 1.063, bay - 0.216, 0.073, 0.064, dark);
        for (const dir of [-1, 1])
          box(centre + dir * (bay * 0.5 - 0.148), step * storey + 0.52, 1.063, 0.059, 0.956, 0.071, dark);
      }
    }
    if (apartment || n === 2 || n === 20) box(0, storey * step - 0.079, 0.156, w, 0.156, 0.25, stone);
  }
  if (roof === 'gable' || roof === 'hip') {
    const half = depth * 0.5,
      rise = peak - h;
    const pitch = Math.atan2(rise, half);
    function slope(u: number, t: number, y: number, span: number, len: number, colour: string) {
      shell.paint(new T.BoxGeometry(span, 0.046, len).rotateX(pitch).translate(u, h + t * rise + y, -half * t), colour);
    }
    if ([34, 27, 26].includes(n)) {
      const panels = n === 26 ? 4 : 6;
      for (let i = 0; i < panels; i++)
        for (let j = 0; j < 2; j++) {
          const u = (i - (panels - 1) / 2) * 1.12 - (n === 26 ? 2.65 : 0);
          const t = 0.32 + (j * 1.691) / Math.hypot(rise, half);
          slope(u, t, 0.108, 1.102, 1.663, '#96a5ac');
          slope(u, t, 0.16, 1.027, 1.57, '#2d405b');
          slope(u, t, 0.194, 0.019, 1.561, '#8092a2');
        }
    } else if (n !== 45) {
      for (const u of [-1, 1]) {
        slope(u * Math.min(width * 0.452, 1.73), 0.59, 0.094, 0.92, 1.37, dark);
        slope(u * Math.min(width * 0.452, 1.73), 0.59, 0.145, 0.784, 1.209, '#607687');
      }
    }
    if (roof === 'gable') {
      const u = width - 0.79;
      box(u, peak - 0.301, -half - 0.359, 0.54, 1.792, 0.716, finish, grain);
      box(u, peak + 0.592, -half - 0.359, 0.677, 0.082, 0.862, stone);
    }
  }
  return {
    number: n,
    plate: n === 26 ? '26 · 24' : String(n),
    body: shell.finish(),
    glass: glass.finish(),
    bell: door + facing * 0.762,
    angle,
    base,
    x,
    z,
  };
}
