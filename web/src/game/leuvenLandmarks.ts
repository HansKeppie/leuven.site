import * as THREE from 'three';
import { streetModel } from './streetModel.ts';

type Model = ReturnType<typeof streetModel>;
type Point = [number, number];
const ashlar = '#b6aa90';
const lightStone = '#c9bea4';
const darkStone = '#878479';
const blueStone = '#767b78';
const brick = '#945f4d';
const slate = '#44494c';
const lead = '#4d5a5a';
const timber = '#514036';

function profile(m: Model, contour: Point[], d: number, colour: string) {
  const shape = new THREE.Shape(contour.map(([x, y]) => new THREE.Vector2(x, y)));
  m.paint(new THREE.ShapeGeometry(shape).translate(0, 0, d), colour);
}

function outline(m: Model, points: Point[], d: number, r: number, colour: string) {
  points.forEach(([x, y], i) => {
    if (!i) return;
    const [a, b] = points[i - 1];
    m.rod([a, b, d], [x, y, d], r, colour, 5);
  });
}

function arch(x: number, y: number, w: number, h: number, rise: number, pointed = false): Point[] {
  const points: Point[] = [[x + w / 2, y], [x + w / 2, y + h - rise]];
  for (let i = 1; i < 16; i++) {
    const t = i / 16;
    const peak = pointed ? Math.sin(Math.PI * t) * (1 - 0.62 * Math.abs(2 * t - 1)) : Math.sin(Math.PI * t);
    points.push([x + w * Math.cos(Math.PI * t) / 2, y + h - rise + rise * peak]);
  }
  points.push([x - w / 2, y + h - rise], [x - w / 2, y]);
  return points;
}

function sash(m: Model, x: number, y: number, w: number, h: number, d = .19, stone = ashlar, crown = 0) {
  const shape = arch(x, y, w, h, crown);
  if (crown) {
    profile(m, shape, d, '#435256');
    outline(m, shape, d + .05, .095, stone);
  } else {
    m.box(x, y + h / 2, d - .038, w + .2, h + .14, .12, stone);
    m.box(x, y + h / 2, d + .015, w, h, .03, '#455456');
  }
  for (const side of [-1, 1]) {
    m.box(x + side * w * .247, y + (h - crown) * .49, d + .035, w * .44, h * .88 - crown, .024,
      side === 1 ? '#4d5b5e' : '#596365');
  }
  m.box(x, y + (h - crown) / 2, d + .066, .10, h - crown * .25, .079, stone);
  m.box(x, y + h * .60, d + .068, w, .098, .08, stone);
  m.box(x, y - .06, d + .042, w + .33, .13, .22, stone);
}

function disc(m: Model, x: number, y: number, d: number, r: number, thick: number, colour: string) {
  m.paint(new THREE.CylinderGeometry(r, r, thick, 40).rotateX(Math.PI / 2).translate(x, y, d), colour);
}

function ring(m: Model, x: number, y: number, d: number, r: number, thickness: number, colour: string, aspect = 1) {
  m.paint(new THREE.TorusGeometry(r, thickness, 5, 28).scale(aspect, 1, 1).translate(x, y, d), colour);
}

function lancet(m: Model, w: number, y: number, h: number, d: number, bars: number) {
  const top = h * .34;
  const points = arch(0, y, w, h, top, true);
  profile(m, points, d, '#35434a');
  outline(m, points, d + .215, .105, lightStone);
  outline(m, arch(0, y - .21, w + .63, h + .59, top + .1, true), d + .12, .13, ashlar);
  for (let i = 1; i < bars; i++) {
    const x = w * (i / bars - .5);
    const reach = h - .64 * top;
    m.box(x, y + reach / 2, d + .07, .119, reach, .125, lightStone);
    outline(m, arch(x - w / (2 * bars), y + h * .50, w / bars, h * .35, h * .13, true), d + .093, .045, ashlar);
  }
  m.box(0, y + h * .28, d + .10, w, .12, .11, ashlar);
  m.box(0, y + h * .49, d + .11, w, .13, .12, ashlar);
  for (let i = 0; i < bars; i++) {
    const x = w * ((i + .5) / bars - .5);
    for (let r = 0; r < 8; r++) {
      const row = y + .33 + r * h * .077;
      m.box(x, row, d + .015, w / bars - .10, .032, .027, lead);
    }
  }
  m.box(0, y - .15, d + .15, w + .7, .23, .36, lightStone);
}

