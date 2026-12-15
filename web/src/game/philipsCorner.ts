import * as T from 'three';
import { shop84 } from '../../../shared/hoegaard.ts';
import { streetPlate } from './bierbeekstraat.ts';
import { lettering, paintedSign } from './mechelsestraatSignArt.ts';
import { streetModel } from './streetModel.ts';

// Number 84 in Krob's August 2024 views. The roller shutters are down.
// Keep the survey's actual gable, eaves and lower workshop behind the corner.
export function philipsCorner() {
  const { width, eaves } = shop84;
  const half = width / 2;
  const m = streetModel(),
    glass = streetModel();
  const { box, rod } = m;
  const brick = '#9b4734',
    stone = '#a29883',
    chalk = '#e5e3d8',
    zinc = '#8b9090',
    shadow = '#443930',
    iron = '#43443e';
  box(0, eaves / 2 - 0.18, 0.028, width, eaves + 0.36, 0.12, brick, 1);
  // Keep the colour continuous up both exposed gables. Their ridge
  // is 4.25 m behind the front, just before the midpoint of the return.
  for (const sign of [-1, 1]) {
    const x = sign * (half + 0.1115);
    box(sign * (half + 0.04), eaves / 2 - 0.18, -4.25, 0.143, eaves + 0.36, 8.67, brick, 1);
    const gable = new T.BufferGeometry().setFromPoints([
      new T.Vector3(x, eaves, sign < 0 ? 0.085 : -8.585),
      new T.Vector3(x, shop84.peak, -4.25),
      new T.Vector3(x, eaves, sign < 0 ? -8.585 : 0.085),
    ]);
    gable.computeVertexNormals();
    m.paint(gable, brick, 1);
  }
  box(0, eaves - 0.117, 0.176, width + 0.26, 0.225, 0.39, chalk);
  box(0, eaves + 0.01, 0.348, width + 0.29, 0.109, 0.147, zinc);
  box(0, 0.051, 0.098, width, 0.59, 0.078, iron);
  box(-half - 0.11, 0.069, -4.26, 0.077, 0.66, 8.61, iron);
  const x = half - 0.073;
  rod([x, -0.18, 0.165], [x, 5.86, 0.165], 0.053, zinc);
  rod([x, 5.86, 0.165], [x, 6.24, 0.336], 0.053, zinc);
  for (const y of [0.48, 2.15, 3.92, 5.69]) box(x, y, 0.151, 0.146, 0.045, 0.15, iron);

  // Three narrow lights over the grocery, one broad divided window over
  // the separate white-framed door and dark folding panels on the right.
  for (const [u, w, panes] of [
    [-4.1, 1, 1],
    [-2.26, 1, 1],
    [-0.43, 1, 1],
    [3, 2.68, 3],
  ]) {
    box(u, 4.77, 0.12, w + 0.136, 1.65, 0.12, shadow);
    box(u, 4.77, 0.183, w + 0.061, 1.56, 0.046, chalk);
    glass.box(u, 4.77, 0.21, w - 0.073, 1.46, 0.027, u === -2.26 ? '#283138' : '#b59668');
    if (u !== -2.26)
      for (let i = 0; i < panes; i++) {
        const centre = u + ((i + 0.5) / panes - 0.5) * w;
        const drape = ((i === 1 ? 0.49 : 0.27) * w) / panes;
        glass.box(centre - 0.052, 4.78, 0.226, drape, 1.435, 0.012, '#393c40');
        for (const edge of [-1, 1])
          box(centre - 0.052 + (edge * drape) / 2, 4.77, 0.23, 0.043, 1.459, 0.012, '#c6af86');
      }
    for (let i = 1; i < panes; i++) box(u + (i / panes - 0.5) * w, 4.77, 0.236, 0.061, 1.51, 0.052, chalk);
    box(u, 3.965, 0.198, w + 0.224, 0.076, 0.28, stone);
  }
  for (const z of [-1.46, -3.49, -5.49]) {
    box(-half - 0.15, 4.77, z, 0.108, 1.66, 1.11, shadow);
    glass.box(-half - 0.214, 4.77, z, 0.029, 1.51, 0.984, '#434c53');
    for (const dir of [-1, 1]) box(-half - 0.232, 4.77, z + dir * 0.379, 0.02, 1.51, 0.21, '#ae9a77');
    box(-half - 0.205, 3.966, z, 0.272, 0.076, 1.23, stone);
  }
  // Rough courses around the two openings, with alternating widths and
  // projecting joints. The return window belongs to Hoegaardsestraat.
  const rock = ['#90795f', '#bca98d', '#85715b', '#cebaa1', '#a28d7a'];
  for (const [u, w] of [
    [-5.22, 0.43],
    [-3.57, 0.96],
  ]) {
    box(u, 1.26, 0.162, w, 2.67, 0.136, '#d7c6a9');
    for (let i = 0; i < 13; i++) {
      const cut = w * (0.29 + (i % 3) * 0.17);
      box(u + (cut - w) / 2, 0.22 + i * 0.187, 0.229, cut - 0.016, 0.171, 0.033 + (i % 3) * 0.021, rock[(i * 3) % 5]);
      box(u + cut / 2, 0.22 + i * 0.187, 0.229, w - cut - 0.016, 0.17, 0.041 + (i % 2) * 0.028, rock[(i + 2) % 5]);
    }
  }
  function shutter(u: number, w: number, base: number, onSide = false) {
    const part = (y: number, d: number, width: number, h: number, t: number, colour: string) => {
      if (onSide) box(-half - d - 0.052, y, u, t, h, width, colour);
      else box(u, y, d, width, h, t, colour);
    };
    const h = 2.57 - base;
    part(base + h / 2, 0.128, w + 0.144, h + 0.123, 0.081, shadow);
    part(base + h / 2, 0.167, w, h, 0.051, '#c9cac4');
    for (let y = 2.48; y > base; y -= 0.084) part(y, 0.192, w, 0.069, 0.021, chalk);
    part(base - 0.064, 0.23, w + 0.22, 0.118, 0.322, stone);
    part(2.571, 0.187, w + 0.091, 0.094, 0.127, zinc);
  }
  shutter(-4.52, 1.012, 0.205);
  shutter(-1.43, 3.17, 0.493);
  shutter(-1.29, 1.73, 0.51, true);
  box(-4.52, 0.092, 0.273, 1.31, 0.154, 0.534, stone);
  box(3.135, 1.22, 0.151, 2.974, 2.6, 0.129, chalk);
  for (let i = 0; i < 6; i++) {
    const u = 1.927 + i * 0.48;
    if (i < 2) glass.box(u, 1.259, 0.231, 0.4, 2.211, 0.045, '#2c393e');
    else box(u, 1.267, 0.235, 0.414, 2.328, 0.065, i % 2 ? '#362a25' : '#493429');
  }
  box(2.174, 1.25, 0.25, 0.072, 2.37, 0.092, iron);
  rod([2.574, 0.92, 0.308], [2.574, 1.32, 0.308], 0.02, zinc);
  box(3.13, 0.061, 0.224, 3.084, 0.167, 0.46, stone);
  box(1.468, 1.241, 0.143, 0.122, 0.216, 0.103, iron);
  box(-3.79, 1.47, 0.294, 0.13, 0.172, 0.037, iron);
  const signs = () => {
    const plate = streetPlate('Philipslaan');
    plate.name = 'Philipslaan · street plate';
    plate.position.set(-4.365, 2.965, 0.11);
    plate.scale.setScalar(0.82);
    const number = paintedSign(0.115, 0.157, (c) => lettering(c, '84', 'bold @ Arial', 0.087, chalk, 0.105), 100);
    number.position.set(-3.79, 1.47, 0.321);
    return [plate, number];
  };
  return { ...shop84, body: m.finish(), glass: glass.finish(), signs };
}
