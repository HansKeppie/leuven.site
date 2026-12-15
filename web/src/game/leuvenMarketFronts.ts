import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rectorScreen } from '../../../shared/streetDetails.ts';
import { streetModel } from './streetModel.ts';
import { lettering, paintedSign } from './mechelsestraatSignArt.ts';
import { buildMarketSide } from './leuvenMarketReturns.ts';
import { addMarketUpper } from './leuvenMarketUpper.ts';
import { buildMarketSurveyVenue } from './leuvenMarketSurveyFronts.ts';
import { fitRubens } from './rubens.ts';
import { marketRoom } from './leuvenMarketRooms.ts';

const cream = '#ded1b5', stone = '#c1af90', slate = '#677073', ink = '#292a2b';
const serif = '600 @ Georgia,serif', roman = '@ Georgia,serif', sans = '600 @ Arial,sans-serif';
const gold = '#c9aa65';
// Projection from the wall and heights above the centre of each threshold.
export const northAwnings = {
  ambiorix: { front: 2.97, mount: 3.08, edge: 2.69 },
  rector: { front: 3.56, mount: 3.19, edge: 2.78 },
};
type Setting = 'wine' | 'beer' | 'coffee';
type Venue = [name: string, windowTables: number[], tabletop: string, setting: Setting];
const venues: Record<string, Venue> = {
  moorinneken: ['Het Moorinneken', [-.33, .33], '#7a786e', 'wine'],
  'notre-dame': ['Notre Dame-Quasimodo', [-.34, .12, .36], '#9b8970', 'wine'],
  gambrinus: ['Gambrinus', [.25], '#bfaa90', 'beer'],
  'den-engel': ['In Den Engel', [-.30, .30], '#977657', 'beer'],
  'bar-louis': ['Bar Louis', [-.32, .32], '#a39475', 'wine'],
  rubens: ['Rubens', [-.35, .29], '#c8bda2', 'coffee'],
  ambiorix: ['Ambiorix', [-.18], '#8f7153', 'beer'],
  rector: ['De Rector', [-.31, .035], '#8d7964', 'beer'],
  'bar-nine': ['Bar Nine', [.20], '#775d4c', 'wine'],
  'den-belge': ['Den Belge', [-.18], '#72583f', 'beer'],
  'de-kroeg': ['De Kroeg', [-.24], '#77583d', 'beer'],
  weerelt: ['De Weerelt', [-.33, .33], '#a48965', 'beer'],
  'den-brosser': ['Den Brosser', [.12], '#b4a58c', 'coffee'],
  metropole: ['Metropole', [-.13, .32], '#c0ad92', 'coffee'],
};

/** Street-facing joinery and furniture are measured from the footprint wall (+Z faces the street). */
export function buildLeuvenMarketCorner(id: string, width: number): THREE.Group | undefined {
  if (id === 'lottery-shop') return buildMarketSurveyVenue(id, width, true);
  return id === 'gambrinus' || id === 'rubens' ? buildLeuvenMarketFront(id, width, true) : buildMarketSide(id, width);
}