export function churchPortal() {
  const m = streetModel();
  const gold = '#c4a364';
  const clockHeight = 24.0;
  m.box(0, 14.5, .08, 11.6, 29, .10, ashlar);
  for (const h of [6.8, 8.95, 21.3, 21.64]) m.box(0, h, .20, 11.6, .18, .35, lightStone);
  for (const s of [-1, 1]) {
    const x = s * 4.93;
    for (const [bottom, height, width, depth] of [[0, 3.4, 1.55, .81], [3.4, 6, 1.24, .65], [9.4, 13, .97, .44]]) {
      m.box(x, bottom + height / 2, .19, width, height, depth, ashlar);
      m.box(x, bottom + .12, .30, width + .22, .21, depth + .25, lightStone);
      m.box(x, bottom + height - .12, .29, width + .14, .20, depth + .19, lightStone);
    }
    for (let i = 0; i < 14; i++)
      m.box(x, .48 + i * .69, .60 - Math.floor(i / 5) * .082, 1.20 - Math.floor(i / 5) * .1, .015, .017, darkStone);
  }
  const door = arch(0, .13, 3.43, 4.82, 1.62, true);
  profile(m, door, .29, '#453a31');
  for (let i = 0; i < 5; i++)
    outline(m, arch(0, .13, 3.48 + i * .32, 4.9 + i * .27, 1.7 + i * .09, true), .37 + .10 * i, .085, i % 2 ? ashlar : lightStone);
  for (const x of [-1.34, -.83, -.28, .28, .83, 1.34]) {
    m.box(x, 1.92, .308, .038, 3.46, .025, '#352f2a');
    m.box(x, 2.08, .315, .344, 1.52, .022, timber);
  }
  for (const y of [.47, 1.69, 2.98]) m.box(0, y, .343, 3.31, .073, .045, '#393637');
  for (const x of [-.21, .21]) ring(m, x, 1.43, .384, .072, .011, blueStone);
  for (let i = 0; i < 3; i++)
    m.box(0, .063 + i * .055, .38 - i * .13, 4.86 - i * .1, .12, .73 - i * .13, darkStone);
  lancet(m, 7.2, 8.42, 12.62, .28, 7);
  for (const side of [-1, 1]) {
    ring(m, side * 1.26, 17.68, .46, .58, .052, ashlar);
    ring(m, side * 2.42, 17.00, .45, .41, .042, ashlar);
  }
  ring(m, 0, 19.2, .46, .72, .068, lightStone);
  for (let i = -10; i <= 10; i++)
    m.box(i * .49, 21.91, .27, .16, .69, .33, lightStone);
  m.box(0, 22.25, .29, 10.74, .16, .39, ashlar);

  disc(m, 0, clockHeight, .23, 1.12, .14, '#343535');
  ring(m, 0, clockHeight, .34, 1.10, .048, gold);
  ring(m, 0, clockHeight, .35, .91, .014, '#a18c61');
  const numerals = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  numerals.forEach((value, i) => {
    const t = i * Math.PI / 6;
    const x = Math.sin(t) * .77, y = clockHeight + Math.cos(t) * .77;
    [...value].forEach((letter, n) => {
      const dx = x + (n - (value.length - 1) / 2) * .061;
      const segments: [number, number][] = letter === 'I' ? [[0, 0]] : letter === 'V' ? [[-.027, 0], [.027, 0.01]] : [[-.027, .027], [.027, -.027]];
      for (const [top, bottom] of segments)
        m.rod([dx + top, y + .062, .36], [dx + bottom, y - .062, .36], .009, gold, 4);
    });
  });
  m.rod([0, clockHeight, .39], [-.40, clockHeight + .24, .39], .027, gold);
  m.rod([0, clockHeight, .39], [.36, clockHeight + .54, .39], .02, gold);
  disc(m, 0, clockHeight, .41, .058, .027, gold);
  // Jacquemart and the small striking bell above the dial.
  m.disk(.14, 25.90, .28, .13, .28, .48, gold);
  m.disk(.14, 25.67, .28, .24, .25, .065, gold);
  m.rod([-.54, 25.60, .30], [-.48, 26.20, .30], .105, gold);
  m.paint(new THREE.SphereGeometry(.116, 9, 6).translate(-.48, 26.30, .30), gold);
  m.rod([-.46, 26.12, .29], [-.14, 26.13, .34], .045, gold);
  return m.finish();
}

