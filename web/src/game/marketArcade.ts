import * as T from 'three';
import { brusselsestraat as gallery, storefrontPoint } from '../../../shared/streetDetails.ts';
import { Shopfront, sans } from './leuvenShopfrontJoinery.ts';

// Pale limestone in the shade of Grote Markt 16. Keep the signs, blue-grey
// plinth and joinery independent of the wall and its lighter mouldings.
const stone = '#f9efdc',
  highlights = '#fffaf0',
  joint = '#d1c5af',
  frame = '#493d36',
  shadow = '#aca18d',
  blue = '#807e79';
export const arcadeLevels = {
  spring: 4.06,
  head: 6.25,
  top: 19.26,
  windows: [
    [7.41, 4.52],
    [13.93, 2.77],
  ],
};

// The shop window, chamfer and gallery share a level roof. The paving
// beneath the four piers drops westward by about 26 cm.
export const arcadeDatum = 44.75 - arcadeLevels.top;

// Pale limestone, a pair of tall lights and a wreath on the spandrel.
// The single bay repeats on the 3.34 m bevel and on the 4.46 m market bay.
function upper(s: Shopfront, width: number, bay: number, count: number, depth: number, end: number) {
  const { box, paint } = s.model;
  const start = arcadeLevels.head,
    half = width / 2;
  s.block(-half, half, start - 0.1, end, stone, depth - 0.18);
  for (let i = 0; i < Math.floor((end - start) / 0.45); i++)
    box(0, start + 0.23 + i * 0.45, depth - 0.18, width, 0.011, 0.014, joint);
  for (const [y, h, d, tone] of [
    [start, 0.19, depth + 0.045, shadow],
    [start + 0.16, 0.14, depth + 0.121, highlights],
    [end - (end > 16 ? 0.91 : 0.32), 0.19, depth + 0.06, shadow],
    [end - (end > 16 ? 0.745 : 0.164), 0.17, depth + 0.17, highlights],
    [end - 0.07, 0.14, depth + 0.04, stone],
  ] as const)
    box(0, y, d / 2, width, h, d, tone);
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * bay;
    const w = Math.min(1.81, bay * 0.49);
    for (const [sill, height] of arcadeLevels.windows) {
      const h = end > 16 ? height : 3.98;
      if (sill + h > end) continue;
      const middle = sill + h / 2;
      box(x, middle, depth - 0.116, w + 0.36, h + 0.31, 0.13, highlights);
      box(x, middle, depth - 0.052, w + 0.145, h + 0.14, 0.105, frame);
      box(x, middle, depth + 0.004, w, h, 0.034, '#526169');
      for (let j = 1; j < 4; j++)
        box(x + ((j - 2) * w) / 4, middle, depth + 0.055, j === 2 ? 0.061 : 0.029, h, 0.066, frame);
      const rows = h > 4 ? 7 : 4;
      for (let j = 1; j < rows; j++)
        box(x, sill + (h * j) / rows, depth + 0.056, w, j % 3 === 0 ? 0.077 : 0.028, 0.07, frame);
      box(x, sill - 0.095, depth - 0.012, w + 0.48, 0.147, 0.45, highlights);
    }
    if (end > 16) {
      paint(new T.TorusGeometry(0.396, 0.065, 7, 32).translate(x, 12.86, depth - 0.074), shadow);
      for (let j = 0; j < 20; j++) {
        const angle = (j * Math.PI) / 10;
        paint(
          new T.SphereGeometry(0.072, 6, 5)
            .scale(0.8, 1.56, 1)
            .rotateZ(angle + 0.41)
            .translate(x + Math.cos(angle) * 0.393, 12.86 + Math.sin(angle) * 0.393, depth - 0.025),
          highlights,
        );
      }
      box(x, end - 1.42, depth - 0.09, 1.45, 0.04, 0.16, shadow);
    }
  }
  for (const d of [-1, 1]) box(d * (half - 0.141), (start + end) / 2, depth - 0.065, 0.292, end - start, 0.24, stone);
}

