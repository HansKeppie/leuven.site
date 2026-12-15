import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { courses, mykeneWindows, restaurants, type Restaurant } from '../../../shared/muntstraat.ts';
import { paintWindow, windowFinish } from './windowArt.ts';
import { streetModel } from './streetModel.ts';

const cream = '#ede1c7',
  stone = '#c6b8a1',
  brass = '#b08344',
  dark = '#343331';
const paper = '#fff1ca';
const light = (paint: string) => paint === '#e3dbc6';
type Wall = ReturnType<typeof streetModel>;

// One canvas for every menu, projecting sign and printed valance on the lane.
// Planes use real UV rectangles so both faces read correctly from the street.
export function restaurantPrint() {
  const page = document.createElement('canvas');
  page.width = 2048;
  page.height = 2048;
  const c = page.getContext('2d')!;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (const [i, r] of restaurants.entries()) {
    const x = (i % 2) * 1024,
      y = Math.floor(i / 2) * 74;
    c.fillStyle = r.canvas;
    c.fillRect(x, y, 1024, 74);
    c.fillStyle = light(r.canvas) ? dark : paper;
    const script = ['Casa Mia', 'La Favola', 'PepeNero', 'Kreta', 'Wabi Sabi', 'Muné'].includes(r.name);
    c.font = script ? 'italic bold 66px Georgia' : 'bold 59px Georgia';
    c.fillText(script ? r.name : r.name.toLocaleUpperCase('nl-BE').split('').join(' '), x + 512, y + 39, 930);
    const menuX = (i % 13) * 152,
      menuY = 1016 + Math.floor(i / 13) * 248;
    c.fillStyle = '#213330';
    c.fillRect(menuX, menuY, 152, 248);
    c.fillStyle = paper;
    c.font = 'italic 22px Georgia';
    c.fillText('Menu', menuX + 76, menuY + 32);
    c.fillRect(menuX + 7, menuY + 52, 138, 1);
    c.font = '17px Georgia';
    c.fillText(courses[r.course], menuX + 76, menuY + 80, 146);
    c.font = 'italic 16px Georgia';
    for (const [k, line] of ['Huisgemaakt', '✦', 'Dessert', 'Koffie   •   Thee'].entries())
      c.fillText(line, menuX + 76, menuY + 116 + k * 31, 147);
    if (!r.sign) continue;
    const sx = i * 78;
    c.fillStyle = r.name === 'Ascoli' || r.name === 'Troubadour' ? cream : r.paint;
    c.fillRect(sx, 1536, 78, 512);
    c.fillStyle = light(r.paint) || r.name === 'Ascoli' || r.name === 'Troubadour' ? dark : paper;
    c.font = 'bold 47px Georgia';
    for (const [k, ch] of r.sign.split('').entries())
      c.fillText(ch, sx + 39, 1792 + (k - (r.sign.length - 1) / 2) * Math.min(62, 467 / r.sign.length), 80);
  }
  const map = new T.CanvasTexture(page);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const ink = new T.MeshStandardMaterial({
    map,
    roughness: 0.7,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: 0.23,
  });
  return { ink, map };
}

function label(
  batch: T.BufferGeometry[],
  x: number,
  y: number,
  z: number,
  yaw: number,
  w: number,
  h: number,
  left: number,
  top: number,
  dx: number,
  dy: number,
) {
  const g = new T.PlaneGeometry(w, h).rotateY(yaw).translate(x, y, z);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (left + 2 + (dx - 4) * uv.getX(i)) / 2048, 1 - (top + 2 + (dy - 4) * (1 - uv.getY(i))) / 2048);
  batch.push(g);
}

