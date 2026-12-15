import { bureau, look } from '../../../shared/oudebaanShops.ts';
import { streetModel } from './streetModel.ts';
import { paintedSign, lettering } from './mechelsestraatSignArt.ts';

const ivory = '#e9e3d4',
  iron = '#2c3233',
  zinc = '#777772',
  stone = '#928d81',
  red = '#9e2428';

function signs(site: typeof look) {
  const cafe = site === bureau;
  const sign = paintedSign(
    cafe ? 4.6 : 3.64,
    0.52,
    (c) => {
      if (cafe) {
        lettering(c, 'DEN BUREAU', 'bold @ Georgia', 0.34, '#f3d9a1', 3.9, 0, 0, 0.053);
        for (const s of [-1, 1]) {
          c.fillStyle = '#bd9b5b';
          c.fillRect(s * 1.93 - 0.21, -0.019, 0.42, 0.038);
        }
      } else {
        lettering(c, 'KAPSALON', '@ Arial', 0.188, iron, 1.44, -0.91, 0.015, 0.022);
        lettering(c, 'LOOK', 'bold @ Arial', 0.356, iron, 1.34, 0.97, 0.014, 0.025);
        // A small red pair of shears between the two words.
        c.strokeStyle = red;
        c.lineWidth = 0.024;
        for (const s of [-1, 1]) {
          c.beginPath();
          c.arc(s * 0.07, -0.101, 0.051, 0, Math.PI * 2);
          c.stroke();
          c.beginPath();
          c.moveTo(s * 0.052, -0.057);
          c.lineTo(-s * 0.104, 0.173);
          c.stroke();
        }
      }
    },
    1024,
  );
  sign.position.set(0, 2.695, 0.277);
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
  if (!cafe) return [sign, number];
  const decal = paintedSign(
    1.11,
    0.94,
    (c) => {
      c.strokeStyle = c.fillStyle = '#d7bd84';
      c.lineWidth = 0.014;
      for (const radius of [0.353, 0.379]) {
        c.beginPath();
        c.arc(0, 0, radius, 0, Math.PI * 2);
        c.stroke();
      }
      for (const dir of [-1, 1]) {
        c.save();
        c.rotate(dir * 0.66);
        c.fillRect(-0.009, -0.281, 0.018, 0.562);
        c.fillRect(-0.015, 0.071, 0.03, 0.186);
        c.restore();
      }
      c.beginPath();
      c.arc(0, 0, 0.097, 0, Math.PI * 2);
      c.fill();
      lettering(c, '8', 'bold @ Arial', 0.149, iron, 0.12);
    },
    420,
  );
  decal.position.set(-0.939, 1.346, 0.19);
  return [sign, number, decal];
}

export function shopFront(site: typeof look) {
  const cafe = site === bureau;
  const { door, width: w, eaves: h } = site;
  const wall = streetModel(),
    glass = streetModel();
  const { box, rod } = wall;
  const frame = cafe ? '#263c37' : iron;
  box(0, h / 2 - 0.157, 0.024, w, h + 0.304, 0.104, cafe ? '#834633' : '#afa796', cafe ? 1 : 0);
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
    glass.box(x, y, 0.17, width, top - bottom, 0.021, cafe ? '#344d57' : '#42515c');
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
  const wx = cafe ? -0.939 : 0.643,
    span = cafe ? 3.969 : 2.914;
  pane(wx, 0.535, span, 2.326);
  for (const s of [-1, 1]) box(wx + (s * span) / 6, 1.432, 0.193, 0.055, 1.845, 0.093, frame);
  box(wx, 1.998, 0.195, span, 0.058, 0.103, frame);
  box(0, 2.701, 0.137, w - 0.619, 0.63, 0.242, cafe ? '#182e2b' : ivory);
  for (const y of [2.414, 2.975]) box(0, y, 0.248, w - 0.614, 0.036, 0.051, cafe ? '#b69459' : zinc);
  if (cafe) {
    for (const x of [-2.129, 0, 2.129]) {
      pane(x, 3.994, 1.242, 5.863, ivory);
      box(x, 4.963, 0.19, 0.052, 1.89, 0.062, ivory);
      box(x, 5.468, 0.197, 1.263, 0.059, 0.062, ivory);
      box(x, 5.992, 0.115, 1.51, 0.173, 0.162, stone);
    }
    for (const y of [3.108, 3.261]) box(0, y, 0.167, w, 0.118, 0.332, stone);
    // Translucent-looking decals and an unlit brass picture light.
    for (const s of [-1, 1]) {
      const x = wx + s * 1.337;
      box(x, 1.072, 0.19, 1.216, 0.024, 0.016, '#b3a98d');
      box(x, 1.14, 0.19, 1.216, 0.009, 0.016, '#b3a98d');
      rod([s * 1.297, 3.094, 0.265], [s * 1.297, 3.094, 0.524], 0.019, iron);
      box(s * 1.297, 3.07, 0.506, 0.46, 0.069, 0.083, '#947141');
    }
  } else {
    for (const y of [0.991, 1.162]) box(wx, y, 0.188, span, 0.082, 0.012, '#aaaca5');
    for (let i = 0; i < 8; i++) {
      const x = wx + 0.42 + (i % 4) * 0.105 - (i < 4 ? 1.879 : 0);
      const height = 0.15 + 0.046 * (i % 3);
      wall.disk(x, 0.537 + height / 2, 0.239, 0.038, 0.039, height, i % 2 ? ivory : '#975939', 8);
      wall.disk(x, 0.55 + height, 0.239, 0.024, 0.024, 0.035, iron, 8);
    }
  }
  return { ...site, body: wall.finish(), glass: glass.finish(), signs: () => signs(site) };
}

export const westernShops = () => [bureau, look].map(shopFront);
