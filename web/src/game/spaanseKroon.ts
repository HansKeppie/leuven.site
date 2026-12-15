import * as T from 'three';
import { apotheek, capRadius, pharmacySlope } from '../../../shared/spaanseKroon.ts';
import { streetModel } from './streetModel.ts';
import { paintedSign, lettering } from './mechelsestraatSignArt.ts';

const white = '#edece2',
  dark = '#343331',
  stone = '#aaa89b',
  zinc = '#746e63',
  brick = '#864231';
const type = 'bold @ Arial';

function doorSign() {
  const sign = paintedSign(
    0.719,
    1.416,
    (c) => {
      // Green vinyl on the door glass. Keep the pharmacy's opening times
      // and dated notices as line work so the game gives no visiting advice.
      const green = '#78db54';
      lettering(c, 'APOTHEEK', type, 0.068, green, 0.585, 0, -0.624);
      lettering(c, 'SPAANSE KROON', type, 0.068, green, 0.672, 0, -0.539);
      c.fillStyle = green;
      c.beginPath();
      c.moveTo(0.144, -0.464);
      c.bezierCurveTo(0.332, -0.463, 0.298, -0.318, 0.165, -0.384);
      c.bezierCurveTo(0.282, -0.419, 0.08, -0.462, 0.1, -0.369);
      c.bezierCurveTo(0.121, -0.308, 0.336, -0.299, 0.198, -0.241);
      c.bezierCurveTo(0.105, -0.206, 0.032, -0.108, 0.215, -0.085);
      c.bezierCurveTo(-0.055, -0.047, 0.062, -0.236, 0.185, -0.275);
      c.bezierCurveTo(-0.052, -0.312, 0.013, -0.471, 0.144, -0.464);
      c.fill();
      c.fillRect(-0.303, -0.393, 0.23, 0.015);
      c.fillRect(-0.303, -0.145, 0.23, 0.014);
      for (let i = 0; i < 8; i++) {
        c.fillStyle = '#eeeeeb';
        c.fillRect(-0.315, -0.36 + i * 0.04, 0.238 - (i % 3) * 0.033, 0.01);
      }
      for (const [x, y, w, h] of [
        [-0.27, 0.018, 0.247, 0.322],
        [0.034, 0.018, 0.294, 0.265],
        [-0.302, 0.342, 0.315, 0.309],
      ]) {
        c.fillStyle = '#e7e4dc';
        c.fillRect(x, y, w, h);
        c.fillStyle = '#b46655';
        c.fillRect(x + 0.02, y + 0.019, w - 0.04, 0.032);
        c.fillStyle = '#706b62';
        for (let j = 0; j < 6; j++) c.fillRect(x + 0.024, y + 0.072 + j * 0.028, w - 0.061 - (j % 2) * 0.034, 0.006);
      }
    },
    768,
  );
  sign.position.set(0, 1.187, 0.187);
  sign.name = 'Apotheek Spaanse Kroon · door lettering';
  const notice = paintedSign(
    0.204,
    0.263,
    (c) => {
      c.fillStyle = white;
      c.fillRect(-0.102, -0.132, 0.204, 0.264);
      lettering(c, '403', type, 0.068, dark, 0.172);
    },
    190,
  );
  notice.position.set(-0.773, 1.531, 0.321);
  return [sign, notice];
}

