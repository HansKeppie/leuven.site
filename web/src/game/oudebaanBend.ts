import { bendHouses, bendX, bendZ } from '../../../shared/oudebaanBend.ts';
import { streetModel } from './streetModel.ts';

// The northern houses face slightly different directions. In wall space
// the viewer is on +Z, so the two southern fronts run east to west.
export function bendFront(house: (typeof bendHouses)[number]) {
  const {
    number: n,
    front: [x, z, u, v],
    eaves: h,
  } = house;
  const w = Math.hypot(u - x, v - z);
  const shell = streetModel(),
    light = streetModel();
  const { box, rod } = shell;
  const brick = {
    70: '#afa899',
    71: '#764c39',
    72: '#ad664e',
    73: '#b99e82',
    74: '#d6cdb9',
    76: '#894631',
    78: '#b2714e',
  }[n];
  const iron = '#3c4143',
    sill = '#aba89f',
    glass = '#38566a';
  const trim = [72, 73, 76].includes(n) ? '#e5ddcb' : iron;
  const door = { 70: -4.38, 71: -2.46, 72: 3.98, 73: 2.86, 74: -3.49, 76: -1.73, 78: 2.1 }[n];
  const jamb = door > 0 ? -1 : 1;
  box(0, h / 2 - 0.155, 0.038, w - 0.012, h + 0.31, 0.122, brick, 1);
  box(0, 0.09, 0.121, w, 0.46, 0.107, '#575855');
  box(0, h - 0.107, 0.167, w, 0.226, 0.491, trim);
  box(0, h - 0.01, 0.422, w, 0.141, 0.129, iron);
  const pipe = -jamb * (w / 2 - 0.13);
  rod([pipe, -0.07, 0.21], [pipe, h - 0.4, 0.21], 0.057, iron, 10);
  rod([pipe, h - 0.4, 0.21], [pipe, h - 0.03, 0.413], 0.057, iron, 10);
  // A recessed door, timber slats, letter slot, bell and projecting hood.
  box(door, 1.15, 0.152, 1.366, 2.52, 0.153, trim);
  box(door, 1.18, 0.24, 1.172, 2.279, 0.049, iron);
  for (let k = -4; k <= 4; k++)
    box(door + 0.111 * k, 1.063, 0.273, 0.105, 2.013, 0.044, [71, 74, 78].includes(n) ? '#79543e' : '#425452');
  light.box(door, 2.202, 0.275, 1, 0.195, 0.017, glass);
  box(door, 0.765, 0.31, 0.336, 0.049, 0.043, '#232a2c');
  box(door + jamb * 0.386, 1.146, 0.345, 0.034, 0.539, 0.085, sill);
  box(door, 0.053, 0.29, 1.434, 0.165, 0.706, sill);
  box(door, 2.505, 0.494, 1.615, 0.096, 0.93, iron);
  const bell = door + jamb * 0.785;
  box(bell, 1.337, 0.147, 0.112, 0.218, 0.073, iron);
  box(bell, 1.316, 0.19, 0.058, 0.052, 0.023, sill);
  function window(t: number, b: number, width: number, ht: number, lights: number, shade = false) {
    const y = b + ht / 2;
    box(t, y, 0.121, width + 0.14, ht + 0.151, 0.109, iron);
    box(t, b - 0.073, 0.211, width + 0.25, 0.13, 0.285, sill);
    box(t, b + ht + 0.079, 0.184, width + 0.19, 0.14, 0.121, n === 74 ? iron : brick, 1);
    box(t, y, 0.179, width + 0.025, ht + 0.045, 0.119, trim);
    const step = width / lights;
    for (let i = 0; i < lights; i++) {
      const a = t - width / 2 + (i + 0.5) * step;
      light.box(a, y, 0.248, step - 0.088, ht - 0.114, 0.022, glass);
      if (n === 76 || n === 71) box(a, b + ht * 0.72, 0.265, step, 0.053, 0.07, trim);
      if (shade) {
        const drop = ht * (0.17 + 0.08 * (i % 2));
        box(a, b + ht - drop / 2, 0.281, step - 0.04, drop, 0.051, '#c7c1af');
        box(a, b + ht - drop, 0.302, step - 0.04, 0.048, 0.045, iron);
      }
    }
  }
  function garage(t: number, width: number) {
    box(t, 1.16, 0.145, width + 0.16, 2.56, 0.161, iron);
    for (let i = 0; i < 8; i++) box(t, 0.195 + i * 0.291, 0.237, width, 0.281, 0.046, n === 70 ? '#686f6f' : '#7f7062');
    for (let i = -1; i <= 1; i++) light.box(t + i * width * 0.286, 1.936, 0.265, width * 0.242, 0.184, 0.023, glass);
  }
  if (n === 70) {
    garage(-1.5, 3.54);
    garage(2.49, 3.57);
    window(0.13, 2.934, 9.82, 0.645, 9);
  } else if (n === 72) {
    window(-2.51, 0.653, 5.19, 1.778, 5, true);
    window(1.616, 1.076, 1.682, 1.351, 2);
    // The dormer cuts back into the front pitch.
    box(-0.51, h + 0.498, -2.61, 4.274, 1.326, 3.22, iron);
    box(-0.51, h + 1.182, -2.66, 4.51, 0.124, 3.63, trim);
    for (let i = 0; i < 4; i++) light.box(-2.064 + i * 1.04, h + 0.69, -0.983, 0.928, 0.765, 0.044, glass);
  } else if (n === 74) {
    window(-0.849, 0.578, 2.84, 1.881, 3);
    garage(2.729, 3.235);
    for (const a of [-3.34, -0.85, 2.72]) window(a, 3.36, a > 0 ? 2.36 : 1.75, 1.61, 2, a < 0);
  } else {
    const semi = n === 71 || n === 73;
    window(
      jamb * (semi ? 1.147 : 0.928),
      semi ? 0.462 : 0.773,
      semi ? 4.523 : 2.938,
      semi ? 2.082 : 1.584,
      semi ? 4 : 3,
      n === 78,
    );
    const count = semi ? 3 : 2;
    for (let i = 0; i < count; i++)
      window(w * ((i + 0.5) / count - 0.5), h - 2.321, semi ? 1.935 : 1.62, 1.643, 2, (n + i) % 3 === 0);
    if (n === 73 || n === 76) {
      box(jamb, 0.514, 0.345, 2.44, 0.274, 0.427, '#8e6249');
      for (let i = -4; i <= 4; i++)
        shell.disk(
          jamb + 0.249 * i,
          0.68 + Math.sin(i) * 0.047,
          0.36,
          0.123,
          0.14,
          0.196,
          i % 3 ? '#456135' : '#803747',
          6,
        );
    }
  }
  return {
    number: n,
    base: house.base,
    x: bendX + (x + u) / 2,
    z: bendZ + (z + v) / 2,
    angle: -Math.atan2(v - z, u - x),
    bell,
    body: shell.finish(),
    glass: light.finish(),
  };
}