// Keyed to the reference photos of the lintels of Quo Vadis and Troubadour.
function portal(m: Wall, x: number, w: number) {
  const r = w * 0.5,
    level = 2.14;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) m.box(x + s * (r + 0.09), 0.133 + i * 0.267, 0.323, 0.224, 0.261, 0.192, stone);
    m.box(x + s * (r + 0.09), level, 0.35, 0.32, 0.125, 0.25, cream);
    m.box(x + s * (r + 0.09), 0.174, 0.338, 0.293, 0.348, 0.237, stone);
  }
  for (let i = 0; i < 19; i++) {
    const a = ((i + 0.5) * Math.PI) / 19;
    const key = i === 9;
    m.paint(
      new T.BoxGeometry(0.222 + (key ? 0.098 : 0), 0.161 * (w + 0.2) * 0.5, 0.213 + (key ? 0.058 : 0))
        .rotateZ(a)
        .translate(x + Math.cos(a) * (r + 0.09), level + Math.sin(a) * (r + 0.09), 0.325),
      key ? cream : stone,
    );
    m.rod(
      [x + Math.cos(a) * r, level + Math.sin(a) * r, 0.424],
      [x + Math.cos(a) * r, level + Math.sin(a) * r, 0.41],
      0.023,
      brass,
    );
  }
  m.box(x, 1.05, 0.256, w, 2.2, 0.073, '#473422');
  m.paint(new T.CircleGeometry(r, 28, 0, Math.PI).translate(x, level, 0.291), '#283337');
  for (let i = -3; i <= 3; i++) m.box(x + i * w * 0.137, 1.05, 0.305, w * 0.124, 2.12, 0.05, '#5e4232');
  m.box(x, level, 0.334, w, 0.086, 0.084, stone);
  m.disk(x + 0.18, 1.02, 0.37, 0.036, 0.036, 0.17, brass);
}

// The brick return of De Libertad is the first thing you see coming
// from Grote Markt. Its three lintels face the mouth of ’s-Meiersstraat.
export function cornerBar(wall: T.Material, atlas?: HTMLImageElement) {
  const m = streetModel(),
    group = new T.Group();
  const bar = restaurants.find((r) => r.name === 'De Libertad')!;
  const shop = glass(bar, 5.1, atlas);
  shop.position.set(0, 1.76, 0.18);
  group.add(shop);
  const frame = '#332f29';
  m.box(0, 5.02, 0.04, 5.31, 10.81, 0.17, '#a04d35', 1);
  for (const s of [-1, 1]) {
    const x = 2.58 * s;
    m.box(x, 5.2, 0.17, 0.22, 10.55, 0.18, '#8e432f', 1);
    m.box(x, 1.76, 0.21, 0.156, 3.54, 0.18, frame);
  }
  for (const y of [0.42, 2.273, 2.8, 3.55, 3.78, 10.26]) {
    m.box(0, y, 0.251, 5.349, 0.122, 0.227, frame);
  }
  for (let i = -1; i <= 1; i++) {
    const x = i * 1.65;
    for (const y of [5.26, 8.35]) {
      m.box(x, y, 0.158, 1.16, 1.828, 0.114, frame);
      m.box(x, y, 0.22, 0.955, 1.665, 0.057, '#394854');
      m.box(x, y, 0.249, 0.06, 1.757, 0.082, frame);
      m.box(x, y + 0.378, 0.249, 0.989, 0.067, 0.082, frame);
      m.box(x, y - 0.977, 0.224, 1.32, 0.121, 0.254, frame);
    }
    m.box(x, 1.36, 0.231, 0.063, 2.779, 0.127, frame);
  }
  for (const x of [-1.64, 0, 1.64]) {
    m.disk(x, 3.512, 0.467, 0.144, 0.139, 0.227, frame);
    m.disk(x, 3.393, 0.467, 0.117, 0.127, 0.046, '#ffc980', 12, 2);
  }
  m.box(0, 0.141, 0.15, 5.26, 0.548, 0.238, frame);
  m.paint(new T.BoxGeometry(5.15, 0.058, 1.06).rotateX(0.312).translate(0, 3.823, 0.768), frame);
  m.box(0, 3.539, 1.253, 5.126, 0.213, 0.075, frame);
  m.box(-2.828, 5.072, -0.231, 1.04, 10.45, 0.743, '#a04d35', 1);
  m.box(-2.774, 0.517, 0.089, 0.786, 1.162, 0.24, frame);
  m.box(-2.79, 4.117, 0.144, 0.315, 0.16, 0.135, brass);
  m.box(-2.79, 4.03, 0.206, 0.303, 0.043, 0.144, '#ffb970', 2);
  m.box(0, 10.195, -1.048, 5.369, 0.166, 2.25, frame);
  const shell = new T.Mesh(m.finish(), wall);
  group.add(shell);
  // The cut corner connects this wall with the front on Muntstraat.
  group.rotation.y = -1.916;
  group.position.set(144.13, 0, 191.29);
  return { group, shell, shop };
}

