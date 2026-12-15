import { BufferGeometry, Float32BufferAttribute } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bicycle } from './livingCycles.ts';
import { bureau, cafeTables, look, parasol, patio, salonPots, smets } from '../../../shared/oudebaanShops.ts';
import { streetModel } from './streetModel.ts';
import { paintedSign, lettering } from './mechelsestraatSignArt.ts';

const ivory = '#e9e3d4',
  iron = '#2c3233',
  zinc = '#777772',
  stone = '#928d81',
  red = '#9e2428';

function cycleSigns() {
  const site = smets;
  const sign = paintedSign(
    3.64,
    0.52,
    (c) => {
      lettering(c, 'FIETSEN', 'bold @ Arial', 0.184, '#b74925', 1.18, -1.12, 0, 0.019);
      lettering(c, 'JOS SMETS', 'bold @ Arial', 0.299, iron, 2.18, 0.656, 0, 0.015);
    },
    1024,
  );
  sign.position.set(0, 2.695, 0.403);
  sign.name = site.name + ' · lettering';
  const number = paintedSign(
    0.186,
    0.145,
    (c) => {
      c.fillStyle = iron;
      c.fillRect(-0.093, -0.073, 0.186, 0.146);
      lettering(c, String(site.number), 'bold @ Arial', 0.089, ivory, 0.152);
    },
    120,
  );
  number.position.set(site.door + Math.sign(site.door) * 0.705, 1.65, 0.235);
  return [sign, number];
}

export function shopFront(site: typeof look) {
  if (site === bureau) return cafeFront();
  if (site === look) return salonFront();
  const { door, width: w, eaves: h } = site;
  const wall = streetModel(),
    glass = streetModel();
  const { box, rod } = wall;
  const frame = iron;
  box(0, h / 2 - 0.157, 0.024, w, h + 0.304, 0.104, '#afa796');
  box(0, 0.154, 0.087, w, 0.659, 0.132, stone);
  box(0, h - 0.108, 0.161, w, 0.216, 0.349, ivory);
  box(0, h - 0.017, 0.323, w, 0.099, 0.085, zinc);
  const drain = w / 2 - 0.134;
  rod([drain, -0.018, 0.184], [drain, h - 0.283, 0.184], 0.049, zinc, 8);
  rod([drain, h - 0.283, 0.184], [drain, h - 0.069, 0.32], 0.049, zinc, 8);
  for (let y = 0.4; y < h - 0.5; y += 1.53) box(drain, y, 0.173, 0.136, 0.039, 0.127, iron);
  function pane(x: number, bottom: number, width: number, top: number, trim = frame) {
    const y = (bottom + top) / 2;
    box(x, y, 0.12, width + 0.147, top - bottom + 0.122, 0.079, trim);
    glass.box(x, y, 0.17, width, top - bottom, 0.021, '#42515c');
    for (const s of [-1, 1]) {
      box(x + s * (width / 2 + 0.011), y, 0.179, 0.062, top - bottom + 0.102, 0.091, trim);
      box(x, y + s * ((top - bottom) / 2 + 0.011), 0.181, width + 0.049, 0.055, 0.084, trim);
    }
    box(x, bottom - 0.084, 0.183, width + 0.175, 0.092, 0.259, stone);
  }
  pane(door, 0.18, 1.006, 2.326);
  box(door, 0.356, 0.203, 1.064, 0.44, 0.071, frame);
  box(door, 2.02, 0.198, 1.058, 0.061, 0.071, frame);
  box(door, 0.032, 0.222, 1.281, 0.104, 0.364, stone);
  const handle = door - Math.sign(door) * 0.39;
  rod([handle, 0.888, 0.292], [handle, 1.333, 0.292], 0.022, '#c09861', 9);
  for (const y of [0.903, 1.317]) rod([handle, y, 0.17], [handle, y, 0.297], 0.019, iron);

  for (const x of [-1.483, 1.483]) {
    pane(x, 4.352, 1.946, 6.564, ivory);
    box(x, 5.46, 0.186, 0.08, 2.23, 0.081, ivory);
    box(x, 5.984, 0.185, 1.949, 0.07, 0.092, ivory);
  }
  box(0, 3.737, 0.121, w, 0.221, 0.313, stone);
  box(0, 2.71, 0.211, w - 0.639, 0.638, 0.358, ivory);
  box(0, 2.442, 0.353, w - 0.613, 0.053, 0.138, '#b54a2b');
  box(0, 2.967, 0.353, w - 0.613, 0.061, 0.138, iron);
  box(0, 3.248, 0.145, w - 0.722, 0.388, 0.133, frame);
  for (let i = 0; i < 6; i++) glass.box((i - 2.5) * 0.902, 3.249, 0.217, 0.866, 0.319, 0.023, '#455c6f');
  const windowX = -0.784;
  pane(windowX, 0.384, 4.066, 2.321);
  box(windowX, 0.221, 0.322, 4.285, 0.363, 0.522, stone);
  box(windowX, 0.428, 0.323, 4.283, 0.066, 0.519, iron);
  box(windowX, 2.318, 0.334, 4.283, 0.092, 0.524, iron);
  for (const x of [-2.827, windowX, 1.256]) box(x, 1.367, 0.557, 0.066, 1.821, 0.06, iron);
  for (const x of [-2.827, 1.256]) box(x, 1.367, 0.375, 0.069, 1.826, 0.361, iron);
  // Each display bike sits on the sill, inside the three vertical
  // frames. Turn the pair towards each other and keep the grips inside.
  const parts = [wall.finish()];
  for (const dir of [-1, 1]) {
    const bike = streetModel();
    bicycle(bike, 0, dir < 0 ? 1 : 2, false, true);
    const g = bike.finish();
    g.getAttribute('finishKind').array.fill(0);
    g.scale(1, 1, 0.61)
      .rotateY(dir < 0 ? 0 : Math.PI)
      .translate(windowX + dir * 0.997, 0.461, 0.36);
    parts.push(g);
  }
  const body = mergeGeometries(parts)!;
  for (const part of parts) part.dispose();
  return { ...site, body, glass: glass.finish(), signs: cycleSigns };
}

