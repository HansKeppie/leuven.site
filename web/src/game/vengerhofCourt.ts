import { courtX, courtZ, accessHomes } from '../../../shared/vengerhofCourt.ts';
import { streetModel } from './streetModel.ts';

export function accessFront(home: (typeof accessHomes)[number]) {
  const {
    number,
    base,
    eaves: h,
    front: [x, z, u, v],
    door,
    garage,
  } = home;
  const w = Math.hypot(u - x, v - z);
  const shell = streetModel(),
    glass = streetModel();
  const { box, rod } = shell;
  const brick = ({ 3: '#b5745c', 4: '#954f36', 6: '#cfba97', 7: '#ad6350', 8: '#a65e48' } as Record<number, string>)[
    number
  ];
  const white = number === 4 || number === 7,
    iron = '#3c4140',
    trim = white ? '#dedac8' : '#445154',
    sill = '#b2ab98';
  const timber = number === 8 ? '#526965' : number === 3 ? '#7b583d' : number === 6 ? '#5c5a51' : '#814631';
  box(0, h / 2 - 0.224, 0.044, w + 0.034, h + 0.448, 0.122, brick, 1);
  box(0, 0.067, 0.117, w + 0.076, 0.511, 0.127, '#655f57');
  box(0, h - 0.081, 0.138, w + 0.4, 0.199, 0.448, white ? sill : iron);
  box(0, h - 0.017, 0.383, w + 0.48, 0.114, 0.098, iron);
  if (number !== 3) box(0, 2.833, 0.123, w + 0.083, 0.124, 0.114, number === 8 ? iron : sill);
  for (const side of [-1, 1]) {
    const at = side * (w / 2 - 0.166);
    rod([at, 0.081, 0.194], [at, h - 0.156, 0.194], 0.042, iron);
    for (const y of [0.363, 2.641, h - 0.474]) shell.disk(at, y, 0.194, 0.053, 0.053, 0.084, '#858073');
  }
  function windowAt(a: number, y: number, width: number, height: number, lights: number, blind = false) {
    box(a, y, 0.127, width + 0.174, height + 0.177, 0.124, iron);
    box(a, y - height / 2 - 0.099, 0.232, width + 0.362, 0.106, 0.346, sill);
    if (number === 4 || number === 6) box(a, y + height / 2 + 0.088, 0.158, width + 0.242, 0.111, 0.156, sill);
    glass.box(a, y, 0.203, width, height, 0.025, '#3f5b6d');
    for (let j = 0; j <= lights; j++) box(a + width * (j / lights - 0.5), y, 0.223, 0.074, height + 0.062, 0.088, trim);
    for (const d of [-1, 1]) box(a, y + d * (height / 2 - 0.029), 0.231, width, 0.074, 0.098, trim);
    if (white) box(a, y + 0.213 * height, 0.229, width, 0.043, 0.082, trim);
    if (blind) {
      box(a, y + height * 0.5 - 0.169, 0.264, width + 0.03, 0.387, 0.044, '#aba690');
      for (let j = 0; j < 6; j++) box(a, y + height * 0.5 - 0.034 - j * 0.061, 0.294, width, 0.014, 0.025, '#76766c');
    }
  }
  const garageWidth = number === 7 ? 3.77 : 3.18;
  box(garage, 1.144, 0.136, garageWidth + 0.244, 2.554, 0.136, sill);
  box(garage, 1.137, 0.209, garageWidth + 0.057, 2.371, 0.077, iron);
  const panels = number === 4 ? 8 : 12;
  for (let j = 0; j < panels; j++) {
    const h = 2.287 / panels;
    box(garage, (j + 0.5) * h, 0.239, garageWidth - 0.037, h - 0.015, 0.069, number === 6 ? '#746855' : trim);
  }
  if (number !== 3)
    for (let j = -1; j <= 1; j++) {
      box(garage + 0.864 * j, 1.933, 0.297, 0.768, 0.354, 0.068, iron);
      glass.box(garage + 0.864 * j, 1.933, 0.341, 0.682, 0.274, 0.028, '#3a5262');
    }
  box(garage, 0.953, 0.326, 0.273, 0.063, 0.065, iron);
  const hand = door > 0 ? -1 : 1;
  box(door, 1.18, 0.136, 1.732, 2.482, 0.143, sill);
  box(door, 1.157, 0.205, 1.516, 2.354, 0.078, iron);
  box(door - 0.194 * hand, 1.142, 0.268, 1.016, 2.233, 0.082, timber);
  glass.box(door + 0.526 * hand, 1.167, 0.286, 0.319, 2.156, 0.027, '#415565');
  for (let i = 0; i < 5; i++) box(door + hand * (0.19 - 0.192 * i), 1.147, 0.319, 0.014, 2.203, 0.017, '#4e433d');
  box(door + 0.19 * hand, 1.06, 0.363, 0.041, 0.417, 0.078, '#c6af84');
  box(door, 0.027, 0.297, 1.874, 0.189, 0.671, sill);
  box(door, 2.498, 0.276, 1.977, 0.124, 0.926, iron);
  box(door + hand * 1.065, 1.251, 0.158, 0.138, 0.219, 0.08, iron);
  shell.disk(door + hand * 1.065, 1.251, 0.205, 0.037, 0.037, 0.034, '#d7c999');
  // Fit the ground-floor lights to the space left by the two entrances.
  const gaps = [[-w / 2 + 0.449, w / 2 - 0.449]];
  for (const [a, span] of [
    [door, 1.394],
    [garage, garageWidth / 2 + 0.438],
  ]) {
    for (let j = gaps.length - 1; j >= 0; j--) {
      const [lo, hi] = gaps[j];
      if (a + span < lo || a - span > hi) continue;
      gaps.splice(j, 1, [lo, a - span], [a + span, hi]);
    }
  }
  for (const [lo, hi] of gaps) {
    if (hi - lo < 0.925) continue;
    const width = Math.min(hi - lo - 0.228, 3.682);
    windowAt((lo + hi) / 2, 1.52, width, 1.561, Math.ceil(width / 1.26), number === 7);
  }
  const n = number === 4 || number === 8 ? 4 : 3;
  for (let j = 0; j < n; j++) {
    const t = (j + 0.5) / n - 0.5;
    windowAt(
      t * (w - 0.687),
      (h + 2.86) * 0.5,
      n === 3 ? 2.166 : 1.518,
      Math.min(1.41, h - 3.39),
      2,
      (j + number) % 4 === 0,
    );
  }
  return {
    number,
    x: courtX + (x + u) / 2,
    z: courtZ + (z + v) / 2,
    base,
    angle: -Math.atan2(v - z, u - x),
    body: shell.finish(),
    glass: glass.finish(),
    bell: door + hand * 1.065,
  };
}
