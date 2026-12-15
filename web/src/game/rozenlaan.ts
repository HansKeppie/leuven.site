import { endPole, endSigns } from '../../../shared/philipsEnd.ts';
import { crownPole } from '../../../shared/philipsBend.ts';
import { esplanadePole } from '../../../shared/esplanade.ts';
import { burchtPole } from '../../../shared/philipsGardens.ts';
import { westEndPole } from '../../../shared/hoegaard.ts';
import { philipsPole, philipsX, philipsZ, philipsYields } from '../../../shared/philipslaan.ts';
import { hofWalls, hofFront } from './vengerhof.ts';
import { hofPole } from '../../../shared/vengerhof.ts';
import { vengerWalls, vengerFront } from './vengerstraat.ts';
import { vengerPole } from '../../../shared/vengerstraat.ts';
import { rondHouses, rondPole } from '../../../shared/rondelaan.ts';
import { rondFront } from './rondelaan.ts';
import * as T from 'three';
import { cornerHouses, rozenPole, rx, rz } from '../../../shared/rozenlaan.ts';
import { streetModel } from './streetModel.ts';
import { streetPlate, trafficSign } from './bierbeekstraat.ts';
import { wallFinish, carvedFinish } from './masonry.ts';
import { receiveStreetSun } from './streetLighting.ts';

const stone = '#aaa89a',
  iron = '#424943',
  trim = '#ebe8d8',
  slate = '#5a6062';