function light(s: Shopfront, x: number, span: number, door: boolean) {
  const { box } = s.model;
  const l = x - span / 2,
    r = x + span / 2;
  const spring = arcadeLevels.spring;
  if (door) {
    s.door(l, r, 3.22, frame, 0.342);
    box(x, 1.65, 0.361, 0.056, 3.12, 0.071, frame);
  } else {
    s.block(l, r, -0.66, 0.35, blue, 0.51);
    s.sash(l, r, 0.39, 3.26, frame, 0.396);
    box(x, 1.82, 0.412, 0.043, 2.84, 0.069, frame);
  }
  s.block(l, r, 3.183, spring - 0.076, '#f3efe3', 0.614);
  s.text('NATIONALE LOTERIJ', x, 3.615, 0.619, span - 0.23, 0.171, '#17715b', sans, 0.007);
  s.block(l, r, spring - 0.04, 5.72, '#475159', 0.332, 0.188);
  s.pane(l, r, spring, 5.35, 0.351);
  s.arch(l, r, spring, span / 2, arcadeLevels.head, stone, shadow);
  for (const d of [-1, 0, 1]) {
    const h = Math.sqrt((span / 2) ** 2 - ((d * span) / 4) ** 2);
    box(x + (d * span) / 4, spring + h / 2, 0.397, 0.036, h, 0.078, frame);
  }
  box(x, spring + 0.53, 0.39, span * 0.88, 0.04, 0.07, frame);
}

// The glass door is on the chamfer. The face towards the square has
// a display window and a separate narrow access door.
export function lotteryBay(s: Shopfront, bevel: boolean) {
  const { box } = s.model;
  const half = s.width / 2,
    a = bevel ? -half - 0.27 : -half,
    b = half + 0.31;
  s.root.name = bevel ? 'Grote Markt 16 · corner door' : 'Grote Markt 16 · display';
  const span = bevel ? 1.98 : 2.08,
    x = bevel ? 0 : -0.61;
  s.block(a, b, -0.64, 0.077, blue, 0.64);
  light(s, x, span, bevel);
  const pier = (l: number, r: number) => {
    s.block(l, r, -0.65, arcadeLevels.head, stone, 0.537);
    s.block(l, r, -0.65, 0.4, blue, 0.565);
    for (let j = 0; j < 12; j++) box((l + r) / 2, 0.49 + j * 0.464, 0.54, r - l, 0.011, 0.011, joint);
  };
  pier(a, x - span / 2);
  if (bevel) pier(span / 2, b);
  else {
    pier(x + span / 2, 0.86);
    pier(1.65, b);
    s.door(0.86, 1.65, 2.87, frame);
    s.block(0.86, 1.65, 2.87, arcadeLevels.head, stone, 0.537);
  }
  for (const [y, h, tone] of [
    [3.974, 0.087, shadow],
    [4.062, 0.083, highlights],
  ] as const)
    box((a + b) / 2, y, 0.39, b - a, h, 0.485, tone);
  const plaque = bevel ? -1.35 : 0.655;
  box(plaque, 4.51, 0.549, 0.48, 0.294, 0.03, '#33567b');
  s.text(bevel ? 'Brusselsestraat' : 'Grote Markt', plaque, 4.52, 0.567, 0.423, 0.058, '#fff6df');
  upper(s, s.width + 0.55, s.width, 1, 0.59, arcadeLevels.top);
  return s.finish();
}

