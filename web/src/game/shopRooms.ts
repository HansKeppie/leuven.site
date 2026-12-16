import { loadStock, displays, type Stock } from './windowStock.ts';
import * as T from 'three';
import { shopUniforms } from '../engine/env.ts';
import { pedestrian } from './pedestrian.ts';
import { streetModel } from './streetModel.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { type Venue, venues, roomDepth, shopWorld, counterFront } from './venues.ts';

type Fabric = ReturnType<typeof streetModel>;
type Place = (
  kind: Stock,
  x: number,
  y: number,
  z: number,
  yaw?: number,
  sx?: number,
  sy?: number,
  sz?: number,
) => void;
type Label = (
  text: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  ink: string,
  background?: string,
  font?: string,
  yaw?: number,
) => void;
const cream = '#f7edda',
  white = '#eae9df',
  ink = '#1b2527',
  brass = '#cea356',
  slate = '#485259',
  walnut = '#75432f',
  wood = '#bd8854',
  clay = '#974337';
const books = ['#9c4938', '#457b72', '#efbd4c', '#363240', '#3972a2', '#dfd1ae', '#8eaf91', '#516575'];
const signFont = '600 74px Arial';
function frame(v: Venue, m: Fabric, label: Label, glass: Fabric, lit: Fabric) {
  const { width: w, trade, door } = v,
    r = w * 0.5,
    left = door - 0.74,
    right = door + 0.74;
  const book = trade === 'books',
    comic = trade === 'comics',
    baker = trade === 'bakery',
    city = v.name === 'Panos City',
    choc = trade === 'chocolate',
    coffee = trade === 'coffee';
  const stone = book ? '#b8a892' : comic ? '#ae906b' : city ? white : baker ? '#77797a' : coffee ? '#efeee7' : '#ddd1bd';
  const frame = book || coffee ? white : ink;
  const top = book || comic ? 3 : 2.72;
  const wall = (a: number, b: number, y: number, h: number, d: number, z: number, c: string) =>
    m.box((a + b) / 2, y, z, b - a, h, d, c);
  // Blue stone plinths, recessed panels and projecting steel or painted oak profiles.
  for (const [a, b] of [
    [-r, left],
    [right, r],
  ]) {
    if (choc && a === right) continue;
    const depth = book ? 0.48 : 0.23;
    wall(a, b, depth / 2 - 0.16, depth + 0.32, 0.53, 0.076, book ? '#8a8b86' : stone);
    wall(a, b, depth, 0.065, 0.66, 0.095, frame);
    wall(a, b, depth + 0.055, 0.064, 0.125, 0.23, frame);
    for (const x of [a + 0.058, b - 0.058]) m.box(x, top / 2, 0.154, 0.118, top, 0.26, frame);
    const count = book || trade === 'fashion' ? 1 : Math.max(1, Math.round((b - a) / 1.62));
    for (let j = 1; j < count; j++) m.box(a + (j * (b - a)) / count, top / 2, 0.16, 0.056, top, 0.14, frame);
    glass.box((a + b) / 2, (top + depth) / 2, 0.115, b - a - 0.1, top - depth, 0.015, '#a8cdd0');
    wall(a, b, top - 0.08, 0.074, 0.174, 0.198, frame);
  }
  // Reflective sidelights and the underside of the open doorway.
  wall(left, right, 2.52, 0.097, 0.34, 0.155, frame);
  if (top > 2.65) glass.box(door, (top + 2.55) / 2, 0.111, right - left, top - 2.55, 0.018, '#95c4cb');
  for (const x of [left, right]) m.box(x, 1.15, 0.152, 0.108, 2.65, 0.33, frame);
  m.box(door, 0.005, 0.18, 1.5, 0.014, 0.61, slate);
  m.box(door, 0.018, -0.453, 1.41, 0.016, 0.733, '#36322e');
  for (let i = -6; i <= 6; i++) m.box(door + i * 0.099, 0.028, -0.453, 0.007, 0.01, 0.713, '#4e4841');
  m.box(0, 3.151, 0.081, w, 0.995, 0.42, stone);
  m.box(0, 3.622, 0.137, w + 0.04, 0.139, 0.546, book ? '#978776' : frame);
  m.box(0, 3.727, 0.087, w + 0.06, 0.076, 0.65, stone);
  for (const side of [-1, 1]) {
    const x = side * (r - 0.118);
    m.box(x, 1.64, 0.173, 0.25, 3.97, 0.499, stone);
    m.box(x, 0.169, 0.193, 0.279, 0.646, 0.553, slate);
    if (book || comic) for (let k = 0; k < 8; k++) m.box(x, 0.745 + k * 0.343, 0.399, 0.31, 0.324, 0.127, stone);
  }
  if (book || comic) {
    // Cut stone voussoirs follow the different spans on the two neighbours.
    const bays = book
      ? [
          [-r + 0.27, left - 0.096],
          [left + 0.08, right - 0.08],
        ]
      : [
          [-r + 0.17, left],
          [left, right],
          [right, r - 0.17],
        ];
    for (const [a, b] of bays) {
      const x = (a + b) / 2,
        rad = (b - a) / 2,
        h = book ? 0.487 : 0.425;
      m.box(x, 2.753, 0.272, rad * 2, 0.52, 0.138, frame);
      m.box(x, 2.726, 0.344, rad * 2 - 0.094, 0.268, 0.024, '#405054');
      for (let i = 0; i < 20; i++) {
        const angle = ((i + 0.5) * Math.PI) / 20,
          u = rad * Math.cos(angle),
          rise = h * Math.sin(angle);
        m.box(x + u, 2.714 + rise / 2, 0.346, rad * 0.17 * Math.sin(angle) + 0.016, rise, 0.032, '#394547');
        const edge = (j: number): [number, number, number] => [
          x + rad * Math.cos((j * Math.PI) / 20),
          2.714 + h * Math.sin((j * Math.PI) / 20),
          0.393,
        ];
        m.rod(edge(i), edge(i + 1), 0.072, cream);
      }
      m.box(x, 2.67, 0.365, b - a, 0.075, 0.142, frame);
      m.box(x, 2.921, 0.386, 0.046, 0.452, 0.053, frame);
      m.box(x, 3.239, 0.443, 0.192, 0.252, 0.146, '#d7c3a9');
    }
    if (book) {
      // Curved white stone balcony with a line of turned balusters.
      for (let j = -13; j <= 13; j++) {
        const x = -1.047 + 0.17 * j,
          z = 0.65 - 0.058 * (x + 1.047) ** 2;
        m.disk(x, 4.118, z, 0.042, 0.062, 0.741, stone, 10);
        m.disk(x, 4.119, z, 0.076, 0.058, 0.191, cream);
        m.box(x, 4.488, z, 0.184, 0.131, 0.178, cream);
        m.box(x, 3.747, z * 0.5, 0.184, 0.204, z + 0.13, stone);
      }
      const x = (left - r) / 2;
      for (const radius of [0.574, 0.541]) {
        m.paint(new T.TorusGeometry(radius, 0.013, 8, 64).translate(x, 1.775, 0.24), brass);
      }
      label('BOEKAREST', x, 1.765, 0.26, 1.196, 0.276, cream, '#30291d', 'bold 71px Georgia');
      for (const s of [-1, 1])
        for (let i = 0; i < 5; i++) {
          m.rod([x, 1.51 - i * 0.022, 0.243], [x + s * 0.231, 1.6 - i * 0.022, 0.243], 0.01, brass);
        }
      label('12', right + 0.093, 1.73, 0.485, 0.221, 0.245, ink, cream);
    } else {
      label('Strips', (-r + left) / 2, 2.847, 0.452, 1.16, 0.306, cream, undefined, 'italic 73px Georgia');
      label('Gobelijn', (right + r) / 2, 2.847, 0.452, 1.22, 0.304, cream, undefined, 'italic 73px Georgia');
      label('55', right + 0.068, 1.54, 0.369, 0.136, 0.146, ink, cream);
    }
  } else if (choc) {
    // Number 108 has two raised display lights to the left of the door.
    // The thin return on the other side is a masonry pier.
    const middle = (-r + left) / 2;
    m.box((right + r) / 2, 1.658, 0.194, r - right, 3.48, 0.408, stone);
    m.box(middle, 1.66, 0.225, 0.194, 3.321, 0.293, stone);
    for (const x of [-r + 0.128, left - 0.064, right + 0.064]) {
      m.box(x, 1.674, 0.312, 0.219, 3.521, 0.243, stone);
    }
    for (const [a, b] of [
      [-r, middle],
      [middle, left],
    ]) {
      const centre = (a + b) / 2;
      wall(a, b, 0.309, 0.536, 0.344, 0.19, stone);
      m.box(centre, 0.302, 0.383, b - a - 0.49, 0.26, 0.035, ink);
      for (let i = -4; i <= 4; i++) m.box(centre + i * 0.114, 0.302, 0.405, 0.024, 0.26, 0.028, slate);
      wall(a, b, 0.559, 0.083, 0.172, 0.332, slate);
      label('BITTERSWEET', centre, 2.382, 0.181, 1.267, 0.212, cream, ink, '900 76px Arial');
      label('CHOCOLADE', centre, 2.118, 0.182, 0.997, 0.168, ink, '#e58f7f', signFont);
    }
    const x = left - 0.113;
    m.box(x, 2.691, 0.924, 0.117, 0.935, 0.957, ink);
    for (const s of [-1, 1])
      for (let j = 0; j < 5; j++)
        label(
          'BITTERSWEET',
          x + s * 0.063,
          3.018 - 0.164 * j,
          0.92,
          0.903,
          0.165,
          ink,
          cream,
          '900 79px Arial',
          (s * Math.PI) / 2,
        );
  } else if (city) {
    // At 58 the ribbed oak lintel spans a pair of parked sliding doors.
    for (let i = -22; i <= 22; i++)
      m.box(i * 0.098, 3.127, 0.324, 0.081, 0.832, 0.094, i % 3 ? '#d2ab74' : '#cda36b');
    for (const side of [-1, 1]) {
      glass.box(side * 1.149, 1.246, 0.328, 0.696, 2.45, 0.022, '#94b0ac');
      m.box(side * 1.508, 1.251, 0.331, 0.047, 2.489, 0.053, ink);
      m.box(side * 1.147, 1.091, 0.347, 0.707, 0.034, 0.014, white);
    }
    m.box(0, 2.636, 0.315, 4.491, 0.162, 0.437, ink);
    m.paint(new T.CircleGeometry(0.836, 48, 0, Math.PI).translate(0, 2.77, 0.39), '#ffc20d');
    label('PANOS', 0, 3.052, 0.418, 1.346, 0.423, '#39261f', undefined, 'italic 900 106px Arial');
  } else if (baker) {
    for (let i = 0; i < 7; i++) m.box(0, 2.81 + i * 0.128, 0.301, w - 0.27, 0.01, 0.014, '#34393b');
    const yellow = '#ffbd13';
    m.paint(new T.CircleGeometry(0.789, 44, 0, Math.PI).translate(0, 2.838, 0.354), yellow);
    label('Panos', 0, 3.088, 0.37, 1.26, 0.388, '#492d20', undefined, 'italic 900 68px Arial');
    m.box(0, 2.683, 0.467, w - 0.19, 0.212, 0.72, yellow);
    label('VERS GEBAKKEN', 0, 2.683, 0.833, 2.371, 0.188, '#503420', undefined, 'bold 68px Arial');
  } else if (coffee) {
    label('N   O   I   R', 0, 3.131, 0.31, 2.63, 0.678, ink, undefined, '66px Georgia');

    // Leave the central doorway unobstructed.
    for (const [a, b] of [
      [-r + 0.173, left],
      [right, r - 0.173],
    ]) {
      m.box((a + b) * 0.5, 0.836, 0.392, b - a, 0.065, 0.411, wood);
      for (const x of [a + 0.229, b - 0.229]) m.rod([x, 0.531, 0.207], [x, 0.812, 0.536], 0.019, ink);
    }
  } else {
    // The stone arches are part of BondGallery. Keep the small white
    // lettering on the glass and retain the working door and shop interior.
    label('Bellerose', -2.57, 2.156, 0.306, 1.031, 0.174, white, undefined, 'italic 64px Georgia');
    label('Bellerose', 2.414, 2.156, 0.306, 1.031, 0.174, white, undefined, 'italic 64px Georgia');
  }
  for (let x = -r + 0.73; x < r - 0.27; x += 1.36) lit.disk(x, 2.568, 0.461, 0.051, 0.056, 0.019, '#fffada');
  // Green enamel blade indicates a playable entrance.
  const blade = door + 0.776;
  m.box(blade, 2.22, 0.887, 0.364, 0.194, 0.026, '#164c42');
  label('OPEN', blade, 2.22, 0.904, 0.347, 0.148, '#ffe19a');
  m.box(blade, 2.22, 0.61, 0.068, 0.343, 0.538, '#164c42');
  for (const s of [-1, 1])
    label('OPEN', blade + s * 0.036, 2.22, 0.61, 0.481, 0.153, '#fce29b', undefined, signFont, (s * Math.PI) / 2);
}