// A folded cloth banner on a short metal arm, like the yellow and red
// saltires along the restaurant street. Both sides are visible on the bend.
function banner(m: Wall, x: number, h: number) {
  m.rod([x, h, 0.105], [x, h + 0.07, 1.54], 0.024, dark);
  m.rod([x, h - 0.51, 0.17], [x, h + 0.01, 0.871], 0.019, dark);
  m.disk(x, h + 0.076, 1.55, 0.047, 0.044, 0.08, brass);
  const p = (u: number, v: number, offset = 0) =>
    new T.Vector3(x + 0.064 * Math.sin(10 * u + v) + offset, h + 0.06 * u - v * 1.32, 0.42 + u * 1.018 + 0.056 * v * v);
  const patch = (u: number, v: number, a: number, b: number, colour: string, d: number) => {
    const g = new T.BufferGeometry().setFromPoints([p(u, v, d), p(a, v, d), p(a, b, d), p(u, b, d)]);
    g.setIndex([0, 1, 2, 2, 3, 0, 2, 1, 0, 0, 3, 2]);
    g.setAttribute('normal', new T.Float32BufferAttribute([1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0], 3));
    m.paint(g, colour);
  };
  for (let i = 0; i < 16; i++) {
    const u = i / 16,
      a = (i + 1) / 16;
    patch(u, 0, a, 1, '#e9b848', 0);
    for (const d of [-0.006, 0.006]) {
      patch(u, Math.max(0, u - 0.04), a, Math.min(1, a + 0.04), '#a8322b', d);
      patch(u, Math.max(0, 1 - a - 0.04), a, Math.min(1, 1 - u + 0.04), '#a8322b', d);
    }
  }
}

function glass(room: Restaurant, width: number, atlas?: HTMLImageElement) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(Math.min(1536, width * 137));
  canvas.height = 448;
  const c = canvas.getContext('2d')!;
  const bays = Math.ceil(width / 4.15);
  c.fillStyle = room.paint;
  c.fillRect(0, 0, canvas.width, 448);
  for (let i = 0; i < bays; i++) {
    c.save();
    c.translate((i * canvas.width) / bays, 0);
    c.scale(canvas.width / bays / 768, 1);
    paintWindow(c, i % 2 ? 'pub' : 'restaurant', Math.floor(room.x) + i, atlas);
    c.restore();
  }
  c.fillStyle = light(room.paint) ? dark : paper;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = 'italic bold 55px Georgia';
  c.fillText(room.name, canvas.width / 2, 47, canvas.width * 0.9);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return new T.Mesh(new T.PlaneGeometry(width, 3.54), windowFinish(texture));
}

// The four glass panels look into one room. Crop the same canvas to each
// opening, leaving the sandstone piers and the doorway to the Blender mesh.
export function mykeneFront(
  room: Restaurant,
  index: number,
  wall: T.Material,
  ink: T.Material,
  trim: T.Mesh,
  atlas?: HTMLImageElement,
) {
  const group = new T.Group();
  const model = streetModel();
  const width = room.width - 0.045;
  model.box(0, 3.69, 0.022, width, 8.19, 0.154, '#b7775b', 1);
  // Flashing reaches the roof behind the centre of the cornice.
  model.box(0, 7.79, -0.934, width, 0.158, 2.19, '#6d5952');
  const shell = new T.Mesh(model.finish(), wall);
  shell.name = 'Muntstraat · Mykene';
  const window = glass(room, width, atlas);
  const panes = mykeneWindows.map((x) => {
    const pane = new T.PlaneGeometry(1.24, 2.5).translate(x, 2.09, 0.175);
    const uv = pane.attributes.uv;
    for (let k = 0; k < uv.count; k++) {
      uv.setXY(k, 0.5 + pane.attributes.position.getX(k) / width, 0.08 + 0.692 * uv.getY(k));
    }
    return pane;
  });
  const joined = mergeGeometries(panes)!;
  window.geometry.copy(joined);
  joined.dispose();
  for (const g of panes) g.dispose();
  const sheets: T.BufferGeometry[] = [];
  for (const x of [-3.982, 1.031]) {
    label(sheets, x, 1.618, 0.298, 0, 0.557, 0.876, (index % 13) * 152, 1016 + Math.floor(index / 13) * 248, 152, 248);
  }
  const print = new T.Mesh(mergeGeometries(sheets)!, ink);
  sheets.forEach((g) => g.dispose());
  group.add(shell, trim, window, print);
  return { shell, group, window, print };
}

