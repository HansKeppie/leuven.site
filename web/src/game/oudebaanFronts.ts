import * as T from 'three';
import { southFronts, type SouthFront } from '../../../shared/oudebaanFronts.ts';
import { streetModel } from './streetModel.ts';
import { wallFinish, carvedFinish } from './masonry.ts';
import { paintedSign, lettering } from './mechelsestraatSignArt.ts';
import { receiveStreetSun } from './streetLighting.ts';

const stone = '#aaa89d',
  iron = '#434a4b',
  zinc = '#727878',
  pale = '#e6e1d3';
export function houseFront(house: SouthFront) {
  // The local origin sits on the front wall. +Z points into Oudebaan.
  const { number: n, eaves: h, rise } = house;
  const w = Math.hypot(house.endX - house.x, house.endZ - house.z);
  const flats = n >= 7;
  const brick = n === 9 ? '#9e7057' : n === 7 ? '#895c44' : n === 5 ? '#b56843' : '#8c4231';
  const frame = flats ? '#41494a' : n === 3 ? '#dcdccd' : '#435556';
  const shell = streetModel(),
    glass = streetModel();
  const { box, rod } = shell;
  const light = flats ? '#b4b1a3' : '#d2c4ac';
  const door = flats ? (n === 9 ? -4.64 : 4.64) : n === 5 ? -1.98 : 1.88;
  box(0, h / 2 - 0.16, 0.055, w, h + 0.32, 0.125, brick, 1);
  box(0, 0.135, 0.145, w, 0.57, 0.09, '#595954');
  box(0, h - 0.065, 0.19, w + 0.05, 0.16, 0.41, light);
  box(0, h + 0.025, 0.396, w + 0.08, 0.153, 0.12, iron);
  rod([-w / 2, h + 0.059, 0.446], [w / 2, h + 0.059, 0.446], 0.055, zinc, 10);
  // Gutters turn under the cornice and terminate in cast iron shoes.
  for (const x of flats ? [0.24 - w / 2, w / 2 - 0.24] : [n === 3 ? 0.22 - w / 2 : w / 2 - 0.22]) {
    rod([x, 0.1, 0.18], [x, h - 0.39, 0.18], 0.049, zinc, 10);
    rod([x, h - 0.39, 0.18], [x, h - 0.012, 0.414], 0.049, zinc, 10);
    rod([x, -0.06, 0.185], [x, 0.44, 0.185], 0.069, iron, 10);
    for (let i = 0; i < 4; i++) box(x, 0.62 + 1.41 * i, 0.182, 0.137, 0.04, 0.105, iron);
  }
  function windowAt(x: number, bottom: number, width: number, height: number, lights = 2, blinds = false) {
    const y = bottom + height * 0.5;
    box(x, y, 0.131, width + 0.15, height + 0.11, 0.026, '#322f2c');
    box(x, bottom - 0.068, 0.217, width + 0.23, 0.104, 0.29, stone);
    box(x, bottom + height + 0.08, 0.154, width + 0.13, 0.118, 0.121, flats ? brick : light, flats ? 1 : 0);
    for (const sign of [-1, 1]) {
      box(x + sign * (width / 2 - 0.034), y, 0.184, 0.078, height, 0.106, frame);
      box(x, y + sign * (height / 2 - 0.032), 0.184, width, 0.069, 0.11, frame);
    }
    const panel = (width - 0.076) / lights;
    for (let i = 0; i < lights; i++) {
      const u = x + (i - 0.5 * (lights - 1)) * panel;
      glass.box(u, y, 0.157, panel - 0.045, height - 0.074, 0.014, (i + n) % 2 ? '#385366' : '#354c59');
      if (i) box(u - panel / 2, y, 0.189, 0.064, height, 0.096, frame);
      if (blinds) {
        const len = 0.21 + ((i + n) % 3) * 0.13;
        box(u, bottom + height - 0.071 - len / 2, 0.172, panel - 0.05, len, 0.015, '#a5a091');
        for (let j = 0; j < len - 0.03; j += 0.061)
          box(u, bottom + height - 0.09 - j, 0.185, panel - 0.055, 0.009, 0.017, '#6f716d');
      }
    }
    if (!flats) box(x, y + height * 0.22, 0.196, width, 0.053, 0.08, frame);
  }
  // Entry, flush fanlight, paired handles and bell panel.
  box(door, 1.26, 0.158, 1.21, 2.52, 0.083, iron);
  glass.box(door, 2.23, 0.206, 0.943, 0.421, 0.03, '#344e5f');
  for (const s of [-1, 1]) {
    box(door + s * 0.58, 1.25, 0.214, 0.087, 2.5, 0.191, stone);
    box(door + s * 0.242, 1.032, 0.209, 0.443, 1.85, 0.031, flats ? '#283135' : n === 3 ? '#314755' : '#74492f');
    glass.box(door + s * 0.242, 1.36, 0.231, 0.322, flats ? 1.12 : 0.72, 0.023, '#415966');
  }
  box(door, 2.55, 0.29, 1.46, 0.096, 0.53, stone);
  box(door, 0.044, 0.31, 1.36, 0.136, 0.535, '#706e66');
  rod([door + 0.086, 0.86, 0.297], [door + 0.086, 1.26, 0.297], 0.019, '#cbc7b2');
  for (const y of [0.86, 1.26]) rod([door + 0.086, y, 0.222], [door + 0.086, y, 0.297], 0.017, iron);
  const bell = door + Math.sign(door) * 0.775;
  box(bell, 1.32, 0.16, 0.154, flats ? 0.425 : 0.166, 0.1, '#6f7169');
  for (let i = 0; i < (flats ? 4 : 1); i++) box(bell, 1.36 - i * 0.073, 0.215, 0.105, 0.032, 0.02, pale);
  if (flats) {
    const sign = Math.sign(door);
    for (const [x, width] of [
      [-5.67, 3.83],
      [-1.85, 2.39],
      [1.41, 2.16],
      [6.38, 1.45],
    ]) {
      windowAt(x * sign, 0.74, width, 1.86, width > 3 ? 3 : 2, x < 0);
      windowAt(x * sign, 3.74, width, 1.92, width > 3 ? 3 : 2, n === 9);
    }
    windowAt(door, 3.41, 1.87, 2.34);
    // Two projecting first-floor doors with painted steel guardrails.
    for (const x of [door, -sign * 5.67]) {
      const span = x === door ? 2.36 : 4.09;
      box(x, 3.268, 0.607, span, 0.177, 1.139, stone);
      box(x, 4.234, 1.133, span, 0.052, 0.054, iron);
      box(x, 3.46, 1.133, span, 0.044, 0.044, iron);
      for (let j = 0; j <= Math.ceil(span / 0.132); j++)
        box(x + span * (j / Math.ceil(span / 0.132) - 0.5), 3.83, 1.133, 0.023, 0.93, 0.023, iron);
      for (const s of [-1, 1]) {
        box(x + s * span * 0.5, 4.234, 0.638, 0.049, 0.054, 1.047, iron);
        for (let i = 0; i < 7; i++) box(x + s * span * 0.5, 3.83, 0.223 + i * 0.123, 0.026, 0.92, 0.026, iron);
      }
    }
    box(0, 3.067, 0.153, w, 0.155, 0.132, light);
    box(door, 2.704, 0.542, 2.03, 0.126, 0.914, iron);
    for (const s of [-1, 1]) rod([door + s * 0.89, 2.74, 0.942], [door + s * 0.89, 3.153, 0.212], 0.012, iron);
    // Letter slots sit between the entrance and the next bay.
    const mail = door - sign * 1.37;
    box(mail, 1.215, 0.194, 0.56, 0.76, 0.119, iron);
    for (let i = 0; i < 4; i++) {
      box(mail, 1.475 - i * 0.173, 0.26, 0.503, 0.147, 0.021, zinc);
      box(mail, 1.51 - i * 0.173, 0.277, 0.405, 0.028, 0.025, '#242628');
    }
    // Clip the boxes to the top rail, clear of the glass.
    for (const x of n === 7 ? [-6.6, -5.14] : [door + 0.4]) {
      for (const u of [-0.31, 0.31]) box(x + u, 4.12, 1.196, 0.046, 0.29, 0.15, iron);
      box(x, 4.112, 1.293, 0.934, 0.226, 0.215, n === 7 ? '#a3553a' : '#67685c');
      box(x, 4.22, 1.293, 0.965, 0.055, 0.236, n === 7 ? '#bd7151' : '#828479');
      for (let i = 0; i < 7; i++) {
        const u = x + (i - 3) * 0.131,
          y = 4.25 + 0.04 * Math.sin(4 * i + n);
        shell.paint(new T.IcosahedronGeometry(0.126).translate(u, y, 1.3), i % 2 ? '#526c30' : '#667d38');
        if (i % 3 !== 2)
          shell.paint(new T.IcosahedronGeometry(0.064).translate(u, y + 0.104, 1.35), n === 7 ? '#c54844' : '#f3e8c5');
      }
    }
  } else {
    const side = n === 3 ? -1 : 1;
    if (n === 5) {
      // A recessed, panelled garage with three narrow upper lights.
      box(0.81, 1.162, 0.169, 3.315, 2.387, 0.118, '#373934');
      for (let i = 0; i < 12; i++)
        box(0.81, 0.125 + i * 0.184, 0.239, 3.134, 0.171, 0.033, i % 2 ? '#686a65' : '#626560');
      for (let i = -1; i <= 1; i++) glass.box(0.81 + i * 0.917, 1.868, 0.268, 0.778, 0.22, 0.034, '#314758');
      box(0.81, 0.834, 0.28, 0.223, 0.047, 0.067, iron);
      box(0.81, 2.419, 0.242, 3.582, 0.128, 0.26, light);
    } else windowAt(0.873 * side, 0.662, 2.887, 1.728, 3, true);
    for (const x of [-1.52, 1.45]) windowAt(x, 3.501, 1.695, 1.94, 2, x * side > 0);
    box(0, 2.96, 0.144, w, 0.09, 0.19, light);
    box(0, 6.044, 0.144, w, 0.07, 0.19, light);
  }
  // Flush skylights track the measured slope. Solar modules face the garden.
  const half = flats ? 5.985 : 4.88;
  const pitch = Math.atan2(rise, half);
  function roofPlate(x: number, f: number, y: number, width: number, length: number, color: string, back = false) {
    const sign = back ? -1 : 1;
    shell.paint(
      new T.BoxGeometry(width, 0.046, length)
        .rotateX(sign * pitch)
        .translate(x, h + rise * f + y, back ? half * (f - 2) : -half * f),
      color,
    );
  }
  for (const x of flats ? [-3.67, -1.23, 1.28, 3.71] : [-1.34, 0.92]) {
    roofPlate(x, 0.444, 0.087, 1.01, 1.42, iron);
    roofPlate(x, 0.444, 0.134, 0.857, 1.26, '#49647b');
    roofPlate(x, 0.444, 0.168, 0.026, 1.26, zinc);
  }
  if (!flats) {
    for (let j = 0; j < (n === 5 ? 4 : 3); j++)
      for (let i = 0; i < 2; i++) {
        const x = -1.882 + j * 1.14,
          f = 0.273 + i * 0.284;
        roofPlate(x, f, 0.143, 1.112, 1.836, '#818688', true);
        roofPlate(x, f, 0.181, 1.078, 1.762, '#263340', true);
      }
  }
  const flue = flats ? 1.68 : n === 3 ? -2.4 : 2.44;
  box(flue, h + rise - 0.19, -half - 0.537, 0.477, 1.65, 0.636, brick, 1);
  box(flue, h + rise + 0.65, -half - 0.537, 0.582, 0.098, 0.738, stone);
  return { body: shell.finish(), glass: glass.finish(), bell };
}