function fittings(v: Venue, m: Fabric, lights: Fabric, glass: Fabric, place: Place, label: Label) {
  const { trade, width: w } = v,
    r = w / 2;
  const book = trade === 'books' || trade === 'comics',
    fashion = trade === 'fashion',
    pan = trade === 'bakery',
    choc = trade === 'chocolate',
    coffee = trade === 'coffee';
  const trim = coffee ? ink : choc ? '#493228' : book ? wood : pan ? '#815637' : '#cdc4b1';
  const wall = coffee ? '#cbc7b5' : book ? '#cba56b' : choc ? '#e1cda8' : '#e5e0d1';
  m.box(0, -0.412, -2.98, w, 0.815, 7.035, '#5c5b59');
  m.box(0, -0.039, 0.528, w, 0.068, 0.046, '#b4aea0');
  for (let k = 1; k <= 3; k++) {
    m.box(v.door, -0.381 - 0.123 * k, 0.416 + 0.229 * k, 1.58, 0.746, 0.255, '#85878a');
    m.box(v.door, -0.028 - 0.123 * k, 0.533 + 0.229 * k, 1.585, 0.042, 0.044, '#c6c2b9');
  }
  for (let i = 0; i < 42; i++) {
    const k = i % 4;
    const tone = fashion
      ? ['#c8c0b4', '#bfbcb6', '#c8c4ba', '#c2beb6'][k]
      : [walnut, '#95603e', '#8d5433', '#9e6d44'][k];
    m.box(0, 0.001, 0.395 - i * 0.164, w, 0.009, 0.161, tone);
  }
  m.box(0, 1.583, -roomDepth, w, 3.38, 0.157, wall);
  m.box(0, 3.247, -3.151, w, 0.243, 6.724, coffee ? '#544136' : cream);
  for (const s of [-1, 1]) {
    m.box(s * (r - 0.061), 1.57, -3.22, 0.122, 3.48, 6.72, wall);
    m.box(s * (r - 0.14), 0.09, -3.22, 0.07, 0.217, 6.6, trim);
    for (let k = 0; k < 5; k++) {
      const z = -0.657 - 1.159 * k;
      m.box(s * r * 0.56, 3.017, z, 0.05, 0.101, 0.116, ink);
      lights.disk(s * r * 0.56, 2.952, z, 0.065, 0.065, 0.023, '#ffecbb', 12);
    }
    m.box(s * r * 0.56, 3.107, -3.24, 0.056, 0.053, 6.26, ink);
  }
  const till = counterFront - 0.44,
    barWidth = w - 0.96;
  m.box(0, 0.449, till, barWidth, 0.895, 0.817, trim);
  for (let i = 1; i < Math.floor(barWidth / 0.102); i++)
    m.box(i * 0.102 - barWidth / 2, 0.49, till + 0.414, 0.007, 0.802, 0.017, '#533a29');
  m.box(0, 0.937, till, barWidth + 0.108, 0.081, 0.922, book || pan ? wood : cream);
  m.box(0, 0.104, till + 0.413, barWidth, 0.169, 0.054, ink);
  lights.box(0, 0.861, till + 0.425, barWidth - 0.04, 0.023, 0.021, '#ffd777');
  // Checkout and card reader.
  m.box(r - 1.104, 1.071, till, 0.058, 0.183, 0.141, slate);
  m.box(r - 1.104, 1.203, till, 0.385, 0.249, 0.066, ink);
  m.box(r - 1.104, 1.039, till + 0.276, 0.146, 0.119, 0.135, slate);
  m.box(r - 1.104, 1.101, till + 0.276, 0.119, 0.018, 0.11, '#459aa2');
  for (const x of [-r * 0.49, 0, r * 0.49]) {
    m.rod([x, 3.13, -4.36], [x, 2.36, -4.36], 0.008, ink);
    m.disk(x, 2.284, -4.36, 0.059, 0.19, 0.179, coffee ? brass : trim, 20);
    lights.disk(x, 2.193, -4.36, 0.159, 0.165, 0.009, '#fff2bb', 20);
  }
  if (book) {
    const shelf = v.trade === 'comics' ? 'Albums' : 'Boeken';
    for (const side of [-1, 1])
      for (let i = 0; i < 5; i++)
        place(shelf, side * (r - 0.31), 0.015, -1.265 - i * 1.04, (-side * Math.PI) / 2, 1.04);
    const count = Math.floor(w - 0.65);
    for (let j = 0; j < count; j++) place(shelf, j - (count - 1) * 0.5, 0.012, -6.12);
    label(
      trade === 'books' ? 'HOOFDSTAD DER LETTEREN' : 'STRIPS   ·   GRAPHIC NOVELS',
      0,
      2.737,
      -6.248,
      Math.min(w - 0.9, 3.38),
      0.309,
      cream,
      trim,
      'bold 72px Georgia',
    );
  } else if (fashion) {
    for (const side of [-1, 1])
      for (let i = 0; i < 4; i++) place('Kleding', side * (r - 0.621), 0, -1.226 - i * 1.28, (-side * Math.PI) / 2);
    for (let i = 0; i < 6; i++) m.box(0, 0.54 + i * 0.385, -6.223, w - 0.77, 0.042, 0.399, '#ae9983');
    for (let j = 0; j < 12; j++)
      for (let k = 0; k < 4; k++)
        for (let t = 0; t < 3; t++)
          m.box((j - 5.5) * 0.51, 0.608 + k * 0.385 + t * 0.071, -6.182, 0.372, 0.067, 0.335, books[(j + k + t) % 8]);
    label('B E L L E R O S E', 0, 2.808, -6.24, 2.43, 0.343, ink);
  } else {
    m.box(0, 0.46, -6.116, w - 0.22, 0.92, 0.586, trim);
    m.box(0, 0.94, -6.115, w - 0.16, 0.045, 0.611, cream);
    for (let k = 0; k < 3; k++) {
      const y = 1.169 + k * 0.317;
      m.box(0, y, -6.205, w - 0.29, 0.028, 0.345, trim);
      for (let i = 0; i < Math.floor((w - 0.65) / 0.219); i++) {
        const x = 0.439 + i * 0.219 - r;
        if (coffee) {
          m.disk(x, y + 0.094, -6.145, 0.037, 0.036, 0.161, books[(i * 3 + k) % 8], 10);
          m.disk(x, y + 0.186, -6.145, 0.014, 0.036, 0.047, ink);
        } else {
          m.box(x, y + 0.107, -6.152, 0.204, 0.186, 0.166, books[(i + k * 2) % 8]);
          m.box(x, y + 0.119, -6.064, 0.113, 0.057, 0.006, cream);
        }
      }
    }
    if (coffee) {
      place('Espresso', -0.79, 0.98, till);
      place('Koffie', 0.206, 0.98, till + 0.289);
      label('N O I R', 0, 2.41, -6.388, 1.825, 0.419, '#fc8264', undefined, 'bold 70px Georgia');
      for (let i = 0; i < 4; i++) m.box(0, 2.926, -0.55 - i * 1.605, w, 0.173, 0.125, walnut);
    } else {
      for (let j = 0; j < 3; j++) {
        const span = (w - 0.72) / 3;
        m.box((j - 1) * span, 2.389, -6.261, span - 0.04, 0.879, 0.079, ink);
        label(
          (pan ? ['ONZE BROODJES', 'VERS UIT DE OVEN', 'KOFFIE & THEE'] : ['PRALINES', 'BITTERSWEET', 'CHOCOLADE'])[j],
          (j - 1) * span,
          2.612,
          -6.216,
          span * 0.873,
          0.179,
          cream,
        );
        const y = 2.215;
        for (let i = 0; i < 3; i++)
          m.disk((j - 1) * span + (i - 1) * span * 0.26, y, -6.178, 0.091, 0.092, 0.183, books[(j + i * 3) % 8]);
      }
      for (const x of [-0.98, 0.02]) {
        place(pan ? 'Patisserie' : 'Pralines', x, 0.978, till + 0.093);
        if (pan) place('Patisserie', x, 1.171, till + 0.093, Math.PI);
      }
      m.box(-0.476, 1.418, till + 0.101, 2.067, 0.023, 0.607, brass);
      for (const x of [-1.479, 0.528]) m.box(x, 1.188, till + 0.416, 0.024, 0.467, 0.022, brass);
      glass.box(-0.476, 1.18, till + 0.41, 2.021, 0.441, 0.012, '#8dc1bd');
    }
  }
  // Street-facing bays and side wall displays.
  for (const [a, b] of [
    [-r + 0.23, v.door - 0.813],
    [v.door + 0.813, r - 0.23],
  ]) {
    if (choc && a > v.door) continue;
    const mid = (a + b) / 2;
    m.box(mid, 0.28, -0.255, b - a, 0.547, 0.53, trim);
    m.box(mid, 0.564, -0.255, b - a, 0.033, 0.552, cream);
    if (v.name === 'Panos City' && mid < 0) {
      m.box(mid, 1.415, -0.371, 1.145, 1.681, 0.248, ink);
      for (let j = 0; j < 4; j++) {
        const y = 0.61 + j * 0.367;
        m.box(mid, y, -0.194, 1.107, 0.036, 0.302, white);
        for (let k = -2; k <= 2; k++) {
          const x = mid + k * 0.193;
          m.disk(x, y + 0.132, -0.141, 0.062, 0.062, 0.212, ['#c04131', '#4b98c4', '#e59735', '#69863f'][j]);
          m.disk(x, y + 0.25, -0.141, 0.032, 0.034, 0.041, cream);
        }
      }
      lights.box(mid, 2.131, -0.219, 1.023, 0.111, 0.121, '#fffada');
    } else if (book || fashion) {
      if (fashion) place('Kleding', mid, 0.591, -0.281, 0, 1.2, 0.95, 0.81);
      else
        for (let j = 0; j < Math.floor((b - a) / 0.228); j++) {
          const x = a + 0.12 + j * 0.228;
          for (let i = 0; i < 2; i++) {
            m.box(x, 0.729 + 0.155 * i, -0.168 - 0.19 * i, 0.192, 0.282, 0.041, books[(j + 3 * i) % 8]);
            m.box(x, 0.808 + 0.155 * i, -0.145 - 0.19 * i, 0.131, 0.017, 0.007, cream);
            m.box(x, 0.691 + 0.155 * i, -0.145 - 0.19 * i, 0.097, 0.072, 0.005, books[(j + 5) % 8]);
          }
        }
    } else {
      if (v.name === 'Panos City') {
        m.box(mid, 1.081, -0.254, 1.041, 0.046, 0.474, wood);
        for (const s of [-1, 1]) m.box(mid + s * 0.451, 0.941, -0.38, 0.021, 0.247, 0.021, brass);
        place('Espresso', mid, 1.104, -0.258, 0, 0.9, 0.9, 0.68);
      }
      const item = coffee ? 'Koffie' : choc ? 'Pralines' : 'Patisserie';
      const count = Math.max(1, Math.floor(b - a));
      for (let j = 0; j < count; j++) {
        const x = mid + j - (count - 1) / 2;
        place(item, x, 0.585, -0.244);
        if (!coffee) {
          m.box(x, 0.83, -0.25, 0.982, 0.024, 0.442, wood);
          place(item, x, 0.845, -0.244, Math.PI);
          for (const s of [-1, 1]) m.box(x + s * 0.451, 0.69, -0.38, 0.021, 0.247, 0.021, brass);
        }
      }
    }
  }
  if (v.fixture) {
    const { x, z, halfWidth: a, halfDepth: b } = v.fixture;
    for (const dx of [-a + 0.057, a - 0.057])
      for (const dz of [-b + 0.057, b - 0.057]) m.box(x + dx, 0.41, z + dz, 0.085, 0.83, 0.078, trim);
    m.box(x, 0.83, z, a * 2, 0.057, b * 2, coffee ? walnut : wood);
    if (coffee) {
      place('Koffie', x, 0.86, z);
      for (const dz of [-0.51, 0.51])
        for (const dx of [-0.45, 0.45]) {
          m.disk(x + dx, 0.51, z + dz, 0.195, 0.197, 0.075, wood, 18);
          m.disk(x + dx, 0.24, z + dz, 0.035, 0.041, 0.53, ink, 10);
          m.disk(x + dx, 0.036, z + dz, 0.166, 0.188, 0.062, ink, 16);
        }
    } else
      for (let i = 0; i < Math.floor((a * 2) / 0.36); i++)
        for (let j = 0; j < Math.floor((2 * b) / 0.32); j++) {
          const px = x - a + 0.21 + 0.363 * i,
            pz = z - b + 0.166 + 0.323 * j;
          for (let k = 0; k < ((i + j) % 3) + 2; k++) {
            m.box(px, 0.887 + 0.058 * k, pz, 0.314, 0.055, 0.258, books[(i * 4 + j + k) % 8]);
            if (book) {
              m.box(px, 0.892 + 0.058 * k, pz + 0.004, 0.309, 0.035, 0.259, cream);
              m.box(px, 0.918 + 0.058 * k, pz, 0.207, 0.007, 0.042, cream);
            }
          }
        }
  }
}