export function restaurantFront(
  room: Restaurant,
  index: number,
  wall: T.Material,
  ink: T.Material,
  stamp: (x: number, y: number, width: number) => void,
  atlas?: HTMLImageElement,
) {
  const m = streetModel(),
    group = new T.Group();
  const { name, paint, canvas } = room;
  const w = room.width - 0.046,
    tall = 3.54 + room.floorCount * 2.85,
    left = -w / 2;
  const sheets: T.BufferGeometry[] = [];
  const gate = ['Quo Vadis', 'Troubadour'].includes(name);
  const brick = gate || room.side === 1 || index % 3 === 0;
  const brickTone = ['#9d573c', '#945041', '#af6240', '#8c4940'][index % 4];
  m.box(
    0,
    tall / 2 - 0.155,
    0.064,
    w,
    tall + 0.31,
    0.165,
    brick ? brickTone : ['#ede1cf', '#cbb9a7', '#e7d8b8'][index % 3],
    brick ? 1 : 0,
  );
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.094);
    m.box(x, tall / 2, 0.153, 0.18, tall, 0.061, stone);
    m.disk(x - s * 0.074, tall * 0.5, 0.252, 0.04, 0.04, tall, '#716c5e');
  }
  const bays = Math.max(2, Math.round(w / 2.132)),
    spacing = w / bays;
  for (let row = 0; row < room.floorCount; row++) {
    const y = 5 + row * 2.85;
    for (let col = 0; col < bays; col++) stamp(left + spacing * (col + 0.5), y, Math.min(1.05, spacing * 0.52));
    for (const dy of [-1.12, 0.97]) m.box(0, y + dy, 0.164, w, 0.075, 0.061, stone);
  }
  m.box(0, tall, 0.122, w + 0.025, 0.237, 0.41, cream);
  m.box(0, tall + 0.105, 0.181, w + 0.067, 0.111, 0.52, dark);
  const skip = gate ? (name === 'Quo Vadis' ? 2.54 : 1.99) : 0;
  if (gate) portal(m, left + skip * 0.5, skip - 0.645);
  const joinery = gate ? stone : paint;
  const width = w - skip - 0.448,
    mid = skip * 0.5;
  const window = glass(room, width, atlas);
  window.position.set(mid, 1.761, 0.215);
  group.add(window);
  const n = Math.max(2, Math.round(width / 1.26)),
    step = width / n;
  for (let j = 0; j <= n; j++) {
    const x = mid + step * (j - n * 0.5);
    m.box(x, 1.394, 0.235, 0.114, 2.833, 0.146, joinery);
    m.box(x, 1.39, 0.319, 0.048, 2.77, 0.04, gate ? paint : joinery);
    if (j === 1) m.box(x - 0.126, 1.119, 0.32, 0.025, 0.365, 0.039, brass);
  }
  const sill = name === 'Kreta' ? 0.89 : 0.52;
  m.box(mid + step * 0.5, sill * 0.5 - 0.132, 0.237, width - step, sill + 0.277, 0.125, gate ? stone : paint);
  m.box(mid + step * 0.5, sill, 0.298, width - step + 0.13, 0.071, 0.232, cream);
  m.box(mid, 2.34, 0.271, width, 0.092, 0.127, joinery);
  m.box(mid, 2.821, 0.29, width + 0.14, 0.119, 0.201, joinery);
  m.box(mid, 3.512, 0.237, width + 0.219, 0.141, 0.227, cream);
  // A taut pitched canvas with slim metal rails, folded arms and a printed hem.
  const extent = (room.x > 169 ? 1.67 : 2.05) + (index % 3) * 0.093;
  const dy = 0.541 + (index % 4) * 0.069;
  const valance = 3.41 - dy;
  const span = width + 0.17;
  m.paint(
    new T.BoxGeometry(span, 0.046, Math.hypot(extent, dy))
      .rotateX(Math.atan2(dy, extent))
      .translate(mid, 3.41 - dy * 0.5, 0.29 + extent * 0.5),
    canvas,
  );
  const hem = extent + 0.295;
  m.box(mid, valance - 0.122, hem, span, 0.26, 0.043, canvas);
  for (const y of [valance - 0.25, valance + 0.014])
    m.box(mid, y, hem + 0.023, span, 0.019, 0.016, light(canvas) ? stone : cream);
  label(
    sheets,
    mid,
    valance - 0.12,
    hem + 0.025,
    0,
    Math.min(span - 0.04, 5.3),
    0.232,
    (index % 2) * 1024,
    Math.floor(index / 2) * 74,
    1024,
    74,
  );
  for (const s of [-1, 1]) {
    const x = mid + s * (span * 0.5 - 0.12);
    m.rod([x, 3.35, 0.265], [x, valance - 0.065, hem], 0.025, dark);
    m.rod([x, 2.633, 0.271], [x, valance + 0.123, hem - 0.612], 0.023, dark);
    m.rod([x, 2.85, 0.29], [x, 2.683, 0.69], 0.033, dark);
    m.disk(x, 2.651, 0.699, 0.079, 0.157, 0.16, dark);
    m.disk(x, 2.553, 0.699, 0.107, 0.079, 0.073, '#ffe2a6', 10, 2);
  }
  const boardX = mid + width * 0.5 - 0.282;
  m.box(boardX, 1.547, 0.351, 0.54, 0.79, 0.087, '#885938');
  label(
    sheets,
    boardX,
    1.547,
    0.397,
    0,
    0.49,
    0.729,
    (index % 13) * 152,
    1016 + Math.floor(index / 13) * 248,
    152,
    248,
  );
  if (room.sign) {
    const x = left + 0.402,
      dy = room.sign.length > 7 ? 2.36 : 1.94;
    const h = 3.92 + dy / 2;
    for (const y of [3.991, 3.86 + dy]) m.rod([x, y, 0.11], [x, y, 1.005], 0.032, dark);
    m.box(x, h, 0.745, 0.112, dy, 0.515, brass);
    for (const s of [-1, 1])
      label(sheets, x + s * 0.058, h, 0.745, (s * Math.PI) / 2, 0.464, dy - 0.064, index * 78, 1536, 78, 512);
  }
  if (['Dulci', 'Quo Vadis', 'De Libertad', 'De Kansel', 'La Favola', 'Kreta', 'Sips'].includes(name)) {
    banner(m, w * 0.5 - 0.42, 5.81 + (index % 3) * 0.267);
  }
  if (name === 'Wabi Sabi') {
    for (let i = -1; i <= 1; i++) {
      const x = w * 0.292 * i;
      m.box(x, 4.007, 0.414, 2.154, 0.159, 0.759, stone);
      for (const y of [4.144, 4.929]) m.box(x, y, 0.769, 2.09, 0.033, 0.039, dark);
      for (let j = -7; j <= 7; j++) m.rod([x + j * 0.141, 4.08, 0.76], [x + j * 0.141, 4.914, 0.76], 0.012, dark);
    }
  }
  const shell = new T.Mesh(m.finish(), wall);
  shell.name = 'Muntstraat · ' + name;
  const print = new T.Mesh(mergeGeometries(sheets)!, ink);
  sheets.forEach((g) => g.dispose());
  group.add(shell, print);
  return { shell, group, window, print };
}