export function buildLeuvenMarketFront(id: string, width: number, side = false): THREE.Group | undefined {
  if (!Number.isFinite(width) || width < 1.8) return;
  if (!Object.hasOwn(venues, id)) {
    const root = buildMarketSurveyVenue(id, width);
    if (root) addMarketUpper(root, id, width);
    return root;
  }
  const [name, offsets, tableFinish, drinks] = venues[id];
  const w = width - .05, half = w / 2;
  const root = new THREE.Group(), mesh = streetModel();
  root.name = name;
  const { box, rod, disk } = mesh;
  const glassPanes: THREE.BufferGeometry[] = [];
  const room = marketRoom(id, w - .12, id === 'rubens' ? 3.75 : 2.74);
  room.position.set(0, id === 'rubens' ? 1.48 : 1.43, .115);
  room.material.emissive.set('#6c5c4d');
  room.material.emissiveMap = room.material.map;
  room.material.emissiveIntensity = .42;
  root.add(room);

  function artwork(x: number, y: number, z: number, span: number, h: number,
    painter: (c: CanvasRenderingContext2D) => void) {
    const sign = paintedSign(span, h, painter, Math.max(256, Math.min(1536, span * 380)));
    sign.position.set(x, y, z);
    root.add(sign);
    return sign;
  }
  function text(x: number, y: number, z: number, span: number, h: number, title: string,
    family: string, size: number, color: string, spacing = 0) {
    return artwork(x, y, z, span, h, c => lettering(c, title, family, size, color, span * .96, 0, .005, spacing));
  }
  function sphere(x: number, y: number, z: number, sx: number, sy: number, sz: number, color: string) {
    mesh.paint(new THREE.SphereGeometry(1, 10, 7).scale(sx, sy, sz).translate(x, y, z), color);
  }
  function standingMenu(x: number, title: string, lines: string[], wood = '#75634e') {
    const y = .69, z = .96;
    box(x, y, z, .55, .81, .058, wood);
    for (const side of [-.24, .24]) {
      rod([x + side, .03, z + .11], [x + side, 1.13, z - .04], .022, wood);
      rod([x + side, .03, z - .34], [x + side, 1.13, z - .04], .022, wood);
    }
    artwork(x, y, z + .031, .48, .72, c => {
      c.fillStyle = '#303834'; c.fillRect(-.24, -.36, .48, .72);
      lettering(c, title, 'italic @ Georgia,serif', .07, '#e8d8ae', .42, 0, -.215);
      c.fillStyle = '#a89d7b'; c.fillRect(-.16, -.14, .32, .006);
      lines.forEach((line, i) => lettering(c, line, roman, .038, '#e0dccb', .42, 0, -.052 + .085 * i));
    });
  }
  function plant(x: number, z: number, y: number, radius: number, flowers = false) {
    disk(x, y + radius * .55, z, radius * .74, radius * .54, radius * 1.1, '#716653', 10);
    disk(x, y + radius * 1.09, z, radius * .78, radius * .78, radius * .11, '#8e816b', 10);
    for (let i = 0; i < 13; i++) {
      const t = i * 2.4, r = radius * Math.sqrt(i / 13);
      const px = x + Math.cos(t) * r * .8, pz = z + Math.sin(t) * r * .8;
      const py = y + radius * (1.43 + .7 * (1 - i / 13));
      sphere(px, py, pz, radius * .38, radius * .39, radius * .35,
        ['#56633e', '#687342', '#505f3b', '#78834d'][i % 4]);
      if (flowers && i % 2 === 0)
        sphere(px, py + radius * .3, pz, radius * .20, radius * .11, radius * .17,
          i % 3 ? '#cd8584' : '#ddcab0');
    }
  }
  function pilaster(x: number, b: number, trim: string, light: string, carved = false) {
    box(x, 1.50, .29, b, 3.00, .47, trim);
    box(x, .18, .35, b + .06, .36, .55, light);
    box(x, .392, .365, b + .07, .065, .57, trim);
    for (const y of [.90, 1.40, 1.90, 2.40])
      box(x, y, .527, b - .018, .013, .014, '#7f786b');
    box(x, 2.76, .35, b + .10, .12, .55, light);
    box(x, 2.85, .36, b + .15, .06, .58, trim);
    if (carved) for (const dx of [-.19, .19])
      box(x + dx * b, 1.67, .532, .018, 1.98, .032, light);
  }

  // Recesses have their own returns, bottom panels and interior furniture.
  function windowBay(x: number, span: number, sill: number, joinery: string, divisions: number, leaded = false) {
    const top = 2.69, glazing = top - sill;
    glassPanes.push(new THREE.PlaneGeometry(span - .045, glazing - .055).translate(x, (sill + top) / 2, .465));
    for (const side of [-.5, .5]) {
      box(x + side * span, (sill + top) / 2, .30, .063, glazing, .37, '#554c42');
      box(x + side * span, (sill + top) / 2, .48, .060, glazing, .093, joinery);
    }
    if (sill > .14) {
      box(x, sill / 2, .30, span, sill, .39, joinery);
      box(x, sill, .37, span + .04, .065, .48, '#988975');
      for (let i = 0; i < divisions; i++) {
        const unit = span / divisions;
        box(x - span / 2 + (i + .5) * unit, sill / 2, .50, unit - .14, sill * .56, .055, '#625548');
        box(x - span / 2 + (i + .5) * unit, sill / 2, .54, unit - .20, sill * .48, .04, joinery);
      }
    }
    for (let i = 1; i < divisions; i++)
      box(x - span / 2 + i * span / divisions, (sill + top) / 2, .48, .043, glazing, .071, joinery);
    box(x, 2.13, .47, span, .072, .10, joinery);
    box(x, top, .37, span, .070, .45, joinery);
    if (leaded) {
      const n = Math.max(3, Math.round(span / .22));
      for (let i = 1; i < n; i++)
        box(x - span / 2 + i * span / n, 2.41, .47, .014, .47, .018, '#726e5b');
      box(x, 2.41, .47, span - .08, .015, .021, '#726e5b');
      for (let i = 0; i < n; i++) {
        box(x - span / 2 + (i + .5) * span / n, 2.51 - .22 * (i % 2), .416,
          span / n - .02, .19, .012, ['#61594b', '#4e665c', '#786456', '#66585e'][i % 4]);
      }
    }
  }
  function leaf(x: number, span: number, oak: string) {
    const depth = .32;
    glassPanes.push(new THREE.PlaneGeometry(span - .12, 2.12).translate(x, 1.57, depth));
    box(x, .058, depth, span + .045, .115, .49, slate);
    for (const dir of [-.5, .5]) box(x + dir * (span - .062), 1.37, depth, .071, 2.62, .15, oak);
    box(x, .31, depth, span - .09, .43, .12, oak);
    box(x, .31, depth + .07, span * .73, .26, .032, '#6d5845');
    box(x, 2.08, depth, span, .08, .14, oak);
    box(x + span * .32, 1.02, depth + .12, .033, .235, .076, '#c7ac78');
  }
  // An elliptical fanlight is a continuous piece of bent joinery with small radial glazing bars.
  function fanlight(x: number, span: number, spring: number, rise: number, color: string) {
    mesh.paint(new THREE.TorusGeometry(1, .035, 6, 24, Math.PI)
      .scale(span / 2, rise, .95).translate(x, spring, .56), color);
    box(x, spring, .54, span, .064, .11, color);
    for (let i = 1; i < 8; i++) {
      const t = i * Math.PI / 8;
      rod([x, spring, .534], [x + Math.cos(t) * span / 2, spring + Math.sin(t) * rise, .534], .012, color);
    }
  }
  function cornice(base: string, trim: string, height = .47) {
    box(0, 3 - height / 2, .29, w + .028, height, .5, base);
    box(0, 3.035, .31, w + .044, .073, .60, trim);
    box(0, 3.11, .33, w + .06, .078, .66, base);
  }
  function awning(x: number, span: number, depth: number, canvas: string, edge: string,
    title?: string, profile?: {mount: number; edge: number}) {
    const start = .46, y = profile?.mount ?? 2.94, drop = profile ? y - profile.edge : .26;
    const length = Math.hypot(depth, drop);
    mesh.paint(new THREE.BoxGeometry(span, .048, length).rotateX(Math.atan2(drop, depth))
      .translate(x, y - drop / 2, start + depth / 2), canvas);
    box(x, y - drop - .088, start + depth, span, .184, .045, edge);
    box(x, y - drop - .181, start + depth, span, .026, .057, canvas);
    for (const side of [-.45, .45]) {
      const dx = x + span * side;
      rod([dx, y - .30, start - .04], [dx, y - drop - .028, start + depth - .09], .024, '#5e6057');
      rod([dx, y - .53, start - .04], [dx, y - drop - .04, start + depth * .65], .017, '#66665d');
    }
    if (title) text(x, y - drop - .092, start + depth + .025, span * .9, .188, title, serif, .19, '#ece7d9');
  }
  function terraceShade(shop: keyof typeof northAwnings, x: number, span: number) {
    const {front, mount, edge} = northAwnings[shop];
    const canvas = shop === 'rector' ? '#42454a' : '#383b3c';
    awning(x, span, front - .46, canvas, '#313535', undefined, northAwnings[shop]);
    box(x, mount, .5, span, .14, .22, '#303537');
    for (const side of [-1, 1]) {
      const end = x + side * (span / 2 - .07);
      rod([end, mount, .51], [end, edge, front], .035, '#635d51');
      rod([end, edge, front], [end - side * .56, edge - .05, front * .57], .029, '#a39982');
    }
    box(x, edge - .105, front + .025, span, .246, .042, '#303438');
    box(x, edge - .218, front + .05, span, .015, .015, '#bbab85');
    const sign = text(x, edge - .108, front + .053, span * .76, .219, name, serif, .21, '#f3eddd');
    sign.name = name + ' · valance';
  }
  function banner(x: number, y: number, span: number, background: string, title: string,
    family: string, size: number, color: string, tracking = 0) {
    box(x, y, .686, span, size * 1.34, .096, background);
    text(x, y, .737, span - .055, size * 1.30, title, family, size, color, tracking);
  }
  function lamp(x: number, y: number, z: number, shade: number, color: string) {
    const { mount, edge, front } = northAwnings.rector;
    const top = mount - (mount - edge) * (z - .46) / (front - .46);
    rod([x, top, z], [x, y + shade * .4, z], .008, '#47433c');
    disk(x, y, z, shade * .28, shade, shade * .85, color, 12);
    for (let i = 0; i < 5; i++) {
      const t = (i + .5) / 5, r = (.305 + t * .72) * shade;
      disk(x, y + (.5 - t) * .85 * shade, z, r - .005, r + .005, .012, '#755738');
    }
    disk(x, y - shade * .435, z, shade * .84, shade * .78, .016, '#efd399');
  }
  function setTable(x: number, cloth: string, setting: Setting, y = .77) {
    // Compressed in depth behind the glass but with a real rim, foot and place settings.
    const z = .339;
    box(x, y / 2, z, .045, y, .065, '#554d44');
    box(x, .085, z, .36, .07, .19, '#655f54');
    mesh.paint(new THREE.CylinderGeometry(.42, .42, .055, 22)
      .scale(1, 1, .32).translate(x, y, z), cloth);
    for (const s of [-1, 1]) {
      const px = x + s * .22;
      disk(px, y + .033, z, .091, .065, .012, '#d6cbb9', 12);
      if (setting === 'coffee') {
        disk(px + .03, y + .072, z, .052, .037, .071, '#d5c6aa');
        disk(px + .03, y + .108, z, .043, .043, .005, '#64452f');
      } else {
        const glass = setting === 'wine', stem = glass ? .075 : .022;
        disk(px + .05, y + .036, z + .055, .029, .032, .01, '#b8b6a2');
        disk(px + .05, y + .039 + stem / 2, z + .055, .008, .008, stem, '#bab9a6', 8);
        disk(px + .05, y + .09 + stem, z + .055, .033, .018, .095, glass ? '#956454' : '#cda15f');
        disk(px + .05, y + .147 + stem, z + .055, .038, .034, .019, glass ? '#c1c1af' : '#e5d6b7');
      }
    }
    const bx = x - .05;
    disk(bx, y + .106, z - .04, .027, .032, .15, '#72806a', 8);
    disk(bx, y + .195, z - .04, .015, .015, .049, '#70806b', 8);
  }
  function arcade(count: number, oak: string, pier: string, doorway: number, mullions = 1) {
    const bay = w / count;
    for (let i = 0; i < count; i++) {
      const x = -half + bay * (i + .5), span = bay - .21;
      if (i === doorway) leaf(x, span, oak);
      else windowBay(x, span, .30, oak, mullions);
      fanlight(x, span, 2.16, .48, pier);
      if (i) pilaster(x - bay / 2, .19, pier, cream);
    }
  }
  function ironVeranda(title: string, count: number) {
    const front = 2.23, y = 3.07, black = '#333a38';
    const bays = count, spacing = w / bays;
    // Slender rafters are visible through each section of the glazed canopy.
    const glass = new THREE.Mesh(new THREE.BoxGeometry(w, .037, front - .34),
      new THREE.MeshStandardMaterial({ color: '#b5c7bc', metalness: .12, roughness: .4, transparent: true, opacity: .46, depthWrite: false }));
    glass.rotation.x = .085; glass.position.set(0, y + .05, (front + .34) / 2); root.add(glass);
    box(0, y - .05, front, w, .07, .085, black);
    box(0, y + .21, front, w, .06, .073, black);
    const diamonds = Math.max(8, Math.round(w / .36));
    for (let i = 0; i < diamonds; i++) {
      const x = -half + i * w / diamonds;
      rod([x, y, front], [x + w / diamonds, y + .19, front], .015, black, 5);
      rod([x, y + .19, front], [x + w / diamonds, y, front], .015, black, 5);
    }
    for (let i = 0; i <= bays; i++) {
      const x = -half + i * spacing;
      rod([x, y + .16, .34], [x, y, front], .034, black);
      // The bracing fans out from a wall plate and rolls back under the eave.
      const bow = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, 1.73, .44),
        new THREE.Vector3(x, y - .04, .66), new THREE.Vector3(x, y - .03, front));
      mesh.paint(new THREE.TubeGeometry(bow, 12, .026, 5, false), black);
      rod([x, 1.89, .44], [x, y, front], .021, black);
      const scroll = new THREE.CubicBezierCurve3(new THREE.Vector3(x, 2.45, .70),
        new THREE.Vector3(x, 2.89, .94), new THREE.Vector3(x, 2.68, 1.27),
        new THREE.Vector3(x, 2.58, 1.15));
      mesh.paint(new THREE.TubeGeometry(scroll, 12, .016, 5, false), black);
    }
    const signWidth = Math.min(w * .92, Math.max(2.6, title.length * .20));
    box(0, y + .335, front, signWidth, .30, .07, black);
    text(0, y + .335, front + .046, signWidth, .30, title, serif, .25, '#ddc27c', .014);
    for (const f of [-.39, .39]) {
      const x = w * f;
      for (const side of [-1, 1]) rod([x, y - .06, front - .09], [x + side * .17, y - .54, front - .09], .005, black);
      plant(x, front - .09, y - .70, .18, true);
    }
  }
  // The slabs meet the rear wall and sit inside the outer masonry returns.
  const liningWidth = w - .04, wallFace = .092;
  box(0, 1.50, .042, liningWidth, 3.04, .10, '#594f45');
  if (id !== 'rubens') box(0, .055, (wallFace + .625) / 2, liningWidth, .11, .625 - wallFace, '#847e70');
  if (id !== 'rubens') box(0, 2.70, (wallFace + .585) / 2, liningWidth, .095, .585 - wallFace, '#877762');

  switch (id) {
    case 'moorinneken': {
      const bay = w / 3;
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * bay;
        if (i === 1) leaf(x, bay - .23, ink);
        else windowBay(x, bay - .27, .33, '#383b39', 1, true);
      }
      for (let i = 0; i <= 3; i++) pilaster(-half + .13 + i * (w - .26) / 3, .26, stone, cream, true);
      cornice('#c9b991', '#d8c9a7', .41);
      text(0, 2.817, .69, w * .91, .36, 'HET MOORINNEKEN', roman, .255, '#9d802e', .029);
      // The Rombaux bust is set into a gilded circular wreath between two small first-floor lights.
      const plaque = Math.min(1.09, w * .21);
      box(0, 3.70, .25, plaque * 1.54, 1.23, .42, cream);
      sphere(0, 3.72, .47, plaque * .47, .49, .08, '#84765b');
      mesh.paint(new THREE.TorusGeometry(plaque * .51, .049, 8, 32).translate(0, 3.72, .57), gold);
      for (let i = 0; i < 20; i++) {
        const a = i * Math.PI / 10;
        sphere(Math.cos(a) * plaque * .56, 3.72 + Math.sin(a) * .55, .57, .066, .069, .037,
          i % 2 ? '#b3944b' : '#d4b561');
      }
      sphere(0, 3.57, .57, .219, .103, .097, '#656867');
      sphere(.023, 3.79, .58, .113, .158, .098, '#636865');
      sphere(.035, 3.91, .55, .106, .081, .085, '#494f4e');
      sphere(.058, 3.79, .661, .031, .046, .026, '#747775');
      sphere(-.064, 3.80, .604, .031, .047, .026, '#696d69');
      rod([-.117, 3.59, .626], [.123, 3.55, .646], .022, '#909189');
      rod([-.084, 3.62, .618], [.145, 3.57, .638], .013, '#95978f');
      disk(0, 3.45, .57, .14, .16, .074, '#a08c64');
      break;
    }
    case 'notre-dame':
      arcade(w > 9 ? 6 : 3, '#4e4b40', '#b9aa89', 1);
      cornice(cream, stone); ironVeranda('NOTRE DAME-QUASIMODO', w > 9 ? 5 : 3);
      standingMenu(w * .34, 'Notre Dame', ['Grand Café', 'Brasserie', 'Suggesties']);
      break;
    case 'gambrinus':
      arcade(w > 7 ? 4 : 2, '#4d3e31', '#b1a184', 0, 2);
      cornice('#b5a48a', stone); ironVeranda('GAMBRINUS', 2);
      break;
    case 'den-engel': {
      const oak = '#493a31', doorW = w * .235;
      windowBay(-w * .30, .33 * w, .36, oak, 1, true);
      leaf(0, doorW, oak); windowBay(w * .30, .33 * w, .36, oak, 1, true);
      for (const side of [-1, 1]) pilaster(side * (half - .14), .265, '#c6bda8', cream, true);
      cornice('#c3b9a2', '#b2a68e');
      awning(0, w - .34, 1.02, '#687580', '#dad2b9');
      text(0, 2.59, 1.508, w * .7, .18, 'IN DEN ENGEL', serif, .16, '#624839', .033);
      banner(0, 3.16, Math.min(w * .64, 2.9), '#ae9a77', 'PRIMUS', serif, .27, '#863f31', .03);
      for (const sign of [-1, 1]) {
        const x = sign * (half - .14);
        box(x, 2.32, .58, .095, .20, .09, '#615c50');
        box(x, 2.32, .64, .074, .163, .045, '#dcd0ac');
      }
      break;
    }
    case 'bar-louis': {
      const bay = w / 3;
      for (let i = -1; i <= 1; i++) {
        if (i === 0) leaf(0, bay - .15, ink); else windowBay(i * bay, bay - .18, .22, ink, 2);
      }
      cornice('#a69a87', '#c5bca3', .26);
      awning(0, w, 1.26, '#e4d8c0', '#e4d8c0');
      text(0, 2.58, 1.746, w * .65, .19, 'bar louis', '@ Arial,sans-serif', .18, '#474039', .021);
      for (const s of [-1, 1]) {
        const x = s * w * .41;
        disk(x, .22, .97, .23, .17, .44, '#b1996d');
        rod([x, .36, .97], [x, 1.06, .97], .038, '#705d43');
        sphere(x, 1.15, .97, .30, .30, .30, '#586443');
        plant(s * w * .31, .82, 0, .24, true);
      }
      break;
    }
    case 'rubens':
      fitRubens(root, mesh, glassPanes, w, side);
      break;
    case 'ambiorix':
      windowBay(-w * .16, w * .64, .29, '#3f403d', 2);
      leaf(w * .335, w * .27, '#4b443d');
      fanlight(0, w - .54, 2.09, .55, '#9f9784');
      for (const s of [-1, 1]) pilaster(s * (half - .13), .24, slate, '#98988b');
      cornice('#6d6c61', '#989588');
      terraceShade('ambiorix', 0, w - .12);
      break;
    case 'rector': {
      const n = 3, bay = w / n, brown = '#524840';
      for (let i = 0; i < n; i++) {
        const x = (i + .5) * bay - half;
        windowBay(x - bay * .14, bay * .65, .24, brown, 2);
        leaf(x + bay * .355, bay * .25, brown);
        if (i) pilaster(x - bay / 2, .21, slate, '#aaa596');
        lamp(x - .18 * bay, 2.32, .91, .21, '#b29163');
        // Cushioned benches sit tight under the continuous canopy.
        const span = bay * .47;
        box(x - .14 * bay, .10, .76, span, .67, .47, '#594a3b');
        box(x - .14 * bay, .465, .76, span + .035, .11, .50, '#315580');
        box(x - .14 * bay, .68, .557, span, .36, .075, '#2d4d7b');
        terraceShade('rector', x, bay - .051);
      }
      cornice('#6d6c65', slate);
      const {inset, start, end, height} = rectorScreen;
      for (const side of [-1, 1]) {
        const x = side * (width / 2 - inset), z = (start + end) / 2;
        for (const d of [start, end]) box(x, height / 2 - .14, d, .06, height + .33, .06, ink);
        box(x, .12, z, .068, .72, end - start, '#4f443c');
        for (const y of [.48, 1.14, height]) box(x, y, z, .054, .038, end - start, ink);
        // The screens are visible from either aisle. The shop windows remain single sided.
        for (const face of [-1, 1])
          glassPanes.push(new THREE.PlaneGeometry(end - start, height - .48)
            .rotateY(face * Math.PI / 2).translate(x, (height + .48) / 2, z));
      }
      for (const f of [-.39, .39]) {
        const x = f * w;
        disk(x, 2.30, 1.18, .07, .19, .12, '#3f403d', 14);
        rod([x, 2.35, 1.18], [x, 3.09, 1.18], .016, '#484744');
      }

      const x = -half + .46;
      for (const dy of [0, .16]) {
        const arm = new THREE.CubicBezierCurve3(new THREE.Vector3(x, 3.67 + dy, .44),
          new THREE.Vector3(x, 3.45 + dy, .78), new THREE.Vector3(x, 3.94 + dy, .94),
          new THREE.Vector3(x, 3.62 + dy, 1.12));
        mesh.paint(new THREE.TubeGeometry(arm, 12, .022, 5, false), '#3a3b36');
      }
      const blade = artwork(x, 3.34, 1.02, .59, .70, c => {
        c.fillStyle = '#d4c398'; c.beginPath(); c.ellipse(0, 0, .27, .33, 0, 0, 2 * Math.PI); c.fill();
        c.fillStyle = '#56554a'; c.beginPath(); c.ellipse(0, -.105, .083, .115, -.10, 0, 2 * Math.PI); c.fill();
        c.beginPath(); c.moveTo(-.17, .16); c.quadraticCurveTo(-.16, -.06, 0, -.03); c.quadraticCurveTo(.12, -.04, .17, .16); c.fill();
        lettering(c, 'De Rector', serif, .071, '#473f33', .37, 0, .228);
      });
      blade.rotation.y = Math.PI / 2; blade.material.side = THREE.DoubleSide;
      break;
    }
    case 'weerelt': {
      const oak = '#533c35', bay = w / 3;
      windowBay(-bay, bay - .16, .19, oak, 1); leaf(0, bay - .10, oak);
      windowBay(bay, bay - .16, .19, oak, 2);
      for (const sign of [-1, 1]) pilaster(sign * (half - .14), .27, '#b8af98', cream, true);
      cornice('#c6b79c', cream, .29);
      // The arched gold lettering is applied directly to the tall transom glass.
      artwork(0, 2.37, .55, w * .82, .46, c => {
        const words = Array.from("CAFÉ D' WEERELT");
        const step = Math.min(.195, w * .73 / words.length);
        for (const [i, ch] of words.entries()) {
          const t = (i / (words.length - 1) - .5) * 2;
          c.save(); c.translate((i - (words.length - 1) / 2) * step, -.07 + .115 * t * t);
          c.rotate(Math.atan(t * .17));
          lettering(c, ch, serif, .27, '#d6ae6e', step * 1.03); c.restore();
        }
      });
      awning(0, w - .26, .64, '#4b4d51', '#393e44', 'De Weerelt');
      // The second-storey balcony's balustrade sits immediately over the sign.
      const bal = Math.min(w * .39, 2.21);
      box(0, 3.23, .42, bal + .22, .18, .69, '#a39982');
      box(0, 3.71, .59, bal + .15, .12, .29, cream);
      for (const side of [-.5, .5]) box(side * bal, 3.46, .54, .16, .42, .27, stone);
      for (let i = 1; i < 8; i++) {
        const x = (i / 8 - .5) * bal;
        disk(x, 3.32, .55, .077, .050, .14, '#b6ab92');
        disk(x, 3.43, .55, .044, .079, .13, cream);
        disk(x, 3.56, .55, .054, .038, .17, '#b6ab92');
      }
      break;
    }
    case 'den-brosser': {
      const x = w * .135;
      leaf(-w * .35, w * .23, '#484c40');
      windowBay(x, w * .65, .39, '#4d5044', 2);
      fanlight(x, w * .65, 2.12, .52, '#968f7c');
      for (const s of [-1, 1]) pilaster(s * (half - .12), .22, slate, '#969a91');
      cornice('#87877a', '#a69e8a', .32);
      banner(0, 3.20, w * .83, '#c6b572', 'DEN BROSSER', serif, .28, '#39392b', .018);
      awning(0, w - .12, .84, '#404650', '#373b45');
      // Individual metal letters fixed vertically to the brick corner.
      artwork(half - .24, 4.12, .76, .43, 2.02, c => {
        Array.from('BROSSER').forEach((ch, i) => lettering(c, ch, sans, .24, '#c9c8b7', .32, 0, -.82 + i * .273));
      });
      break;
    }
    case 'metropole': {
      const bay = w / 2;
      for (const s of [-1, 1]) {
        windowBay(s * w / 4, bay - .24, .19, '#403b36', 1);
        fanlight(s * w / 4, bay - .25, 2.26, .38, '#a29680');
      }
      leaf(-w * .36, Math.min(w * .19, 1.3), '#50463b');
      pilaster(0, .24, '#9b8d7b', '#b5a792'); cornice('#a18b71', '#b09e87');
      awning(0, w, 1.04, '#54524b', '#43423d');
      text(0, 3.26, .69, w * .85, .45, 'METROPOLE', '@ Arial,sans-serif', .38, '#ddbd76', .012);
      break;
    }
    case 'den-belge': {
      const oak = '#5c4639';
      windowBay(-w * .175, w * .61, .44, oak, 2); leaf(w * .33, .29 * w, oak);
      cornice('#50443a', '#8a7863');
      banner(0, 3.19, w * .69, '#583e35', 'Den Belge', 'bold italic @ Georgia,serif', .34, '#dfc6a9');
      awning(0, w, .81, '#413f3e', '#383938', 'Den Belge');
      for (const side of [-1, 1]) {
        const x = side * w * .35;
        disk(x, .38, .96, .255, .26, .70, '#765942', 14);
        for (const y of [.11, .61]) disk(x, y, .96, .265, .265, .061, '#434540', 14);
        disk(x, .742, .96, .28, .27, .039, '#9a7a58', 14);
      }
      break;
    }
    case 'de-kroeg': {
      const oak = '#674b3a';
      windowBay(-w * .235, w * .43, .48, oak, 1);
      leaf(w * .11, w * .24, oak);
      box(w * .349, 1.34, .38, w * .19, 2.61, .17, oak);
      for (const s of [-1, 1]) pilaster(s * (half - .13), .23, slate, '#90928a');
      cornice('#7d6a53', '#776954');
      banner(w * .06, 3.08, w * .66, '#90775c', 'DE KROEG', sans, .302, '#282723', .012);
      banner(-w * .354, 3.08, w * .18, '#ab4236', 'Cristal', 'italic @ Georgia,serif', .20, '#ece2c5');
      awning(0, w, .74, '#414b48', '#343d39', 'De Kroeg');
      break;
    }
    case 'bar-nine': {
      const oak = '#534c41';
      for (const s of [-1, 1]) {
        const x = s * w * .25;
        windowBay(x, w * .46, .22, oak, 2);
        fanlight(x, w * .43, 2.14, .48, '#a99a85');
      }
      leaf(-w * .34, Math.min(1.12, w * .22), oak);
      pilaster(0, .24, '#a69783', '#bdad94');
      cornice('#696056', '#998975');
      banner(0, 2.86, w * .55, '#3f413b', 'BAR NINE', sans, .24, '#e9dfc3', .024);
      [0, 1, 2].forEach(i => {
        const x = (i - 1) * w * .29, y = 2.29 + .09 * (i % 2);
        rod([x, 2.81, .77], [x, y, .77], .011, '#52443a');
        sphere(x, y, .77, .14, .175, .14, '#ae605c');
        for (const dy of [-.09, 0, .09]) disk(x, y + dy, .77, dy ? .12 : .14, dy ? .12 : .14, .012, '#794a42');
      });
      standingMenu(w * .36, 'Bar Nine', ['Cocktails', 'Food & drinks', 'Asian bites']);
      break;
    }
  }
  for (const x of side ? [] : offsets) setTable(x * w, tableFinish, drinks);
  const glazing = new THREE.Mesh(mergeGeometries(glassPanes),
    new THREE.MeshStandardMaterial({ color: '#b5c3c4', roughness: .18, metalness: .26,
      transparent: true, opacity: .10, depthWrite: false }));
  glassPanes.forEach(p => p.dispose());
  root.add(glazing);
  const joinery = new THREE.Mesh(mesh.finish(), new THREE.MeshStandardMaterial({vertexColors: true, roughness: .77}));
  root.add(joinery);
  addMarketUpper(root, side ? id+'-side' : id, width);
  return root;
}
