import * as THREE from 'three';
import { streetModel } from './streetModel.ts';

const stone = '#81847d';
const pale = '#a4a295';
const iron = '#42494b';

export function marketPump(fragment = false) {
  const m = streetModel();
  m.disk(0, .051, 0, fragment ? .77 : 1.36, fragment ? .78 : 1.38, .102, '#8e8d80', 8);
  m.box(0, .16, 0, .91, .25, .79, stone);
  m.box(0, .34, 0, .80, .14, .70, pale);
  m.box(0, 1.12, 0, .66, 1.46, .60, stone);
  for (const [y, w, h] of [[1.86, .73, .13], [1.97, .87, .08], [2.03, .86, .09], [2.10, .80, .065]])
    m.box(0, y, 0, w, h, w - .07, y === 1.86 ? stone : pale);
  for (const x of [-.24, .24]) {
    m.box(x, 1.11, .326, .052, 1.13, .052, pale);
    m.box(x, 1.11, -.326, .052, 1.13, .052, pale);
  }
  for (const side of [-1, 1]) {
    const arc = new THREE.TorusGeometry(.24, .029, 6, 15, Math.PI);
    m.paint(arc.translate(0, 1.67, side * .328), pale);
  }
  if (fragment) return m.finish();

  m.disk(0, 2.183, 0, .13, .27, .13, stone, 8);
  m.disk(0, 2.29, 0, .125, .17, .11, pale, 8);
  m.paint(new THREE.SphereGeometry(.15, 11, 9).scale(.82, 1.37, .82).translate(0, 2.50, 0), stone);
  m.disk(0, 2.405, 0, .151, .146, .105, pale);
  for (const side of [-1, 1]) {
    const z = .727 * side;
    const trough = new THREE.LatheGeometry([
      new THREE.Vector2(.03, 0), new THREE.Vector2(.28, 0), new THREE.Vector2(.43, .14),
      new THREE.Vector2(.49, .28), new THREE.Vector2(.48, .34), new THREE.Vector2(.43, .34),
      new THREE.Vector2(.39, .23), new THREE.Vector2(.29, .145), new THREE.Vector2(.01, .145),
    ], 24);
    m.paint(trough.scale(1.05, 1, .83).translate(0, .10, z), stone);
    m.rod([0, .98, .30 * side], [0, .98, .53 * side], .053, iron, 9);
    m.rod([0, .98, .53 * side], [0, .89, .59 * side], .047, iron, 9);
  }
  return m.finish();
}

export function treeGrate() {
  const m = streetModel();
  for (const side of [-1, 1]) {
    m.box(side * .526, 0, 0, .049, .026, 1.11, '#464947');
    m.box(0, 0, side * .526, 1.11, .026, .049, '#464947');
  }
  for (let i = -10; i <= 10; i++) {
    const x = i * .048;
    const radius = .148;
    const gap = Math.abs(x) < radius ? Math.sqrt(radius * radius - x * x) : 0;
    for (const side of [-1, 1])
      m.box(x, 0, side * (.519 + gap) / 2, .019, .025, .522 - gap, iron);
  }
  return m.finish();
}

export function marketLamp() {
  const m = streetModel();
  m.disk(0, .128, 0, .102, .143, .256, iron);
  m.disk(0, 1.36, 0, .037, .061, 2.36, '#383d3d');
  m.disk(0, 2.72, 0, .027, .034, .48, iron);
  const arms: [number, number, number][] = [[0, 2.86, 0], [.12, 3.28, 0], [.40, 3.55, 0], [.68, 3.63, 0], [.93, 3.59, 0], [1.14, 3.42, 0]];
  for (let i = 1; i < arms.length; i++) m.rod(arms[i - 1], arms[i], .028, iron, 8);
  m.disk(1.14, 3.41, 0, .083, .166, .13, iron, 10);
  m.disk(1.14, 3.33, 0, .145, .109, .07, '#d6cbb0');
  for (const side of [-1, 1]) {
    const x = .48 * side;
    m.rod([0, 2.73, 0], [x, 2.73, 0], .022, iron);
    for (const dx of [-.19, .19])
      m.rod([x * .88, 2.71, 0], [x + dx, 2.38, .03], .011, iron);
    m.disk(x, 2.325, 0, .275, .181, .205, '#64483b', 14);
    for (let i = 0; i < 21; i++) {
      const t = i * 2.399963, r = .30 * Math.sqrt(i / 21);
      const h = 2.43 + .12 * (1 - r / .30);
      m.paint(new THREE.SphereGeometry(.094, 6, 4).translate(x + Math.cos(t) * r, h, Math.sin(t) * r), i % 2 ? '#506649' : '#68794c');
      m.paint(new THREE.SphereGeometry(.065, 6, 4).scale(1, .75, .9)
        .translate(x + Math.cos(t) * r, h + .052, Math.sin(t) * r), ['#b74646', '#f1ded6', '#9d4e4c'][i % 3]);
    }
  }
  return m.finish();
}