function entrance() {
  const face = apotheek.entrance,
    wall = streetModel(),
    glass = streetModel();
  const { box, rod } = wall;
  box(0, 2.14, 0.015, face.width, 4.76, 0.112, brick, 1);
  box(0, 1.106, 0.091, 1.154, 2.247, 0.128, white);
  box(0, 2.184, 0.174, 1.151, 0.072, 0.062, stone);
  box(0, 1.189, 0.137, 0.802, 1.518, 0.055, zinc);
  glass.box(0, 1.189, 0.159, 0.732, 1.447, 0.042, '#4e4844');
  box(0, 0.234, 0.156, 1.084, 0.013, 0.013, stone);
  for (const s of [-1, 1]) {
    const x = s * 0.775;
    box(x, 1.081, 0.132, 0.409, 2.253, 0.144, zinc);
    box(x, 0.183, 0.16, 0.479, 0.568, 0.287, stone);
    for (let i = 0; i < 4; i++) box(x, 0.678 + 0.408 * i, 0.181, 0.445, 0.391, 0.266, i % 2 ? stone : '#a19f93');
    rod([0, 2.706, 0.273], [s * 0.686, 2.536, 0.273], 0.011, zinc);
    wall.disk(s * 0.991, 0.082, 0.226, 0.183, 0.134, 0.37, '#665d4d');
    for (let i = 0; i < 7; i++) {
      const theta = i * 2.39;
      wall.paint(
        new T.IcosahedronGeometry(0.157, 0)
          .scale(0.85, 1.63, 0.88)
          .translate(s * 0.991 + 0.096 * Math.cos(theta), 0.338 + 0.038 * (i % 3), 0.207 + 0.11 * Math.sin(theta)),
        ['#48582b', '#526832', '#6c7937'][i % 3],
      );
    }
  }
  box(0, 2.355, 0.118, 1.996, 0.364, 0.302, '#99988c');
  box(0, 2.693, 0.103, 1.957, 0.343, 0.285, stone);
  box(0, 2.92, 0.17, 2.063, 0.127, 0.393, '#89897e');
  box(0, 3.98, 0.166, 2.064, 0.141, 0.477, white);
  box(0, 4.263, 0.113, 2.096, 0.478, 0.354, zinc);
  box(0, 0.011, 0.136, 1.168, 0.053, 0.364, stone);
  wall.paint(new T.SphereGeometry(1, 10, 7).scale(0.061, 0.098, 0.044).translate(-0.433, 1.219, 0.174), dark);
  rod([-0.453, 0.952, 0.151], [-0.453, 0.952, 0.202], 0.026, zinc, 9);
  return { ...face, number: 403, body: wall.finish(), glass: glass.finish(), signs: doorSign };
}

function windows(avenue: boolean) {
  const face = avenue ? apotheek.avenue : apotheek.side;
  const w = face.width;
  const wall = streetModel(),
    glass = streetModel();
  const { box, rod } = wall;
  box(0, 2.007, 0.015, w, 4.986, 0.124, brick, 1);
  box(0, 0.026, 0.076, w, 0.844, 0.129, '#787269');
  box(0, 0.484, 0.107, w, 0.079, 0.157, stone);
  box(0, 4.273, 0.069, w, 0.443, 0.335, zinc);
  box(0, 4.061, 0.12, w, 0.164, 0.49, white);
  const pipe = (avenue ? 1 : -1) * (w / 2 - 0.304);
  rod([pipe, 0.01, 0.139], [pipe, 3.717, 0.139], 0.054, '#514c40', 9);
  rod([pipe, 3.717, 0.139], [pipe, 4.191, 0.298], 0.049, zinc, 9);
  for (const y of [0.387, 1.759, 3.43]) box(pipe, y, 0.132, 0.162, 0.065, 0.18, zinc);
  for (const x of avenue ? [-6.086, -3.387, -0.65, 2.14, 5.295] : [-6.77, -3.636, -0.47, 2.59, 5.7, 7.674]) {
    const width = Math.abs(x) > 7 ? 1.13 : 1.591;
    const h = 2.073,
      y = 2.047;
    box(x, y, 0.111, width + 0.183, h + 0.168, 0.122, '#494440');
    glass.box(x, y, 0.159, width, h, 0.043, '#354f5d');
    for (const s of [-1, 1]) {
      box(x + (s * width) / 2, y, 0.176, 0.096, h + 0.097, 0.074, white);
      box(x, y + (s * h) / 2, 0.176, width + 0.079, 0.096, 0.083, white);
    }
    box(x, y, 0.191, 0.062, h, 0.053, white);
    box(x, y + 0.552, 0.197, width, 0.06, 0.058, white);
    box(x, 0.909, 0.151, width + 0.264, 0.131, 0.243, stone);
    box(x, 3.226, 0.075, width + 0.21, 0.196, 0.107, stone);
    if ((avenue && x < -3) || (!avenue && x > 5)) {
      // Low shelves seen from outside, clear of the upper transoms.
      for (let i = 0; i < 3; i++) {
        const bottom = 1.094 + i * 0.302;
        box(x, bottom, 0.198, width, 0.049, 0.043, '#8e897b');
        for (let j = 0; j < 10; j++) {
          const height = 0.126 + ((j * 7 + i * 2) % 6) * 0.016;
          const tone = ['#b5b69a', '#dfddc3', '#a9b5b0', '#709495'][(i * 3 + j) % 4];
          box(
            x + ((j - 4.5) * (width - 0.126)) / 10,
            bottom + 0.021 + height / 2,
            0.193,
            width * 0.069,
            height,
            0.016,
            tone,
          );
        }
      }
    } else if (Math.abs(x) < 4) {
      for (let i = 0; i < 12; i++) box(x, 1.089 + 0.069 * i, 0.184, width, 0.045, 0.009, '#d4cbb7');
    }
  }
  if (avenue) roof(wall, glass, w);
  return { ...face, number: 403, body: wall.finish(), glass: glass.finish(), signs: () => [] };
}