export function churchBay() {
  const m = streetModel();
  lancet(m, 2.66, 4.22, 8.85, .17, 3);
  for (const s of [-1, 1]) {
    m.box(s * 2.03, 5.85, .10, .46, 11.7, .42, ashlar);
    for (const y of [.78, 4.15, 8.3, 11.65])
      m.box(s * 2.03, y, .19, .56, .19, .44, lightStone);
  }
  return m.finish();
}

export function churchApseBay() {
  const m = streetModel();
  m.box(0, 7.59, .079, 2.21, 15.18, .13, ashlar);
  lancet(m, 1.65, 3.94, 10.02, .168, 3);
  for (const x of [-1.0, 1.0]) {
    m.box(x, 6.9, .092, .27, 13.8, .26, lightStone);
    m.box(x, 14.49, .177, .37, .88, .37, ashlar);
  }
  m.box(0, 14.52, .189, 2.25, .15, .31, lightStone);
  return m.finish();
}

export function collegeFront(width: number) {
  const m = streetModel();
  const bays = 13;
  const spacing = width / bays;
  const stone = '#baaa91';
  const central = spacing * 3.1;
  const top = 14.8;
  m.box(0, top / 2 - .20, .10, width, top + .40, .16, brick);
  m.box(0, .66, .22, width, 1.4, .26, darkStone);
  for (const y of [1.35, 4.38, 7.72, 10.98, 14.28, 14.61, top])
    m.box(0, y, .26, width, y >= 14 ? .19 : .115, y >= 14 ? .38 : .245, stone);
  for (let i = 0; i <= bays; i++) {
    const x = -width / 2 + i * spacing;
    if (Math.abs(x) < central * .50) {
      m.box(x, 10.02, .24, .39, 9.2, .31, stone);
      continue;
    }
    m.box(x, top / 2 + .03, .24, i === 0 || i === bays ? .64 : .43, top, .31, stone);
  }
  for (let i = 0; i < bays; i++) {
    const x = (i - (bays - 1) / 2) * spacing;
    for (const [level, y] of [1.58, 4.69, 8.0, 11.31].entries()) {
      if (Math.abs(x) < central * .48 && level < 2) continue;
      sash(m, x, y, spacing * .66, level === 0 ? 2.39 : 2.40, .285, stone);
    }
    if (Math.abs(x) < central * .49) continue;
    m.box(x, 15.58, .02, 1.37, 1.66, .35, slate);
    sash(m, x, 15.02, .96, 1.35, .205, stone, .16);
    const crown = i % 2 === 0
      ? arch(x, 16.25, 1.49, .71, .67)
      : [[x + .79, 16.3], [x, 17.0], [x - .79, 16.3]] as Point[];
    profile(m, crown, .25, slate);
    outline(m, crown, .295, .078, stone);
  }
  const entrance = arch(0, 0, 2.79, 4.34, 1.16);
  m.box(0, 2.56, .30, central, 5.61, .49, darkStone);
  profile(m, entrance, .555, '#302c29');
  outline(m, entrance, .64, .174, '#a8a397');
  outline(m, arch(0, .01, 3.39, 4.63, 1.38), .627, .107, stone);
  for (const x of [-central * .37, central * .37]) {
    sash(m, x, 1.14, .74, 2.36, .558, '#a49d90', .40);
    for (const y of [.47, .83, 3.9, 4.41, 5.12])
      m.box(x, y, .54, 1.02, .14, .14, stone);
  }
  m.box(0, 5.17, .495, central + .36, .33, .27, stone);
  for (const x of [-1.9, 1.9]) ring(m, x, 6.05, .43, .40, .11, stone, .82);
  profile(m, [[2, 6.8], [0, 7.58], [-2, 6.8], [-1.65, 5.35], [1.65, 5.35]], .55, stone);
  outline(m, [[2, 6.8], [0, 7.58], [-2, 6.8]], .64, .096, lightStone);
  m.box(0, 6.03, .61, 2.41, 1.13, .18, blueStone);

  const gable: Point[] = [[central * .62, top], [central * .52, 16.28], [central * .37, 17.05],
    [central * .31, 17.89], [central * .31, 19.31],
    ...arch(0, 19.31, central * .62, 1.28, 1.28).slice(1, -1),
    [-central * .31, 17.89], [-central * .37, 17.05], [-central * .52, 16.28], [-central * .62, top]];
  profile(m, gable, .26, brick);
  outline(m, gable, .29, .125, stone);
  for (const x of [-central * .29, central * .29])
    m.box(x, 17.8, .29, .35, 3.78, .24, stone);
  sash(m, 0, 16.74, 1.30, 2.64, .38, stone, .42);
  for (const x of [-2.49, 0, 2.49]) {
    disc(m, x, 15.76, .35, .34, .075, '#5e5147');
    ring(m, x, 15.76, .411, .36, .073, stone, 1.32);
  }
  return m.finish();
}