export function bench() {
  const m = streetModel();
  for (const side of [-1, 1]) {
    m.box(side * .72, .24, 0, .072, .47, .39, iron);
    m.rod([side * .72, .22, -.20], [side * .72, .83, -.25], .039, iron);
  }
  for (let i = 0; i < 5; i++)
    m.box(0, .46, .176 - .088 * i, 1.94, .05, .079, i % 2 === 0 ? '#826955' : '#765c49', 1);
  for (const y of [.64, .754, .865])
    m.box(0, y, -.24, 1.94, .103, .052, '#7b624f', 1);
  return m.finish();
}

export function kotmadam() {
  const m = streetModel();
  const bronze = '#547063', edge = '#638276', patina = '#3e5a51';
  const sphere = (x: number, y: number, z: number, w: number, h: number, depth: number, colour: string, lean = 0) => {
    m.paint(new THREE.SphereGeometry(1, 16, 11).scale(w, h, depth).rotateZ(lean).translate(x, y, z), colour);
  };
  m.box(0, .077, 0, 2.27, .17, .91, stone);
  for (const s of [-1, 1]) {
    m.box(s * .88, .31, -.04, .13, .32, .45, patina);
    m.rod([s * .9, .18, -.24], [s * .9, 1.00, -.265], .05, bronze);
  }
  for (const z of [-.19, -.117, -.044, .029, .104, .177])
    m.box(0, .47, z, 2.03, .055, .061, bronze);
  for (const y of [.66, .775, .893, 1.01])
    m.box(0, y, -.245, 2.07, .087, .054, bronze);

  sphere(.47, .622, .018, .22, .18, .24, bronze, -.1);
  sphere(.49, .916, -.059, .216, .34, .145, bronze, -.11);
  sphere(.49, 1.21, -.067, .092, .13, .092, patina);
  sphere(.505, 1.378, -.041, .117, .144, .109, bronze, .09);
  sphere(.512, 1.46, -.069, .124, .085, .108, patina);
  sphere(.52, 1.376, .052, .037, .044, .034, edge);
  // Crossed legs and a forearm at the bent elbow.
  const leg = [
    [.33, .63, .02], [.37, .54, .39], [.56, .28, .34], [.64, .18, .43],
    [.54, .62, .05], [.56, .50, .26], [.34, .27, .40], [.31, .18, .44],
  ] as [number, number, number][];
  for (const index of [0, 4]) {
    m.rod(leg[index], leg[index + 1], .092, bronze, 11);
    m.rod(leg[index + 1], leg[index + 2], .064, bronze, 11);
    m.rod(leg[index + 2], leg[index + 3], .048, patina, 9);
    sphere(leg[index + 3][0], .183, .44, .071, .055, .12, patina);
  }
  m.rod([.31, 1.06, -.06], [.23, .83, .052], .071, bronze, 10);
  m.rod([.23, .83, .052], [.40, .78, .23], .055, bronze, 11);
  sphere(.43, .77, .246, .080, .045, .052, edge);
  m.rod([.65, 1.05, -.062], [.76, .89, .093], .066, bronze, 10);
  m.rod([.76, .89, .093], [.71, 1.18, .153], .046, bronze, 10);
  sphere(.69, 1.21, .165, .042, .068, .038, bronze);
  m.disk(.673, 1.263, .168, .049, .034, .079, patina, 11);
  return m.finish();
}

export function planter() {
  const m = streetModel();
  m.disk(0, .29, 0, .99, .955, .60, '#895541', 32);
  m.disk(0, .601, 0, .98, .989, .038, '#744d40', 32);
  m.disk(0, .627, 0, .942, .94, .019, '#403b2e', 32);
  m.rod([0, .63, 0], [.04, 2.54, -.05], .064, '#665741', 8);
  for (let i = 0; i < 39; i++) {
    const t = i * 2.399963, height = .84 + i * .057;
    const depth = Math.sin(i / 39 * Math.PI) * .79;
    const x = Math.cos(t) * depth, z = Math.sin(t) * depth;
    if (i % 4 === 1) m.rod([.01, height - .35, 0], [x, height, z], .026, '#62583e');
    m.paint(new THREE.SphereGeometry(.30, 8, 6).scale(1.12, .70, 1).translate(x, height, z), ['#759053', '#5c7544', '#506745'][i % 3]);
  }
  return m.finish();
}

export function retainingWall(length: number) {
  const m = streetModel();
  const masonry = ['#956e5c', '#9e7160', '#89614f', '#a07966', '#957666'];
  m.box(0, .21, 0, length, .66, .36, '#b39b86');
  for (const side of [-1, 1]) {
    for (let row = 0; row < 7; row++) {
      const step = length / Math.ceil(length / .25);
      for (let a = -length / 2 + (row % 2) * step / 2; a < length / 2 - .025; a += step) {
        const w = Math.min(step, length / 2 - a) - .015;
        m.box(a + w / 2, row * .092 - .08, .177 * side, w, .079, .026,
          masonry[(Math.round((a + length / 2) * 47) + row * 4) % masonry.length]);
      }
    }
  }
  m.box(0, .547, 0, length + .08, .08, .43, '#757872');
  return m.finish();
}

