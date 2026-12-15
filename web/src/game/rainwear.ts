import * as T from 'three';
import { streetModel } from './streetModel.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { runnerWear } from './runnerWear.ts';

const hoods = new Map<number, T.Mesh>();
const shell = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.43 });

// Cross sections of the collar, cheek opening, peak and crown on the
// standing figure. Leave the photographed eyes and mouth unobstructed.
const panels = [
  // height, width radius, forward, depth radius, opening half-angle
  [1.451, 0.114, 0.019, 0.106, 0],
  [1.483, 0.153, 0.012, 0.139, 0],
  [1.518, 0.14, 0.012, 0.151, 0.22],
  [1.572, 0.126, 0.018, 0.157, 0.76],
  [1.678, 0.129, 0.03, 0.174, 0.82],
  [1.715, 0.132, 0.032, 0.18, 0.7],
  [1.751, 0.128, 0.037, 0.184, 0.41],
  [1.768, 0.124, 0.027, 0.161, 0],
  [1.819, 0.096, 0.018, 0.115, 0],
  [1.852, 0.056, 0.019, 0.071, 0],
  [1.858, 0, 0.019, 0, 0],
];

export function rainHood(figure: T.Object3D, size: number, colour: number) {
  if (!hoods.has(colour)) {
    const model = streetModel();
    const cloth = '#' + runnerWear[colour].sleeve.toString(16).padStart(6, '0');
    const points: number[] = [],
      indices: number[] = [];
    const sides = 24;
    const rim: T.Vector3[] = [];
    for (const [row, [y, w, z, d, opening]] of panels.entries()) {
      for (let i = 0; i <= sides; i++) {
        const a = opening + (2 * (Math.PI - opening) * i) / sides;
        const n = points.length / 3,
          prev = n - sides - 1;
        points.push(w * Math.sin(a), y, z + d * Math.cos(a));
        if (row && i) indices.push(prev - 1, prev, n, n, n - 1, prev - 1);
      }
      if (row >= 1 && row <= 7) {
        const first = row * (sides + 1);
        rim.push(new T.Vector3().fromArray(points, first * 3));
        if (opening) rim.unshift(new T.Vector3().fromArray(points, (first + sides) * 3));
      }
    }
    const edge = new T.CatmullRomCurve3(rim, true);
    model.paint(new T.TubeGeometry(edge, 48, 0.006, 6, true), '#e1e6db');
    for (const side of [-1, 1]) {
      model.rod([0.053 * side, 1.526, 0.154], [0.065 * side, 1.462, 0.15], 0.003, '#394749');
      model.disk(0.065 * side, 1.462, 0.15, 0.006, 0.005, 0.017, '#293337', 8);
    }
    const sheet = new T.BufferGeometry();
    sheet.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    sheet.setIndex(indices);
    sheet.computeVertexNormals();
    model.paint(sheet, cloth);
    const source = new T.Mesh(model.finish(), shell);
    source.name = 'Rain hood';
    receiveStreetSun(source, true);
    hoods.set(colour, source);
  }
  const hood = hoods.get(colour)!.clone();
  hood.scale.setScalar(size);
  figure.getObjectByName('head')!.attach(hood);
  hood.visible = false;
  return hood;
}