export function regaFront(width: number) {
  const m = streetModel();
  const spacing = width / 7;
  const stone = '#b4aa97';
  m.box(0, 7.38, .11, width, 14.96, .16, '#ae9f83');
  m.box(0, .75, .24, width, 1.59, .24, '#8c8a83');
  for (const y of [1.55, 5.72, 9.62, 13.95, 14.47, 14.8])
    m.box(0, y, .27, width, .16, .37, lightStone);
  for (let i = -3; i <= 3; i++) {
    const x = i * spacing;
    for (const floor of [2.28, 6.21, 10.12]) {
      if (!i && floor === 2.28) continue;
      sash(m, x, floor, 1.98, 2.94, .245, lightStone, floor === 2.28 ? .45 : .23);
    }
    if (i !== 3) m.box(x + spacing / 2, 10.17, .235, .24, 8.09, .16, ashlar);
  }
  const door = arch(0, .02, 2.64, 4.4, 1.20);
  profile(m, door, .39, timber);
  outline(m, arch(0, .04, 2.82, 4.54, 1.21), .48, .13, lightStone);
  outline(m, arch(0, .02, 3.13, 4.74, 1.23), .412, .078, stone);
  for (const side of [-1, 1]) {
    for (const y of [.78, 2.02, 3.48])
      m.box(side * .68, y, .415, 1.10, .74, .07, '#625141');
  }
  m.box(0, 2.0, .438, .064, 3.95, .058, '#3e362e');
  return m.finish();
}

export function tafelrondFront(width: number, main = false) {
  const m = streetModel();
  const n = Math.round(width / 3.13);
  const bay = width / n;
  const stone = '#bdb5a3';
  const floorLevels = [4.23, 7.85, 11.39];
  const height = 15.27;
  m.box(0, height / 2, .087, width, height, .16, stone);
  m.box(0, .41, .23, width, .88, .37, blueStone);
  for (const y of [.92, 3.89, 7.40, 10.91, 14.7, 15.03, 15.31])
    m.box(0, y, .25, width, .127, .33, lightStone);
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * bay;
    for (const y of floorLevels) sash(m, x, y, bay * .57, 2.48, .275, lightStone, .12);
    const portal = main && (i === 0 || i === n - 1);
    const base = portal ? .12 : 1;
    const w = portal ? bay * .64 : bay * .59;
    profile(m, arch(x, base, w, 3.52 - base, .76), .30, portal ? timber : '#495557');
    outline(m, arch(x, base, w, 3.52 - base, .76), .43, .111, portal ? blueStone : lightStone);
    m.box(x, (base + 2.87) / 2, .36, .105, 2.87 - base, .087, lightStone);
    m.box(x, 2.12, .39, w, .105, .096, portal ? blueStone : lightStone);
    m.box(x, 3.44, .41, .26, .37, .25, lightStone);
    if (!portal) m.box(x, base - .053, .36, w + .28, .123, .26, darkStone);
  }
  for (const x of [-width / 2 + .34, width / 2 - .34]) {
    m.box(x, height / 2, .234, .61, height, .256, ashlar);
    for (let y = .4; y < height; y += .69)
      m.box(x, y, .361, .79, .017, .024, darkStone);
  }
  return m.finish();
}