export function fonske() {
  const m = streetModel();
  const bronze = '#798783', dark = '#657371', light = '#92a39b';
  m.box(0, .34, 0, .64, .75, .59, dark);
  m.box(.03, .73, -.015, .56, .12, .57, bronze);
  m.box(.05, .91, -.03, .40, .31, .49, dark);
  m.box(.05, 1.073, -.028, .46, .10, .48, light);
  for (const [x, y, z, width, height, depth, angle, color] of [
    [-.084, 1.55, .019, .147, .319, .104, .28, bronze],
    [-.07, 1.83, .006, .157, .27, .112, .23, bronze],
    [-.148, 2.096, .054, .115, .138, .109, .19, light],
    [-.17, 2.159, .009, .116, .100, .111, .14, dark],
    [-.152, 2.069, .149, .034, .032, .027, 0, light],
  ] as const) {
    m.paint(new THREE.SphereGeometry(1, 16, 11).scale(width, height, depth).rotateZ(angle).translate(x, y, z), color);
  }
  m.rod([-.128, 1.55, .025], [-.13, 1.26, .075], .077, bronze, 11);
  m.rod([-.13, 1.26, .075], [-.13, 1.115, .032], .063, dark, 11);
  m.box(-.133, 1.119, .108, .141, .084, .217, bronze);
  m.rod([.039, 1.53, .029], [.239, 1.57, .146], .079, bronze, 11);
  m.rod([.239, 1.57, .146], [.143, 1.257, .113], .064, light, 11);
  m.rod([.143, 1.257, .113], [.10, 1.138, .058], .052, bronze, 10);
  m.box(.106, 1.14, .137, .133, .075, .205, dark);

  m.rod([-.181, 1.94, .022], [-.318, 2.17, .055], .070, bronze, 10);
  m.rod([-.318, 2.17, .055], [-.344, 2.44, .101], .045, bronze, 10);
  m.paint(new THREE.SphereGeometry(.062, 10, 7).translate(-.350, 2.453, .106), light);
  m.paint(new THREE.CylinderGeometry(.073, .063, .183, 12).rotateZ(-2.16)
    .translate(-.345, 2.553, .124), dark);
  m.paint(new THREE.TorusGeometry(.054, .009, 5, 14).translate(-.382, 2.509, .117), bronze);
  m.disk(-.157, 2.208, .008, .135, .12, .092, light, 12);
  for (const side of [-1, 1]) {
    m.box(-.127 + side * .049, 2.111, .153, .031, .021, .014, '#273832');
    m.rod([side * .311, .631, 0], [side * .342, .631, 0], .032, bronze, 8);
  }
  m.box(-.124, 2.034, .145, .063, .013, .018, '#414d49');
  m.rod([.061, 1.941, .02], [.205, 1.793, .135], .054, bronze, 10);
  m.rod([.205, 1.793, .135], [.251, 1.898, .213], .046, light, 9);
  for (const side of [-1, 1]) {
    const book = new THREE.BoxGeometry(.185, .231, .034).rotateY(-side * .67);
    m.paint(book.translate(.252 + side * .077, 1.945, .234), dark);
    const page = new THREE.BoxGeometry(.168, .213, .013).rotateY(-side * .67);
    m.paint(page.translate(.250 + side * .077, 1.945, .259), light);
  }
  return m.finish();
}

export function schoolHedge(width: number) {
  const m = streetModel();
  m.box(0, .096, -.04, width + .02, .25, .75, '#9a9682');
  m.box(0, .88, -.045, width, 1.41, .66, '#4b5a36');
  const greens = ['#647345', '#535f3a', '#6a764b', '#4f613a', '#748057'];
  const columns = Math.ceil(width / .22);
  for (let i = 0; i < columns; i++) {
    const x = ((i + .5) / columns - .5) * width;
    for (let j = 0; j < 11; j++) {
      const y = .23 + (j + .55) * .126;
      const front = (i * 13 + j * 7) % 17;
      m.paint(new THREE.SphereGeometry(.137, 6, 4)
        .scale(1.13, .80, .73)
        .translate(x + .026 * Math.sin(i * 6 + j * 2), y, .271 + front * .006),
      greens[(i * 8 + j) % greens.length]);
    }
    m.paint(new THREE.SphereGeometry(.207, 7, 5).scale(.82, .60, 1)
      .translate(x, 1.59 + .044 * Math.sin(i * 11), -.014), greens[i % greens.length]);
    m.box(x, 1.75, -.61, .019, 1.29, .034, '#636d68');
  }
  for (const y of [1.32, 2.37]) m.box(0, y, -.61, width, .043, .048, '#636d68');
  return m.finish();
}