export function cornerFront(house: (typeof cornerHouses)[number]) {
  const west = house.number === 54;
  const { eaves: h, rise } = house;
  // Face the front garden across Oudebaan. The return is the wall that
  // backs onto the Rozenlaan footway. Preserve the baked wall alignment.
  const [x, z, u, v] = west ? [-18.625, -7.4375, -8.8125, -8.1875] : [13.125, -10.75, 24.8125, -12.0625];
  const w = Math.hypot(u - x, v - z),
    length = west ? 13.9 : 8.1;
  const side = west ? 1 : -1;
  const brick = west ? '#b57b5c' : '#924932',
    frame = west ? iron : trim;
  const shell = streetModel(),
    glass = streetModel();
  const { box, rod } = shell;
  box(0, h / 2 - 0.16, 0.045, w, h + 0.32, 0.105, brick, 1);
  box(0, 0.1, 0.132, w, 0.46, 0.126, slate);
  box(side * (w / 2 + 0.033), h / 2 - 0.16, -length / 2, 0.132, h + 0.32, length + 0.174, brick, 1);
  box(side * (w / 2 + 0.104), 0.1, -length / 2, 0.118, 0.46, length + 0.17, slate);
  // A separate gable face prevents the generic windows showing through.
  if (west) {
    const g = new T.BufferGeometry();
    g.setAttribute(
      'position',
      new T.Float32BufferAttribute([-w / 2, h - 0.02, 0.105, w / 2, h - 0.02, 0.105, 0, h + rise, 0.105], 3),
    );
    g.computeVertexNormals();
    shell.paint(g, brick, 1);
    for (const s of [-1, 1]) {
      const angle = Math.atan2(rise, w / 2);
      shell.paint(
        new T.BoxGeometry(Math.hypot(w / 2, rise) + 0.32, 0.206, 0.32)
          .rotateZ(-s * angle)
          .translate(s * (w / 4 + 0.095), h + rise / 2 - 0.09, 0.139),
        trim,
      );
    }
    const half = w / 2;
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 2; j++) {
        for (const [dy, col] of [
          [0.101, '#8e9497'],
          [0.163, '#303d4e'],
        ] as const) {
          const d = dy > 0.12 ? 0.047 : 0;
          const f = 0.24 + j * 0.278;
          shell.paint(
            new T.BoxGeometry(1.76 - d, 0.052, 1.12 - d)
              .rotateZ(Math.atan2(rise, half))
              .translate(-half * (1 - f), h + rise * f + dy, -6.41 - i * 1.193),
            col,
          );
        }
      }
  } else {
    box(0, h - 0.065, 0.245, w + 0.4, 0.149, 0.565, trim);
    box(0, h + 0.016, 0.505, w + 0.49, 0.122, 0.115, slate);
    // Glazing on the south roof pitch.
    for (const a of [-1.57, 1.57]) {
      const d = length / 2;
      for (const [dy, c] of [
        [0.14, iron],
        [0.19, '#466072'],
      ] as const) {
        const inset = dy > 0.16 ? 0.13 : 0;
        shell.paint(
          new T.BoxGeometry(1.12 - inset, 0.058, 1.48 - inset)
            .rotateX(Math.atan2(rise, d))
            .translate(a, h + 0.47 * rise + dy, -0.47 * d),
          c,
        );
      }
    }
  }
  box(side * (w / 2 + 0.192), h - 0.022, -length / 2, 0.434, 0.19, length + 0.39, trim);
  rod([side * (w / 2 + 0.384), h + 0.06, 0.117], [side * (w / 2 + 0.384), h + 0.06, -length - 0.18], 0.08, slate, 10);
  for (const s of [-1, 1]) {
    const a = s * (w / 2 - 0.177);
    rod([a, -0.06, 0.169], [a, h - 0.29, 0.169], 0.055, slate, 10);
    rod([a, h - 0.29, 0.169], [a + s * 0.233, h - 0.09, 0.233], 0.053, slate, 10);
  }
  // Sills, lintels, mullions and recessed panes wrap around the corner.
  function bay(a: number, bottom: number, width: number, height: number, count: number, back = false) {
    function part(m: typeof shell, t: number, y: number, d: number, span: number, ht: number, th: number, c: string) {
      if (back) m.box(side * (w / 2 + d), y, -t, th, ht, span, c);
      else m.box(t, y, d, span, ht, th, c);
    }
    const y = bottom + height * 0.5;
    part(shell, a, y, 0.131, width + 0.07, height + 0.08, 0.047, iron);
    part(shell, a, bottom - 0.066, 0.228, width + 0.247, 0.115, 0.277, stone);
    part(shell, a, bottom + height + 0.115, 0.186, width + 0.25, 0.153, 0.16, west ? stone : trim);
    for (const s of [-1, 1]) part(shell, a, y + (s * (height - 0.076)) / 2, 0.187, width, 0.081, 0.101, frame);
    for (let i = 0; i <= count; i++) {
      const t = a + width * (i / count - 0.5);
      part(shell, t, y, 0.197, 0.09, height, 0.097, frame);
      if (i === count) continue;
      const mid = t + width / (2 * count);
      part(glass, mid, y, 0.162, width / count - 0.063, height - 0.07, 0.014, '#405c6a');
      if (!west || back)
        part(shell, mid, y + 0.43 * height - 0.061, 0.183, width / count - 0.06, 0.196, 0.026, '#b1aa97');
    }
    if (!west) part(shell, a, y + 0.19, 0.196, width, 0.064, 0.117, frame);
  }
  if (west) {
    bay(-3.01, 0.71, 2.52, 1.74, 3);
    bay(2.184, 0.57, 3.389, 1.958, 4);
    bay(-1.32, 3.59, 1.16, 1.62, 2);
    bay(1.32, 3.59, 1.16, 1.62, 2);
    bay(2.32, 0.89, 2.42, 1.44, 2, true);
    bay(6.11, 1.48, 1.29, 0.87, 2, true);
    bay(11.82, 0.8, 2.24, 1.58, 2, true);
  } else {
    bay(-4.37, 0.7, 1.871, 1.72, 2);
    bay(0.064, 0.63, 2.38, 1.824, 3);
    bay(2.34, 0.83, 2.62, 1.57, 3, true);
    bay(6.31, 1.3, 1.87, 1.09, 2, true);
    box(3.62, 1.158, 0.183, 3.744, 2.452, 0.144, iron);
    for (let i = 0; i < 11; i++) box(3.62, 0.12 + 0.199 * i, 0.279, 3.47, 0.182, 0.047, i % 2 ? trim : '#dad7cb');
    box(3.62, 2.45, 0.226, 3.861, 0.174, 0.26, stone);
    box(3.62, 0.76, 0.322, 0.32, 0.067, 0.053, iron);
  }
  const door = west ? -0.684 : -2.48;
  box(door, 1.17, 0.185, 1.392, 2.52, 0.144, stone);
  box(door, 1.146, 0.237, 1.177, 2.312, 0.108, west ? '#544638' : iron);
  for (const s of [-1, 1]) glass.box(door + s * 0.24, 1.52, 0.305, 0.387, 1.32, 0.031, '#3b586e');
  box(door, 0.75, 0.318, 0.396, 0.059, 0.051, '#c7c9bc');
  box(door + 0.436, 1.15, 0.347, 0.046, 0.541, 0.067, trim);
  box(door, 2.558, 0.451, 1.931, 0.183, 0.864, west ? trim : iron);
  box(door, 0.053, 0.407, 1.525, 0.19, 0.741, stone);
  box(door - 0.837, 1.392, 0.183, 0.124, 0.198, 0.087, iron);
  const flueX = west ? 0.479 : -1.85,
    flueZ = west ? -3.66 : -4.24;
  box(flueX, h + rise - 0.305, flueZ, 0.559, 1.986, 0.684, brick, 1);
  box(flueX, h + rise + 0.717, flueZ, 0.683, 0.123, 0.782, stone);
  return {
    x: rx + (x + u) / 2,
    z: rz + (z + v) / 2,
    angle: -Math.atan2(v - z, u - x),
    body: shell.finish(),
    glass: glass.finish(),
  };
}

