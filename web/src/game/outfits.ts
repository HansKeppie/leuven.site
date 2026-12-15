import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { streetModel } from './streetModel.ts';
import { receiveStreetSun } from './streetLighting.ts';

const swatches = ['#933c29', '#ece1b7', '#405348', '#202f48', '#bb8862', '#e1b641'];
const designs = new Map<string, T.Mesh>();
const material = new T.MeshStandardMaterial({ vertexColors: true });

/** Accessories are authored in metres on the standing pose, then attached
 * to the animated bones. Only the transform varies per pedestrian. */
export function outfit(figure: T.Object3D, seed: number, size: number, broad = false) {
  function fit(kind: 'bag' | 'cap' | 'hair', colour: string) {
    const key = kind + colour;
    if (!designs.has(key)) {
      const m = streetModel();
      function cushion(x: number, y: number, z: number, w: number, h: number, d: number, r: number, c: string) {
        const g = new RoundedBoxGeometry(w, h, d, 2, r);
        m.paint(g.translate(x, y, z), c);
      }
      function oval(x: number, y: number, z: number, w: number, h: number, d: number, c: string) {
        m.paint(new T.SphereGeometry(1, 16, 12).scale(w, h, d).translate(x, y, z), c);
      }
      if (kind === 'bag') {
        const leather = '#ae643b';
        cushion(0, 1.228, -0.191, 0.335, 0.442, 0.222, 0.067, colour);
        cushion(0, 1.081, -0.195, 0.336, 0.146, 0.224, 0.042, leather);
        cushion(0, 1.177, -0.301, 0.279, 0.145, 0.076, 0.031, colour);
        cushion(0, 1.239, -0.336, 0.256, 0.013, 0.012, 0.005, '#e1c690');
        cushion(0, 1.366, -0.303, 0.082, 0.054, 0.013, 0.005, leather);
        for (const s of [-1, 1]) {
          const x = s * 0.127;
          m.rod([x, 1.36, -0.22], [x, 1.486, -0.072], 0.028, colour);
          m.rod([x, 1.486, -0.072], [x, 1.466, 0.063], 0.027, colour);
          m.rod([x, 1.466, 0.063], [x, 1.333, 0.128], 0.025, colour);
          // Close the bend where the strap turns down over the raincoat.
          m.paint(new T.SphereGeometry(0.025, 8, 6).translate(x, 1.333, 0.128), colour);
          m.rod([x, 1.333, 0.128], [s * 0.159, 1.074, 0.039], 0.025, colour);
          m.rod([s * 0.159, 1.074, 0.039], [s * 0.141, 1.04, -0.234], 0.021, colour);
        }
      } else if (kind === 'cap') {
        oval(0, 1.739, 0.025, 0.113, 0.09, 0.133, colour);
        oval(0, 1.716, 0.121, 0.113, 0.015, 0.106, colour);
        oval(0, 1.824, 0.019, 0.016, 0.012, 0.016, colour);
      } else {
        oval(0, 1.735, -0.014, 0.116, 0.094, 0.132, colour);
        oval(0, 1.64, -0.069, 0.128, 0.16, 0.098, colour);
        for (const s of [-1, 1]) oval(s * 0.094, 1.628, 0.009, 0.033, 0.148, 0.072, colour);
        for (let i = 0; i < 5; i++)
          oval(0.01 * Math.sin(i), 1.625 - i * 0.05, -0.149 - 0.018 * i, 0.048, 0.077, 0.045, colour);
        m.disk(0, 1.58, -0.16, 0.058, 0.056, 0.024, '#b67839', 14);
      }
      const source = new T.Mesh(m.finish(), material);
      receiveStreetSun(source, true);
      designs.set(key, source);
    }
    const model = designs.get(key)!.clone();
    model.name = kind;
    model.scale.setScalar(size);
    if (broad && kind === 'bag') model.scale.set(1.18 * size, size, 1.28 * size);
    const bone = figure.getObjectByName(kind === 'bag' ? 'torso' : 'head');
    bone?.attach(model);
    return model;
  }
  if (seed % 7 === 1 || seed % 7 === 4) fit('hair', seed % 2 ? '#592e20' : '#32221b');
  else if (seed % 5 === 2) fit('cap', swatches[Math.floor(seed / 5) % 6]);
  if (seed % 4 === 3 || seed % 5 === 0) return fit('bag', swatches[seed % 6]);
}
