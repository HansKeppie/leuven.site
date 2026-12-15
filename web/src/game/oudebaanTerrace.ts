import * as T from 'three';
import { garageWidth, type CentreHome } from '../../../shared/korbeekHomes.ts';
import details from '../engine/korbeekDetails.json' with { type: 'json' };
import { paintedSign, lettering } from './mechelsestraatSignArt.ts';
import { streetModel } from './streetModel.ts';

const stone = '#999c99',
  metal = '#b7b9b4',
  coal = '#303334';
type Model = ReturnType<typeof streetModel>;

// Keep the Blender colours in the same draw call as the masonry. Split
// normals at creases, including the mitred lid on the letterbox.
function detail(shell: Model, model: keyof typeof details, x: number, y: number, z: number) {
  const mesh = details[model];
  const colours = new Map<string, number[]>();
  for (const index of mesh.indices) {
    const [u, v, w, r, g, b] = mesh.vertices[index];
    const colour = '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
    if (!colours.has(colour)) colours.set(colour, []);
    colours.get(colour)!.push(x + u, y + v, z + w);
  }
  for (const [colour, points] of colours) {
    const part = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(points, 3));
    part.computeVertexNormals();
    shell.paint(part, colour);
  }
}

// The three stepped entrances on the pavement and the paired houses
// across the road have no common bay rhythm with the detached houses.
export function terraceFront(home: CentreHome) {
  const { number: n, x, z, base, angle, width: w, eaves: h, peak, depth } = home;
  const shell = streetModel(),
    glass = streetModel();
  const { box, rod } = shell;
  const half = w / 2;
  const opposite = n === 27 || n === 29;
  const brick = n === 24 ? '#b35b3d' : n === 26 ? '#c4532d' : n === 22 ? '#8a4632' : '#887566';
  const frame = n === 24 ? '#284238' : n === 26 ? '#717675' : coal;
  const door = (4100 + home.door - x) / Math.cos(angle);
  const bell = door + (n === 24 ? 0.737 : 0.78);
  const eave = h - (n === 24 ? 0.145 : 0);
  box(0, h / 2 - 0.16, 0.014, w, h + 0.32, 0.108, brick, 1);
  box(0, eave - 0.07, 0.182, w, 0.16, 0.41, coal);
  rod([-half, eave - 0.012, 0.369], [half, eave - 0.012, 0.369], 0.069, '#252629', 9);
  const pipe = (half - 0.094) * (n === 26 || n === 27 ? -1 : 1);
  rod([pipe, -0.07, 0.221], [pipe, eave - 0.316, 0.221], 0.048, coal, 8);
  rod([pipe, eave - 0.316, 0.221], [pipe, eave - 0.065, 0.361], 0.05, coal, 8);
  for (const y of [0.51, 2.38, 4.35]) box(pipe, y, 0.221, 0.112, 0.043, 0.115, metal);

  function pane(u: number, bottom: number, width: number, height: number, count: number, blind = false) {
    const y = bottom + height / 2,
      face = opposite ? 0 : 0.139;
    box(u, y, face + 0.094, width + 0.044, height + 0.044, 0.071, '#352f29');
    box(u, y, face + 0.128, width, height, 0.052, frame);
    const step = (width - 0.077) / count;
    for (let i = 0; i < count; i++) {
      const centre = u + (i - (count - 1) / 2) * step;
      glass.box(centre, y, face + 0.166, step - 0.062, height - 0.14, 0.017, i % 2 ? '#3e4e53' : '#35444c');
      if (n === 26 && bottom < 2)
        for (const side of [-1, 1]) {
          for (let l = 0; l < 3; l++)
            box(
              centre + side * (step / 2 - 0.089 - l * 0.051),
              y,
              face + 0.179,
              0.053,
              height - 0.157,
              0.012,
              l % 2 ? '#b7b09c' : '#d7cdb6',
            );
        }
    }
    if (blind) {
      box(u, y, face + 0.184, width - 0.096, height - 0.11, 0.037, '#d7d4ca');
      for (let j = 0.1; j < height - 0.06; j += 0.058)
        box(u, bottom + j, face + 0.205, width - 0.108, 0.009, 0.009, '#999a91');
    }
    box(u, bottom - 0.052, face + 0.211, width + 0.138, 0.104, 0.312, stone);
  }
  function lintel(u: number, top: number, width: number) {
    if (n === 22) return;
    const span = width + 0.124,
      count = Math.round(span / 0.089);
    box(u, top + 0.157, 0.18, span, 0.297, 0.047, '#c7af91');
    for (let k = 0; k < count; k++) {
      box(
        u + span * ((k + 0.5) / count - 0.5),
        top + 0.157,
        0.207,
        span / count - 0.009,
        0.286,
        0.031,
        k % 3 ? '#ac482e' : '#993e28',
      );
    }
    if (n === 24)
      for (const side of [-1, 0, 1])
        box(u + side * (span / 2 - 0.087), top + 0.151, 0.221, 0.177, 0.313, 0.056, '#c3bca9');
  }

  if (opposite) {
    box(0, 0.086, 0.091, w, 0.41, 0.091, '#666664');
    const span = w - 1.26;
    pane(0, 4.16, span, 0.847, 7);
    if (n === 27) {
      pane(-0.58, 1.08, span - 1.16, 0.896, 6);
      for (let i = -2; i <= 2; i++) detail(shell, 'lilacFlowers', i * 1.42 - 0.58, 1.08, 0.258);
    } else {
      box(1.33, 1.226, 0.104, 5.49, 2.542, 0.112, '#242527');
      for (let i = 0; i < 5; i++) box(1.33, 0.244 + i * 0.49, 0.176, 5.37, 0.479, 0.054, '#454648');
      pane(-3.04, 1.54, 2.34, 0.617, 2);
    }
    shell.disk(1.16, peak + 0.116, -depth / 2, 0.132, 0.132, 1.056, coal);
    shell.disk(1.16, peak + 0.646, -depth / 2, 0.192, 0.192, 0.063, coal);
  } else {
    const plinth = n === 22 ? 0.846 : 0.584;
    const picture = n === 24 ? -1.026 : n === 26 ? 1.066 : 0.913;
    const span = n === 24 ? 2.632 : n === 26 ? 2.963 : 2.315;
    // The returns either side of the door stand proud of the recessed glass.
    const opening = 1.148;
    for (const side of [-1, 1]) {
      const edge = door + (side * opening) / 2,
        width = half - side * edge;
      box((edge + side * half) / 2, 1.374, 0.137, width, 3.25, 0.148, brick, 1);
      box((edge + side * half) / 2, plinth / 2 - 0.126, 0.193, width, plinth + 0.252, 0.082, '#858580');
    }
    box(0, (h + 3) / 2, 0.137, w, h - 3, 0.148, brick, 1);
    // Bring the masonry reveals over the outer edge of the glass, leaving
    // a dark inset between each frame and its surround.
    pane(picture, 1.014, span, 1.941, n === 24 ? 1 : n === 26 ? 3 : 2);
    pane(picture, 3.907, span, 1.656, n === 26 ? 3 : 2, n === 26);
    for (const [y, height] of [
      [1.014, 1.941],
      [3.907, 1.656],
    ]) {
      lintel(picture, y + height, span);
    }
    if (n === 24) {
      box(picture, 1.149, 0.318, span - 0.09, 0.147, 0.059, frame);
      for (const s of [-1, 1]) detail(shell, 'whiteFlowers', picture + s * 0.697, 1.019, 0.385);
      detail(shell, 'letterbox', bell, 1.229, 0.283);
      detail(shell, 'pineGarage', half + garageWidth / 2, 0, 0.068);
    } else {
      const mail = n === 26 ? door - 0.879 : bell;
      box(mail, 1.281, 0.289, 0.409, 0.437, 0.149, n === 26 ? '#2b2c2d' : '#858783');
      box(mail, 1.397, 0.371, 0.342, 0.034, 0.016, coal);
    }
    box(picture, 0.289, 0.238, 0.521, 0.177, 0.027, '#2b2b29');
    for (let i = -2; i <= 2; i++) box(picture + i * 0.091, 0.289, 0.26, 0.018, 0.173, 0.016, '#696967');
    if (n === 22) {
      box(door, 4.126, 0.223, opening, 2.88, 0.086, coal);
      glass.box(door, 4.168, 0.275, 0.988, 2.61, 0.028, '#46525a');
    } else {
      pane(door, 3.907, opening, 1.656, 1);
      lintel(door, 5.563, opening);
      lintel(door, 2.955, opening);
    }
    box(door, 1.712, 0.092, opening, 2.574, 0.039, frame);
    const panels = n === 26 ? 3 : 4;
    for (let i = 0; i < panels; i++)
      box(
        door,
        0.514 + ((i + 0.5) * 2.035) / panels,
        0.123,
        0.917,
        2.035 / panels - 0.047,
        0.022,
        i % 2 ? '#939f9e' : '#a3afad',
      );
    glass.box(door, 2.766, 0.132, 0.969, 0.328, 0.017, '#45545a');
    const pull = door + (n === 26 ? 0.411 : -0.411);
    rod([pull, 0.867, 0.216], [pull, 1.98, 0.216], 0.021, metal, 9);
    for (const y of [0.933, 1.917]) rod([pull, y, 0.104], [pull, y, 0.221], 0.016, metal, 8);
    for (let i = 0; i < 3; i++) {
      const d = 0.876 - i * 0.248;
      box(door, 0.151 * i - 0.024, d / 2, 1.27, 0.303, d, '#838583');
      box(door, 0.151 * i + 0.129, d / 2, 1.291, 0.036, d + 0.016, '#afb0aa');
    }
    if (n !== 22) {
      // Blind gable ends above the side drive and the pine garage.
      const side = n === 26 ? -1 : 1;
      const shape = new T.Shape();
      shape.moveTo(-depth / 2, 0);
      shape.lineTo(depth / 2, 0);
      shape.lineTo(0, peak - h);
      shell.paint(
        new T.ShapeGeometry(shape).rotateY((side * Math.PI) / 2).translate(side * (half + 0.07), h, -depth / 2),
        n === 26 ? '#513b2c' : '#4a5053',
      );
      box(side * (half + 0.016), h * 0.5, -depth / 2, 0.106, h, depth, n === 26 ? brick : '#565a60', n === 26 ? 1 : 0);
      if (n === 26) {
        box(-half - 0.082, h + 0.894, -depth / 2, 0.059, 1.081, 0.333, coal);
        glass.box(-half - 0.082, 1.818, -3.38, 0.05, 1.083, 1.12, '#405465');
        box(half - 0.498, peak - 0.145, -depth / 2, 0.62, 2.094, 0.721, brick, 1);
        box(half - 0.498, peak + 0.912, -depth / 2, 0.746, 0.104, 0.831, stone);
      } else {
        const rise = peak - h,
          pitch = Math.atan2(rise, depth / 2);
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 2; j++) {
            const t = 0.32 + (j * 1.691) / Math.hypot(rise, depth / 2);
            for (const [width, length, y, colour] of [
              [1.102, 1.663, 0.103, '#96a5ac'],
              [1.031, 1.572, 0.151, '#2d405b'],
            ] as const)
              shell.paint(
                new T.BoxGeometry(width, 0.046, length)
                  .rotateX(pitch)
                  .translate((i - 1.5) * 1.12, h + t * rise + y, -depth * 0.5 * t),
                colour,
              );
          }
      }
    }
  }
  function signs() {
    if (opposite) return [];
    const plate = paintedSign(0.19, 0.19, (c) => {
      if (n === 24) {
        c.fillStyle = '#efe9d2';
        c.beginPath();
        c.arc(0, 0, 0.094, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = '#565049';
        c.lineWidth = 0.004;
        c.stroke();
      }
      lettering(c, String(n), 'bold @ Arial', 0.111, n === 24 ? '#2c302e' : '#efe9d2', 0.154, 0, 0.006);
    });
    plate.position.set(bell, 1.708, 0.232);
    return [plate];
  }
  return { number: n, body: shell.finish(), glass: glass.finish(), bell, signs, x, z, base, angle };
}