export const westernShops = () => [bureau, look].map(shopFront);

export const cycleShop = () => [shopFront(smets)];

const charcoal = '#52565d',
  plaster = '#e9e7df',
  sky = '#405565',
  white = '#edece8';
type Model = ReturnType<typeof streetModel>;

// Looking along the driveway, positive depth runs away from Oudebaan.
const end = bureau.width / 2;
const side = (mesh: ReturnType<typeof paintedSign>, depth: number, y: number, out: number) => {
  mesh.position.set(end + out, y, -depth);
  mesh.rotation.y = Math.PI / 2;
  return mesh;
};
function tie(c: CanvasRenderingContext2D, r: number) {
  c.fillStyle = '#73cce5';
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#141b29';
  c.beginPath();
  for (const [u, v] of [
    [-0.12, -0.72],
    [0.12, -0.72],
    [0.05, -0.51],
    [0.14, 0.55],
    [0, 0.7],
    [-0.14, 0.55],
    [-0.05, -0.51],
  ])
    c.lineTo(r * u, r * v);
  c.fill();
}
const cafeBays = [-1.76, 1.76];
const cafeWindow = 2.73;
function cafeSigns() {
  const name = side(
    paintedSign(4.5, 0.75, (c) => lettering(c, 'DEN BUREAU', 'bold @ Arial', 0.62, '#191a20', 4.13, 0, 0, 0.009)),
    4.59,
    7.18,
    0.164,
  );
  name.name = bureau.name + ' · lettering';
  const plaque = side(
    paintedSign(
      1.02,
      0.52,
      (c) => {
        for (const [i, t] of ['STELLA', 'ARTOIS'].entries())
          lettering(c, t, 'bold @ Georgia', 0.176, white, 0.813, 0, (i - 0.5) * 0.198, 0.011);
      },
      450,
    ),
    4.75,
    6.42,
    0.234,
  );
  function disc() {
    return paintedSign(0.621, 0.621, (c) => tie(c, 0.295), 256);
  }
  const windows = cafeBays.map((x) => {
    const d = disc();
    d.position.set(x, 1.418, 0.191);
    return d;
  });
  const panels = [
    { depth: patio.front, x: end + 0.02, length: patio.width - 0.02, n: 2 },
    { depth: patio.front, x: end + patio.width, length: patio.length - patio.front, n: 3 },
  ].map(({ depth, x, length, n }) => {
    const banner = paintedSign(
      length,
      1.04,
      (c) => {
        const w = length / n;
        for (let i = 0; i < n; i++) {
          c.save();
          c.translate((i - (n - 1) / 2) * w, 0);
          c.fillStyle = '#263650';
          c.fillRect(-w / 2 + 0.033, -0.52, w - 0.066, 1.04);
          c.fillStyle = '#bd4153';
          c.fillRect(-w / 2 + 0.034, 0.365, w - 0.068, 0.031);
          if (i % 2 === 0) {
            c.translate(0, -0.091);
            tie(c, 0.343);
            c.fillStyle = '#263650';
            c.fillRect(-0.566, 0.369, 1.132, 0.17);
            lettering(c, 'Den Bureau', 'bold @ Arial', 0.158, '#f2616b', 1.056, 0, 0.455, 0.004);
          } else {
            for (const [k, t] of ['SNACKS', 'DRANKEN', 'ZWARE BIEREN'].entries())
              lettering(c, t, 'bold @ Arial', 0.152, white, w - 0.164, 0, (k - 1) * 0.201 - 0.063, 0.017);
          }
          c.restore();
        }
      },
      1024,
    );
    if (n === 3) return side(banner, depth + length / 2, 0.737, patio.width + 0.016);
    banner.position.set(x + length / 2, 0.737, -depth + 0.016);
    return banner;
  });
  const badge = paintedSign(0.302, 0.302, (c) => tie(c, 0.141), 164);
  const address = paintedSign(0.248, 0.126, (c) => lettering(c, '308', 'bold @ Arial', 0.078, white, 0.196), 136);
  address.position.set(end - 0.234, 1.186, 0.305);
  return [
    name,
    plaque,
    address,
    ...windows,
    side(disc(), cafeWindow, 1.418, 0.191),
    side(badge, bureau.door, 1.328, 0.224),
    ...panels,
  ];
}