const corners = {
  Tiensesteenweg: { site: endPole, main: 1.126, side: -0.351, make: () => [] },
  'Spaanse-Kroonlaan': { site: crownPole, main: 0.5, side: -1.01, make: () => [] },
  Esplanadelaan: { site: esplanadePole, main: 0.448, side: -1.123, make: () => [] },
  'Spaanse-Burchtlaan': { site: burchtPole, main: 0.448, side: -1.16, make: () => [] },
  Hoegaardsestraat: { site: westEndPole, main: 0.448, side: -0.991, make: () => [] },
  Philipslaan: { site: philipsPole, main: -0.411, side: 1.115, make: () => [] },

  Vengerhof: { site: hofPole, main: -0.467, side: 1.47, make: () => hofWalls.map(hofFront) },
  Vengerstraat: { site: vengerPole, main: 0.493, side: -0.555, make: () => vengerWalls.map(vengerFront) },
  Rondelaan: {
    site: rondPole,
    main: 0.34,
    side: Math.PI / 2 + 0.15,
    make: () =>
      rondHouses.map((h) => ({
        ...rondFront(h),
        base: h.base,
        label: h.number === '2A' ? 'Rondelaan 2A' : 'Oudebaan 64',
      })),
  },
  Rozenlaan: {
    site: rozenPole,
    main: 0.061,
    side: Math.PI / 2 + 0.061,
    make: () => cornerHouses.map((h) => ({ ...cornerFront(h), base: h.base, label: 'Oudebaan ' + h.number })),
  },
};