export function stationFront(width: number, levels: number, bays: number, central = false) {
  const m = streetModel();
  const spacing = width / bays;
  const height = central ? 15.75 : levels === 2 ? 10.94 : 6.27;
  const stone = '#d9cfbb', white = '#f1ead6', red = '#932d29', glass = '#3a505b';
  // The door is cut through both the baked shell and the street elevation.
  function course(y: number, h: number, z: number, d: number, colour: string) {
    if (!central || y - h / 2 >= 4.25) m.box(0, y, z, width, h, d, colour);
    else for (const sign of [-1, 1]) {
      const w = width / 2 - 1.85;
      m.box(sign * (1.85 + w / 2), y, z, w, h, d, colour);
    }
  }
  course(1.63, 5.26, -.12, .59, stone);
  course((height + 4.26) / 2, height - 4.26, -.12, .59, stone);
  course(.04, 1.2, .22, .29, '#777873');
  for (let i = 0; i < 10; i++) course(.65 + i * .51, .035, .19, .04, ashlar);
  for (const y of [5.47, 5.76, height - 1.21, height - .96, height]) {
    course(y, .18, .27, .61, white);
    course(y - .145, .10, .22, .46, darkStone);
  }
  for (let i = 0; i < bays; i++) {
    const x = (i - (bays - 1) / 2) * (central ? 7.07 : spacing);
    const w = central ? (i === 1 ? 3.86 : 2.94) : spacing * .58;
    const open = central && i === 1;
    const base = central || i === 1 ? -.45 : .85;
    for (const side of [-1, 1]) {
      const px = x + side * w / 2;
      m.box(px + side * .17, 2.67, .28, .36, 5.25, .48, white);
      m.box(px, 2.4, .44, .18, 5.66, .18, red);
    }
    m.box(x, 5.24, .33, w + .85, .24, .57, white);
    m.box(x, 4.72, .29, w, .88, .18, glass);
    for (const y of [4.23, 5.13]) m.box(x, y, .43, w, .17, .2, red);
    for (const dx of [-.22, .22]) m.box(x + w * dx, 4.68, .47, .11, .96, .14, red);
    if (!open) {
      const window = base > 0;
      const frame = levels === 1 && window ? '#dbd8cb' : red;
      m.box(x, (4.22 + base) / 2, .32, w, 4.22 - base, .18, frame);
      for (const sign of [-1, 1]) {
        const mid = x + sign * w * .235;
        m.box(mid, 2.13, .421, w * .41, 1.99, .04, glass);
        m.box(mid, 3.72, .421, w * .41, .69, .04, '#405258');
        for (const y of [1.71, 2.37, 3.18]) m.box(mid, y, .46, w * .419, .05, .079, frame);
        for (const dx of [-.069,.069]) {
          m.box(mid+dx*w, 2.14, .45, .039, 1.98, .067, frame);
          m.box(mid+dx*w, 3.73, .45, .039, .715, .067, frame);
        }
        if (!window) {
          m.box(mid, .64, .435, w*.405,.77,.073,'#6f2522');
          m.box(mid, .64, .475, w*.371,.671,.05,red);
          m.box(x + sign * .15, 1.29, .51, .05, .49, .08, '#d7bc84');
          m.box(mid,.148,.465,w*.419,.093,.081,'#ac956e');
        }
      }
    }
    if (!central && levels === 2) {
      sash(m, x, 6.22, w * .82, 2.86, .31, red);
      m.box(x, 9.28, .36, w + .36, .29, .54, white);
    }
  }
  if (central) {
    // Giant pilasters, rusticated piers, carved capitals and balustrade.
    for (const x of [-10.05, -4.13, 4.13, 10.05]) {
      for (let i = 0; i < 10; i++) m.box(x, .32 + .55 * i, .57, 1.92, .515, 1.04, i % 3 ? stone : lightStone);
      m.box(x, 6.06, .71, 2.25, .89, 1.34, white);
      m.box(x, 10.54, .41, 1.55, 7.59, .93, stone);
      for (const y of [6.8, 7.2, 13.72, 14.21, 14.54]) m.box(x, y, .66, 1.91, .21, 1.07, white);
      for (const side of [-1, 1]) ring(m, x + side * .54, 14.01, 1.19, .23, .083, ashlar);
      for (let j = -2; j <= 2; j++) m.box(x + j * .25, 10.52, .9, .063, 5.91, .07, lightStone);
    }
    for (const x of [-7.05, 7.05]) {
      m.paint(new THREE.CircleGeometry(1, 32).scale(.92, 1.51, 1).translate(x, 10.32, .36), glass);
      for (const r of [1, 1.23]) m.paint(new THREE.TorusGeometry(r, .1, 6, 32)
        .scale(1, 1.53, 1).translate(x, 10.32, .42), r === 1 ? ashlar : white);
      for (const side of [-1, 1]) m.box(x, 10.32 + side * 2.32, .36, 1.02, .38, .36, lightStone);
    }
    sash(m, 0, 7.1, 2.69, 6.08, .31, lightStone, 1.29);
    for (const x of [-2.18, 2.18]) sash(m, x, 7.1, 1.05, 4.74, .31, lightStone);
    m.paint(new THREE.TorusGeometry(1.58, .24, 6, 24, Math.PI).translate(0, 11.84, .39), white);
    for (const y of [6.4, 7.07]) course(y, .19, .48, .92, white);
    for (let i = 0; i < 58; i++) m.disk((i / 57 - .5) * (width - .78), 6.74, .69, .068, .116, .59, ashlar, 6);
  }
  if (levels > 1) {
    const half = central ? 5.15 : 2.56;
    const y = height - .96;
    const peak = y + half * .55;
    const gable: Point[] = [[half, y], [0, peak], [-half, y]];
    profile(m, gable, .75, stone);
    outline(m, gable, .82, .18, white);
    m.box(0, y, .7, half * 2 + .56, .26, .57, white);
    if (central) {
      const clock = y + 1.07;
      disc(m, 0, clock, .87, .92, .14, '#f2e7cb');
      ring(m, 0, clock, .98, .94, .097, darkStone);
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        m.rod([.64 * Math.sin(a), clock + .64 * Math.cos(a), .98],
          [.8 * Math.sin(a), clock + .8 * Math.cos(a), .98], .031, timber, 4);
      }
      for (let j = 0; j < 60; j++) {
        const a = j * Math.PI / 30;
        m.rod([.81 * Math.sin(a), clock + .81 * Math.cos(a), .979],
          [.86 * Math.sin(a), clock + .86 * Math.cos(a), .979], .012, timber, 4);
      }
      m.box(0, peak - .64, -.32, 6.01, 1.73, 1.98, ashlar);
      m.box(0, peak + .2, -.32, 6.32, .25, 2.21, white);
      // The sculpted crown and corner reliefs come from the Blender model.
      for (let i = -23; i <= 23; i++)
        m.box(.46 * i, 14.19, 1.09, .212, .25, .33, white);
      for (const x of [-10.05, 10.05]) {
        m.box(x, 15.36, .51, 2.33, 1.77, 1.23, stone);
        m.box(x, 16.28, .51, 2.58, .24, 1.39, white);
      }
    }
  }
  return m.finish();
}