function cafePatio(m: Model) {
  const { box, rod, disk } = m;
  const { front, length, width } = patio;
  const span = length - front;
  // A low paved apron, two wind screens and a clear exit by the door.
  box(end + width / 2, -0.08, -length / 2, width, 0.272, length, '#99988e');
  for (let i = 0; i <= 2; i++) box(end + (i * width) / 2, 0.68, -front, 0.046, 1.29, 0.046, iron);
  for (let i = 1; i <= 3; i++) box(end + width, 0.68, -front - (span * i) / 3, 0.046, 1.29, 0.046, iron);
  for (const y of [0.169, 1.301]) {
    box(end + width / 2, y, -front, width, 0.043, 0.043, iron);
    box(end + width, y, -front - span / 2, 0.043, 0.043, span, iron);
  }
  box(end + width / 2, 0.737, -front - 0.015, width, 1.043, 0.038, '#25344a');
  box(end + width - 0.015, 0.737, -front - span / 2, 0.038, 1.043, span, '#25344a');
  for (const d of cafeTables) {
    const x = end + 1.58;
    disk(x, 0.12, -d, 0.246, 0.278, 0.091, iron);
    disk(x, 0.454, -d, 0.047, 0.047, 0.721, iron);
    box(x, 0.816, -d, 0.703, 0.047, 0.728, '#bab5a5');
    for (const s of [-1, 1]) {
      const cx = x + s * 0.62;
      box(cx, 0.503, -d, 0.42, 0.056, 0.458, '#c12842');
      box(cx + s * 0.196, 0.729, -d, 0.05, 0.444, 0.45, '#bc1e35');
      for (const u of [-1, 1])
        for (const v of [-1, 1])
          rod([cx + 0.17 * u, 0.07, -d + v * 0.193], [cx + 0.154 * u, 0.48, -d + v * 0.168], 0.019, iron);
    }
  }
  const x = end + parasol.out,
    d = parasol.depth;
  disk(x, 0.135, -d, 0.29, 0.315, 0.153, iron);
  disk(x, 1.534, -d, 0.038, 0.038, 2.994, '#b1aa91');
  for (let i = 0; i < 10; i++) {
    const a = (2 * Math.PI * i) / 10;
    disk(
      x + Math.sin(a) * 0.101,
      1.961,
      -d + Math.cos(a) * 0.101,
      0.012,
      0.16,
      1.966,
      i % 2 ? '#dca143' : '#ebbf67',
      6,
    );
  }
  disk(x, 2.79, -d, 0.078, 0.199, 0.301, '#e1b54e');
}