export function oudebaanCorner(
  name: keyof typeof corners,
  parent: T.Group,
  floor: (x: number, z: number) => number,
  casters: T.Mesh[],
  depth: T.Material,
) {
  const root = new T.Group();
  const { site, main, side, make } = corners[name];
  const through =
    name === 'Hoegaardsestraat' ||
    name === 'Spaanse-Burchtlaan' ||
    name === 'Esplanadelaan' ||
    name === 'Spaanse-Kroonlaan' ||
    name === 'Tiensesteenweg'
      ? 'Philipslaan'
      : 'Oudebaan';
  root.name = name + ' · ' + through;
  parent.add(root);
  const walls = wallFinish(),
    glass = carvedFinish();
  const labels: ReturnType<typeof streetPlate>[] = [];
  const pole = new T.Group();
  const signs: T.Mesh[] = [];
  function add(name: string, geometry: T.BufferGeometry, x: number, y: number, z: number, angle: number) {
    const object = new T.Mesh(geometry, walls);
    object.name = name;
    object.userData.depth = depth;
    casters.push(object);
    object.position.set(x, y, z);
    object.rotation.y = angle;
    root.add(object);
    return object;
  }
  function build() {
    const fronts = make();
    for (const built of fronts) {
      const body = add(built.label, built.body, built.x, built.base, built.z, built.angle);
      body.add(new T.Mesh(built.glass, glass));
    }
    if (name === 'Philipslaan' || name === 'Tiensesteenweg') {
      const posts =
        name === 'Tiensesteenweg'
          ? endSigns
          : philipsYields.map(([u, v, angle]) => ({ x: philipsX + u, z: philipsZ + v, angle, kind: 'yield' }));
      for (const { x, z, angle, kind } of posts) {
        const post = streetModel();
        post.disk(0, 1.091, 0, 0.043, 0.051, 2.426, '#90958f');
        for (const [y, r] of [
          [0.096, 0.083],
          [2.074, 0.066],
          [2.283, 0.066],
        ])
          post.disk(0, y, 0, r, r, 0.093, iron);
        if (kind === 'zebra') {
          post.box(0, 2.25, 0.06, 0.68, 0.68, 0.025, slate);
          const support = add('Tiensesteenweg · crossing', post.finish(), x, 0, z, angle);
          const face = trafficSign(kind);
          face.position.set(0, 2.25, 0.078);
          support.add(face);
          labels.push(face);
          signs.push(support);
          continue;
        }
        const plate = new T.Shape();
        plate.moveTo(-0.342, 0.278);
        plate.lineTo(0.342, 0.278);
        plate.lineTo(0, -0.323);
        plate.closePath();
        // Keep the reverse face neutral when looking back from Oudebaan.
        const panel = new T.ExtrudeGeometry(plate, { depth: 0.023, bevelEnabled: false });
        panel.translate(0, 2.205, 0.053);
        post.paint(panel, slate);
        const support = add(name + ' · give way', post.finish(), x, 0, z, angle);
        const face = trafficSign('yield');
        face.position.set(0, 2.205, 0.081);
        support.add(face);
        labels.push(face);
        signs.push(support);
      }
    }
    const model = streetModel();
    if (name !== 'Tiensesteenweg') {
      model.disk(0, 1.417, 0, 0.048, 0.066, 3.153, '#898f89');
      model.disk(0, 0.084, 0, 0.12, 0.15, 0.25, slate);
    }
    for (const [text, angle, y] of [
      [through, main, 2.36],
      [name, side, 2.82],
    ] as const) {
      // The Philipslaan plate here sits above the corner shop door.
      if (name === 'Hoegaardsestraat' && text === through) continue;
      const w = text === 'Oudebaan' ? 1.06 : 1.415;
      // The pole fits inside both double-sided signs, behind the lettering.
      model.paint(new T.BoxGeometry(w, 0.251, 0.122).rotateY(angle).translate(0, y, 0), iron);
      for (const a of [angle, angle + Math.PI]) {
        const face = streetPlate(text);
        face.name = text;
        face.rotation.y = a;
        face.position.set(0.068 * Math.sin(a), y, 0.068 * Math.cos(a));
        pole.add(face);
        labels.push(face);
      }
    }
    const support = add(name + ' · pole', model.finish(), 0, 0, 0, 0);
    pole.add(support);
    root.add(pole);
    receiveStreetSun(root);
  }
  return {
    update(x: number, z: number) {
      root.visible = Math.abs(x - site.x) < 157 && Math.abs(z - site.z) < 157;
      if (!root.visible) return;
      if (!root.children.length) build();
      // At this corner the plates are attached to a lamp. Match its draw radius.
      pole.visible = name !== 'Tiensesteenweg' || (Math.abs(x - site.x) <= 85 && Math.abs(z - site.z) <= 85);
      pole.position.set(site.x, floor(site.x, site.z), site.z);
      for (const sign of signs) sign.position.y = floor(sign.position.x, sign.position.z);
    },
    dispose() {
      root.traverse((o) => {
        if (o instanceof T.Mesh) o.geometry.dispose();
      });
      for (const label of labels) {
        label.material.map?.dispose();
        label.material.dispose();
      }
      walls.dispose();
      glass.dispose();
    },
  };
}