// An analytical pool of light beneath each row of track lights, in local
// metres so that a single program serves all the rooms and instanced stock.
function shopLighting(width: number) {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 });
  mat.customProgramCacheKey = () => 'shop-light';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uShopWidth = { value: width };
    shader.vertexShader =
      'varying vec3 vShop;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
     #include <project_vertex>
     vShop=transformed;
     #ifdef USE_INSTANCING
     vShop=(instanceMatrix*vec4(vShop,1.)).xyz;
     #endif
   `,
      );
    shader.fragmentShader =
      'varying vec3 vShop; uniform float uShopWidth;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
     vec3 p=vShop;
     vec2 spot=vec2(abs(p.x)-uShopWidth*.28,mod(-p.z-.078,1.159)-.5795);
     float pool=1./(1.+dot(spot,spot)*1.8);
     float nearWall=min(6.48+p.z,uShopWidth*.5-abs(p.x));
     float ao=mix(.66,1.,smoothstep(.0,.28,min(nearWall,p.y)+.07));
     float cone=1./(1.+abs(p.z+4.36)*3.);
     vec3 n=transformDirectionByInverseViewMatrix(normal,viewMatrix);
     float facing=.82+.18*n.y;
     vec3 room=vec3(1.,.823,.624)*(.39+.54*pool+.61*cone)*facing;
     outgoingLight=(outgoingLight*.63+diffuseColor.rgb*room)*ao;
     #include <opaque_fragment>`,
      );
  };
  return mat;
}
function makeRoom(v: Venue, index: number) {
  const group = new T.Group();
  group.rotation.y = v.yaw;
  group.name = 'Walk-in · ' + v.name;
  const outer = streetModel(),
    inside = streetModel(),
    glass = streetModel(),
    lights = streetModel();
  const labels: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>[] = [];
  const label: Label = (text, x, y, z, w, h, ink, bg, font = signFont, yaw = 0) => {
    const panel = document.createElement('canvas');
    panel.width = Math.max(160, Math.min(1536, Math.round((128 * w) / h)));
    panel.height = 128;
    const c = panel.getContext('2d')!;
    if (bg) {
      c.fillStyle = bg;
      c.fillRect(0, 0, panel.width, 128);
    }
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = font;
    c.fillStyle = ink;
    c.fillText(text, panel.width / 2, 68, panel.width * 0.975);
    const map = new T.CanvasTexture(panel);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const sign = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.1, depthWrite: false }),
    );
    sign.position.set(x, y, z);
    sign.rotation.y = yaw;
    group.add(sign);
    labels.push(sign);
  };
  const matrices = new Map<Stock, T.Matrix4[]>();
  const place: Place = (kind, x, y, z, yaw = 0, sx = 1, sy = 1, sz = 1) => {
    if (!matrices.has(kind)) matrices.set(kind, []);
    matrices.get(kind)!.push(
      new T.Matrix4()
        .makeRotationY(yaw)
        .scale(new T.Vector3(sx, sy, sz))
        .setPosition(x, y, z),
    );
  };
  frame(v, outer, label, glass, lights);
  fittings(v, inside, lights, glass, place, label);
  const warm = shopLighting(v.width);
  const front = new T.Mesh(outer.finish(), new T.MeshStandardMaterial({ vertexColors: true }));
  const goods = new T.Mesh(inside.finish(), warm);
  const glassPane = new T.Mesh(
    glass.finish(),
    new T.MeshPhongMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.115,
      depthWrite: false,
      specular: 0x98c4cc,
      shininess: 42,
    }),
  );
  const lamps = new T.Mesh(
    lights.finish(),
    new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color(3.2, 2.9, 2.63) }),
  );
  group.add(front, goods, glassPane, lamps);
  receiveStreetSun(group);
  const owner = pedestrian(index * 3 + 16, 'bystander');
  owner.root.name = 'Shopkeeper';
  owner.root.position.set(v.width * 0.5 - 1.25, 0, -5.397);
  group.add(owner.root);
  const batches: T.InstancedMesh[] = [];
  let disposed = false;
  void loadStock().then(() => {
    if (disposed) return;
    for (const [kind, instances] of matrices) {
      const geometry = displays.get(kind);
      if (!geometry) continue;
      const batch = new T.InstancedMesh(geometry, warm, instances.length);
      batch.name = kind;
      instances.forEach((transform, i) => batch.setMatrixAt(i, transform));
      batches.push(batch);
      group.add(batch);
    }
  });
  return {
    group,
    update(dt: number, x: number, z: number) {
      const dx = x - v.x,
        dz = z - v.z;
      const facing = T.MathUtils.clamp(
        Math.atan2(dx * v.c - dz * v.s - owner.root.position.x, dx * v.s + dz * v.c - owner.root.position.z),
        -0.62,
        0.62,
      );
      owner.root.rotation.y = T.MathUtils.damp(owner.root.rotation.y, facing, 4, dt);
      owner.update(dt, 0);
    },
    dispose() {
      disposed = true;
      group.removeFromParent();
      owner.dispose();
      for (const batch of batches) batch.dispose();
      for (const sign of labels) sign.material.map?.dispose();
      for (const mesh of [front, goods, glassPane, lamps, ...labels]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}

export function shopRooms(scene: T.Scene, floor: (x: number, z: number) => number) {
  const visible = new Map<Venue, ReturnType<typeof makeRoom>>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  let revision = -1;
  function elevation(v: Venue) {
    let highest = -Infinity;
    for (const u of [-v.width / 2 + 0.18, v.door, v.width / 2 - 0.18])
      for (const d of [0.35, -2.8, -6.2]) {
        const p = shopWorld(v, u, d);
        highest = Math.max(highest, floor(p.x, p.z));
      }
    return highest + 0.036;
  }
  return {
    update(x: number, z: number, dt: number, heightRevision: number) {
      let count = 0;
      for (const [index, v] of venues.entries()) {
        const distance = Math.hypot(v.x - x, v.z - z);
        let room = visible.get(v);
        if (distance > 92 && room) {
          room.dispose();
          visible.delete(v);
          continue;
        }
        if (!room && distance < 81) {
          room = makeRoom(v, index);
          visible.set(v, room);
          room.group.position.set(v.x, elevation(v), v.z);
          scene.add(room.group);
        }
        if (!room) continue;
        if (heightRevision !== revision) room.group.position.y = elevation(v);
        const y = room.group.position.y;
        uRooms.value[count].set(v.x, v.z, v.s, v.c);
        uRoomSize.value[count++].set(v.width * 0.5 - 0.06, y - 0.11, y + 3.16, roomDepth);
        if (distance < 24) room.update(dt, x, z);
      }
      uRoomCount.value = count;
      revision = heightRevision;
    },
    elevation(v: Venue) {
      return visible.get(v)?.group.position.y ?? elevation(v);
    },
    dispose() {
      for (const room of visible.values()) room.dispose();
      visible.clear();
      uRoomCount.value = 0;
    },
  };
}