export function sanctaMaria(width: number) {
  const m = streetModel();
  const stone = '#b6a48b';
  const n = Math.round(width / 2.65);
  const bay = width / n;
  m.box(0, 3.86, .10, width, 7.72, .16, '#975d45');
  m.box(0, .41, .21, width, .87, .31, '#8a837A');
  for (const y of [.93, 3.72, 7.50, 7.73]) m.box(0, y, .20, width, .127, .29, stone);
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * bay;
    sash(m, x, 4.27, bay * .61, 2.63, .254, stone);
    sash(m, x, x === 0 ? .13 : 1.05, bay * .63, x === 0 ? 3.27 : 2.35, .259, stone, .25);
    if (x === 0) m.box(x, 3.83, .31, 2.18, .16, .43, lightStone);
  }
  const crest = arch(0, 7.74, width * .76, 2.98, 2.98);
  profile(m, crest, .18, '#944f3e');
  outline(m, crest, .28, .12, lightStone);
  disc(m, 0, 8.86, .279, .50, .064, '#5d6969');
  ring(m, 0, 8.86, .352, .51, .08, stone);
  for (let i = 0; i < 8; i++) {
    const theta = i * Math.PI / 4;
    m.rod([0, 8.86, .336], [.46 * Math.cos(theta), 8.86 + .46 * Math.sin(theta), .336], .019, stone);
  }
  return m.finish();
}