type BuiltHouse = Omit<ReturnType<typeof houseFront>, 'bell'> & {
  number: number;
  base: number;
  x: number;
  z: number;
  angle: number;
} & ({ bell: number; plate?: string } | { signs: () => ReturnType<typeof paintedSign>[] });
export function easternFronts(parent: T.Group, casters: T.Mesh[], depth: T.Material) {
  return streetFronts(parent, casters, depth, 'Oudebaan · 3–9', 4324, 2019, () =>
    southFronts.map((h) => ({
      ...houseFront(h),
      number: h.number,
      base: h.base,
      angle: Math.PI - Math.atan2(h.endZ - h.z, h.endX - h.x),
      x: (h.x + h.endX) / 2,
      z: (h.z + h.endZ) / 2,
    })),
  );
}

export function streetFronts(
  parent: T.Group,
  casters: T.Mesh[],
  depth: T.Material,
  name: string,
  cx: number,
  cz: number,
  make: () => BuiltHouse[],
) {
  const walls = wallFinish(),
    glass = carvedFinish();
  const group = new T.Group();
  group.name = name;
  parent.add(group);
  const parts: T.BufferGeometry[] = [];
  const labels: T.Mesh<T.PlaneGeometry, T.MeshStandardMaterial>[] = [];
  function build() {
    for (const built of make()) {
      const root = new T.Mesh(built.body, walls);
      root.name = name.split(' · ')[0] + ' ' + built.number;
      root.userData.depth = depth;
      root.add(new T.Mesh(built.glass, glass));
      casters.push(root);
      parts.push(built.body, built.glass);
      root.rotation.y = built.angle;
      root.position.set(built.x, built.base, built.z);
      if ('signs' in built) {
        for (const sign of built.signs()) {
          labels.push(sign);
          root.add(sign);
        }
        group.add(root);
        continue;
      }
      const label = built.plate ?? String(built.number);
      const width = label.length > 3 ? 0.32 : 0.18;
      const plate = paintedSign(
        width,
        0.156,
        (c) => {
          c.fillStyle = '#283749';
          c.fillRect(-width / 2, -0.078, width, 0.156);
          lettering(c, label, 'bold @ Arial', 0.123, '#fcf7e9', width - 0.04, 0, 0.005);
        },
        140,
      );
      labels.push(plate);
      plate.position.set(built.bell, 1.66, 0.151);
      root.add(plate);
      group.add(root);
    }
    receiveStreetSun(group);
  }
  return {
    update(x: number, z: number) {
      group.visible = Math.abs(x - cx) < 172 && Math.abs(z - cz) < 135;
      if (group.visible && !group.children.length) build();
    },
    dispose() {
      for (const p of parts) p.dispose();
      walls.dispose();
      glass.dispose();
      for (const label of labels) {
        label.material.map?.dispose();
        label.material.dispose();
        label.geometry.dispose();
      }
    },
  };
}