// Two courses of slate and five small openings on the street slope. Both
// the slope and the flight surface are measured in metres from the wall.
function roof(wall: ReturnType<typeof streetModel>, glass: ReturnType<typeof streetModel>, w: number) {
  const mid = -0.625,
    span = w + 1.73;
  for (let i = 0; i < 2; i++) {
    const [d, y] = pharmacySlope[i],
      [end, h] = pharmacySlope[i + 1];
    const angle = Math.atan2(h - y, end - d);
    const length = Math.hypot(end - d, h - y);
    function plate(
      x: number,
      t: number,
      offset: number,
      width: number,
      depth: number,
      thick: number,
      ink: string,
      pane = false,
    ) {
      const shape = new T.BoxGeometry(width, thick, depth)
        .translate(0, offset, 0)
        .rotateX(angle)
        .translate(x, y + (h - y) * t, -d - (end - d) * t);
      (pane ? glass : wall).paint(shape, ink);
    }
    plate(mid, 0.5, -0.067, span, length, 0.134, '#505258');
    for (let j = 1; j < 21; j++) plate(mid, j / 21, 0.007, span, 0.039, 0.018, '#676769');
    if (i === 0) {
      for (const x of [-6.25, -3.34, -0.444, 2.49, 5.43]) {
        plate(x, 0.432, 0.076, 0.973, 1.46, 0.136, zinc);
        plate(x, 0.432, 0.151, 0.861, 1.315, 0.04, '#486479', true);
        plate(x, 0.432, 0.179, 0.046, 1.316, 0.027, white);
      }
    }
    for (const x of [mid - span / 2, mid + span / 2]) {
      // Fill the gable up to the exact underside of the pitch.
      const shape = new T.BufferGeometry();
      const p = [x, 4.414, -d, x, y, -d, x, h, -end, x, 4.414, -end];
      shape.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      shape.setIndex(x < 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]);
      shape.computeVertexNormals();
      wall.paint(shape, brick, 1);
      plate(x, 0.5, 0, 0.129, length, 0.219, '#686560');
    }
  }
  const [ridge, rise] = pharmacySlope[1];
  wall.rod([mid - span / 2, rise, -ridge], [mid + span / 2, rise, -ridge], capRadius, zinc, 12);
  wall.rod([mid - span / 2, 4.433, 0.197], [mid + span / 2, 4.433, 0.197], 0.091, '#474743', 8);
  wall.box(mid, 5.428, -9.821, span, 2.145, 0.112, brick, 1);
}

export function spanishCrown() {
  return [entrance(), windows(true), windows(false)];
}