function cafeFront() {
  const wall = streetModel(),
    glass = streetModel();
  const { box, rod, paint } = wall;
  const { width: w, eaves: h, peak, door } = bureau;
  const depth = 9.33;
  box(0, 1.418, 0.013, w, 3.55, 0.158, charcoal);
  box(0, (h + 3.19) / 2, 0.017, w, h - 3.19, 0.166, plaster);
  box(0, 3.198, 0.18, w, 0.096, 0.43, stone);
  box(0, h - 0.05, 0.158, w, 0.156, 0.642, white);
  box(0, h + 0.033, 0.489, w, 0.053, 0.041, zinc);
  for (const x of cafeBays) {
    box(x, 1.749, 0.116, 1.965, 2.023, 0.074, iron);
    glass.box(x, 1.75, 0.161, 1.822, 1.92, 0.025, sky);
    // Inside the two windows, timber panelling stops below eye level.
    for (let i = 0; i < 9; i++) {
      box(x + (i - 4) * 0.199, 1.068, 0.179, 0.196, 0.549, 0.009, ['#89694c', '#806246', '#765540'][i % 3]);
    }
    box(x, 0.709, 0.177, 2.05, 0.125, 0.301, stone);
    box(x, 5.02, 0.108, 1.784, 1.847, 0.097, white);
    for (const s of [-1, 1]) glass.box(x + s * 0.417, 5.02, 0.166, 0.764, 1.699, 0.034, '#52657b');
    box(x, 4.063, 0.15, 1.88, 0.113, 0.258, stone);
  }
  box(0, 2.66, 0.155, 0.232, 0.321, 0.1, zinc);
  box(end - 0.234, 1.2, 0.19, 0.319, 0.43, 0.211, '#28443b');
  box(end - 0.234, 1.319, 0.302, 0.233, 0.021, 0.022, iron);
  // Clad the exposed gable to the existing ridge. A single triangular
  // face hides the old generated upper windows without a second roof.
  box(end - 0.045, (h + 3.19) / 2, -depth / 2, 0.31, h - 3.19, depth, plaster);
  box(end - 0.034, 1.413, -depth / 2, 0.33, 3.552, depth, charcoal);
  const gable = new BufferGeometry();
  gable.setAttribute(
    'position',
    new Float32BufferAttribute([end + 0.11, h, 0, end + 0.11, h, -depth, end + 0.11, peak, -depth / 2], 3),
  );
  gable.computeVertexNormals();
  paint(gable, plaster);
  for (const d of [0, depth]) rod([end + 0.105, h, -d], [end + 0.105, peak, -depth / 2], 0.062, '#805440', 8);
  rod([end + 0.155, h - 0.13, 0], [end + 0.155, 4.084, -depth], 0.049, zinc);
  rod([end + 0.155, 4.084, -depth], [end + 0.155, 0.154, -depth], 0.049, zinc);
  box(end + 0.146, 6.42, -4.75, 0.15, 0.61, 1.049, '#a6333e');
  box(end + 0.142, 6.42, -4.75, 0.117, 0.679, 1.097, stone);
  for (const s of [-1, 1]) {
    const z = -4.59 + s * 0.991;
    rod([end + 0.134, 7.695, z], [end + 0.456, 7.695, z], 0.019, zinc);
    box(end + 0.457, 7.668, z, 0.135, 0.075, 0.153, iron);
  }
  box(end + 0.136, 1.759, -cafeWindow, 0.052, 2.013, 1.904, iron);
  glass.box(end + 0.167, 1.759, -cafeWindow, 0.024, 1.901, 1.761, sky);
  box(end + 0.199, 0.719, -cafeWindow, 0.285, 0.119, 2.041, stone);
  for (const d of [1.32, 4.091, 6.179]) box(end + 0.193, 2.243, -d, 0.123, 0.316, 0.171, ivory);
  box(end + 0.142, 1.22, -door, 0.063, 2.534, 1.066, iron);
  for (const [y, height] of [
    [0.881, 1.362],
    [2.013, 0.762],
  ])
    glass.box(end + 0.194, y, -door, 0.025, height, 0.916, sky);
  rod([end + 0.254, 0.841, -door + 0.367], [end + 0.254, 1.28, -door + 0.367], 0.026, zinc);
  for (const y of [0.867, 1.254]) rod([end + 0.171, y, -door + 0.367], [end + 0.254, y, -door + 0.367], 0.021, iron);
  for (const s of [-1, 1]) {
    box(end + 0.201, 1.235, -door + s * 0.489, 0.084, 2.44, 0.076, iron);
    box(end + 0.215, 1.235, -door + s * 0.477, 0.084, 2.442, 0.012, '#56585a');
  }
  box(end + 0.179, 2.247, -door + 0.656, 0.093, 0.149, 0.154, '#a13e36');
  box(end + 0.179, 2.318, -door + 0.656, 0.097, 0.04, 0.157, white);
  box(end + 0.207, 0.073, -door, 0.32, 0.151, 1.195, stone);
  cafePatio(wall);
  return { ...bureau, body: wall.finish(), glass: glass.finish(), signs: cafeSigns };
}