export function coveredGallery(floor: (x: number, z: number) => number) {
  const s = new Shopfront(gallery.width);
  const { box, disk } = s.model,
    depth = gallery.depth;
  s.root.name = 'Brusselsestraat · gallery';
  s.block(-4.875, 4.875, -0.69, 6.35, stone, 0.2);
  for (const [i, x] of gallery.piers.entries()) {
    // Keep the cap level. Cut the bottom of the stone to the paving
    // under each corner, with the column shaft seated inside the cap.
    box(x, 2.405, depth, 0.52, 3.47, 0.54, stone);
    const base = new T.BoxGeometry(0.65, 1, 0.66).translate(x, 0.22, depth);
    const vertices = base.getAttribute('position');
    for (let j = 0; j < vertices.count; j++) {
      if (vertices.getY(j) >= 0) continue;
      const foot = storefrontPoint(gallery, vertices.getX(j), vertices.getZ(j));
      vertices.setY(j, floor(foot.x, foot.z) - arcadeDatum);
    }
    base.computeVertexNormals();
    s.model.paint(base, blue);
    for (const [y, w, h] of [
      [0.72, 0.59, 0.109],
      [3.85, 0.61, 0.151],
      [4, 0.755, 0.14],
    ])
      box(x, y, depth, w, h, w, highlights);
    for (let j = 0; j < 7; j++) box(x, 1.03 + j * 0.397, depth, 0.524, 0.014, 0.544, shadow);
    if (!i) continue;
    const mid = x - 1.52;
    s.block(mid - 1.03, mid + 1.03, 0.168, 4.67, frame, 0.25);
    s.block(mid - 0.94, mid + 0.94, 0.24, 4.59, '#42544f', 0.271);
    s.pane(mid - 0.92, mid + 0.92, 0.265, 4.53, 0.293);
    for (const d of [-1, 0, 1]) box(mid + d * 0.472, 2.4, 0.315, 0.04, 4.39, 0.06, frame);
    for (const y of [2.78, 3.31, 3.83]) box(mid, y, 0.322, 1.9, 0.05, 0.06, frame);
  }
  // Carry the arches over the pavement, with a matching arch at each end.
  function arch(x: number, z: number, yaw: number, span: number) {
    const frame = new Shopfront(span);
    frame.arch(-span / 2, span / 2, 4, span / 2, 6.33, stone, highlights);
    const root = frame.finish();
    root.position.set(x, 0, z);
    root.rotation.y = yaw;
    s.root.add(root);
  }
  for (const x of [-3.04, 0, 3.04]) arch(x, depth - 0.3, 0, 2.53);
  for (const d of [-1, 1]) arch(d * 4.29, 1.54, (d * Math.PI) / 2, 2.46);
  for (const x of gallery.piers) box(x, 5.17, depth, 0.53, 2.34, 0.529, stone);
  // The narrow end window faces the square, above the first arch.
  for (const d of [-1, 1]) {
    const end = new Shopfront(2.84);
    upper(end, 2.84, 2.84, 1, 0.42, 12.01);
    const elevation = end.finish();
    elevation.position.set(d * 4.652, 0, 1.79);
    elevation.rotation.y = (d * Math.PI) / 2;
    s.root.add(elevation);
    box(d * 4.56, 12.88, 1.69, 0.249, 0.125, 2.68, highlights);
    for (let i = 0; i < 8; i++) disk(d * 4.56, 12.45, 0.676 + i * 0.272, 0.039, 0.096, 0.76, stone, 7);
  }
  upper(s, gallery.width, 3.04, 3, 0.57, arcadeLevels.top);
  upper(s, gallery.width, 3.04, 3, depth + 0.25, 12.01);
  box(0, 6.13, 1.62, 9.73, 0.16, 3.06, stone);
  box(0, 11.98, 1.62, 9.93, 0.19, 3.31, highlights);
  for (let j = 0; j < 35; j++) {
    const x = (j - 17) * 0.265;
    disk(x, 12.45, depth, 0.039, 0.096, 0.76, stone, 7);
  }
  box(0, 12.88, depth, 9.68, 0.125, 0.254, highlights);
  for (const x of gallery.piers) {
    box(x, 12.43, depth, 0.36, 0.91, 0.36, stone);
    disk(x, 13.13, depth, 0.184, 0.073, 0.42, highlights);
    disk(x, 13.48, depth, 0.137, 0.24, 0.31, stone);
  }
  return s.finish();
}