function salonSigns() {
  const name = paintedSign(3.75, 0.812, (c) => {
    lettering(c, 'Kapsalon', 'bold @ Arial', 0.191, '#171c22', 0.98, -1.34, 0.154);
    lettering(c, 'DAMES - HEREN', 'bold @ Arial', 0.089, '#ee5546', 0.941, -1.23, 0.292);
    // The two round handles of the scissors form the middle letters of LOOK.
    for (const dir of [-1, 1]) {
      lettering(c, dir < 0 ? 'L' : 'K', 'bold @ Arial', 0.423, '#171c22', 0.287, 0.039 + dir * 0.474, 0.2);
      c.save();
      c.translate(0.039, 0);
      c.scale(dir, 1);
      c.lineWidth = 0.046;
      c.strokeStyle = '#ed5243';
      c.beginPath();
      c.arc(0.177, 0.199, 0.129, 0, Math.PI * 2);
      c.stroke();
      c.lineWidth = 0.024;
      c.beginPath();
      c.moveTo(-0.122, 0.068);
      c.lineTo(0.291, -0.346);
      c.quadraticCurveTo(0.375, -0.234, 0.267, -0.139);
      c.lineTo(0.054, 0.075);
      c.stroke();
      c.restore();
    }
    c.beginPath();
    c.arc(0.039, 0.02, 0.036, 0, Math.PI * 2);
    c.strokeStyle = '#ed5243';
    c.lineWidth = 0.02;
    c.stroke();
  });
  name.name = look.name + ' · lettering';
  name.position.set(0, 2.661, 0.224);
  const number = paintedSign(0.306, 0.224, (c) => lettering(c, '300', 'bold @ Arial', 0.162, iron, 0.274), 180);
  number.position.set(-2.024, 1.585, 0.137);
  return [name, number];
}

function conifer(m: Model, x: number) {
  const z = 0.38;
  m.disk(x, 0.131, z, 0.261, 0.181, 0.227, '#6a6867', 16);
  m.disk(x, 0.334, z, 0.215, 0.263, 0.194, '#7c7b76', 16);
  m.disk(x, 0.437, z, 0.196, 0.206, 0.029, '#494134');
  m.disk(x, 0.809, z, 0.008, 0.035, 0.802, '#79543f');
  for (let i = 0; i < 5; i++) {
    const r = 0.262 - 0.039 * i,
      y = 0.537 + 0.131 * i;
    m.disk(x, y + 0.112, z, 0.027, r, 0.306, ['#335025', '#3f5e29', '#506d34', '#517237', '#678444'][i], 8);
    for (let k = 0; k < 8; k++) {
      const a = i + (k * Math.PI) / 4;
      const dx = Math.cos(a) * r,
        dz = Math.sin(a) * r;
      m.rod(
        [x + dx * 0.17, y + 0.149, z + dz * 0.17],
        [x + dx, y - 0.04, z + dz],
        0.053 - 0.009 * i,
        k % 2 ? '#536831' : '#324d26',
        5,
      );
    }
  }
}

function salonFront() {
  const { width: w, door, eaves: h } = look;
  const wall = streetModel(),
    glass = streetModel();
  const { box, rod, disk } = wall;
  box(0, 1.391, 0.019, w, h + 0.315, 0.177, charcoal, 1);
  box(-w / 2 + 0.059, 1.39, -5.061, 0.215, h + 0.299, 10.15, '#474e53', 1);
  box(0, 2.663, 0.133, w, 0.844, 0.152, '#767b81');
  box(0, h - 0.032, 0.149, w, 0.064, 0.186, white);
  box(-w / 2 + 0.058, h - 0.032, -5.04, 0.243, 0.064, 10.18, zinc);
  rod([-w / 2 - 0.078, 0.057, -0.494], [-w / 2 - 0.078, 3.051, -0.494], 0.049, iron, 8);
  box(-2.024, 1.201, 0.186, 0.317, 0.454, 0.163, iron);
  box(-2.024, 1.321, 0.272, 0.314, 0.043, 0.017, red);
  // Narrow glazing either side of the left-hand entrance and the full
  // width right-hand display share a continuous white frame.
  for (const [x, width, sill] of [
    [-1.566, 0.742, 0.425],
    [door, 0.817, 0.092],
    [0.864, 2.341, 0.49],
  ]) {
    const y = (sill + 2.25) / 2;
    box(x, y, 0.132, width + 0.046, 2.25 - sill, 0.047, white);
    glass.box(x, y, 0.166, width - 0.067, 2.167 - sill, 0.021, sky);
    if (x !== door) box(x, sill - 0.022, 0.152, width + 0.064, 0.082, 0.201, stone);
  }
  box(door, 0.05, 0.22, 1.71, 0.105, 0.415, stone);
  rod([door + 0.361, 1.052, 0.217], [door + 0.241, 1.017, 0.249], 0.014, ivory);
  for (const [j, y] of [1.341, 1.737].entries()) {
    box(1.163, y, 0.183, 0.704, 0.029, 0.053, zinc);
    for (let i = 0; i < 6; i++) {
      const x = 0.896 + 0.107 * i;
      const height = 0.162 + 0.036 * ((j + i) % 3);
      disk(x, y + 0.016 + height / 2, 0.218, 0.039, 0.037, height, i === 1 ? '#bd9667' : i % 3 ? ivory : '#779398', 8);
      disk(x, y + 0.023 + height, 0.218, 0.023, 0.023, 0.029, zinc, 8);
    }
  }
  for (const s of [-1, 1]) {
    box(1.09 + s * 0.155, 0.75, 0.218, 0.226, 0.312, 0.012, '#dcded5');
    for (let i = 0; i < 6; i++) box(1.09 + s * 0.155, 0.857 - 0.035 * i, 0.226, 0.134, 0.007, 0.004, '#7a8179');
  }
  for (let i = 0; i < 26; i++) {
    const a = (2 * Math.PI * i) / 26;
    disk(
      1.086 + 0.285 * Math.cos(a),
      1.179 + 0.285 * Math.sin(a),
      0.291,
      0.055,
      0.041,
      0.086,
      i % 5 ? '#91a06c' : '#d6959d',
      6,
    );
  }
  for (const x of salonPots) conifer(wall, x);
  return { ...look, body: wall.finish(), glass: glass.finish(), signs: salonSigns };
}
