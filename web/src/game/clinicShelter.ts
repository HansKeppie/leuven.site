import * as T from 'three';
import { clinicRoof, clinicSeats, platformPoint } from '../../../shared/gasthuisberg.ts';
import { streetModel } from './streetModel.ts';

// Follow the longitudinal grade of this platform without leaning the posts.
// Open ends give the path and the wheelchair space to clear the bench fronts.
function grade(g: T.BufferGeometry) {
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) pos.setY(i, pos.getY(i) - 0.045 * pos.getX(i));
  g.computeVertexNormals();
  return g;
}

export function clinicShelter() {
  const m = streetModel(),
    strips = streetModel();
  const lights = [];
  const steel = '#30373b',
    edge = '#a4a8a0',
    timber = ['#985334', '#793e2a', '#bc7140'];
  const len = 2 * clinicRoof.half;
  m.box(0, 3.21, 0, len + 0.27, 0.15, clinicRoof.width, '#606971');
  m.box(0, 3.09, 0, len + 0.26, 0.11, clinicRoof.width - 0.18, '#d7d4ca');
  for (const z of [-1.97, 1.97]) {
    // A dark backing sits just under the boards. Tag both sides of
    // the gaps so neighbouring samples resolve to the same coverage.
    m.box(0, 3.122, Math.sign(z) * 2.004, len + 0.278, 0.366, 0.006, '#3a251d', 1);
    for (let i = 0; i < 4; i++) m.box(0, 2.978 + i * 0.096, z, len + 0.28, 0.08, 0.105, timber[i % 3], 1);
  }
  m.box(0, 0.27, -1.72, len, 0.8, 0.165, '#a8a797');
  m.box(0, 0.68, -1.72, len, 0.047, 0.21, edge);
  for (let i = 0; i < 6; i++) m.box(0, 2.19 + i * 0.142, -1.76, len, 0.092, 0.105, timber[i % 3]);
  for (let i = -15; i <= 15; i += 5) {
    m.box(i, 1.43, -1.72, 0.181, 3.36, 0.215, steel);
    m.box(i, 2.96, 0, 0.178, 0.184, 3.94, steel);
    m.box(i, 2.64, -1.61, 0.18, 0.64, 0.121, steel);
    if (i === 15) continue;
    lights.push(platformPoint(i + 2.5, 0.2));
    strips.box(i + 2.5, 3.023, 0.2, 3.91, 0.039, 0.126, '#fff9de');
    m.rod([i + 0.065, 1.32, -1.68], [i + 4.935, 1.32, -1.68], 0.027, '#afb7b4', 12, -3);
  }
  for (const x of clinicSeats) {
    for (const a of [-1.25, 1.25]) {
      m.box(x + a, 0.16, -1.34, 0.075, 0.65, 0.3, steel);
      m.box(x + a, 0.655, -1.53, 0.083, 0.46, 0.075, steel);
    }
    for (let i = 0; i < 4; i++) m.box(x, 0.533, -1.51 + i * 0.121, 3.12, 0.083, 0.102, timber[(i + 2) % 3]);
    for (let i = 0; i < 3; i++) m.box(x, 0.651 + i * 0.11, -1.55, 3.12, 0.091, 0.073, timber[i]);
  }
  // Opposite faces of the suspended panel share one departure print.
  const boards = [];
  for (const x of [-7.5, 7.5]) {
    for (const offset of [-0.6, 0.6]) m.box(x, 2.87, 0.12 + offset, 0.047, 0.34, 0.047, steel);
    m.box(x, 2.482, 0.12, 0.143, 0.545, 2.085, steel);
    for (const side of [-1, 1])
      boards.push(new T.PlaneGeometry(2, 0.5).rotateY((side * Math.PI) / 2).translate(x + side * 0.078, 2.482, 0.12));
  }
  const glass = new T.PlaneGeometry(len, 1.59).translate(0, 1.49, -1.72);
  return {
    frame: grade(m.finish()),
    glass: grade(glass),
    boards: boards.map(grade),
    strips: grade(strips.finish()),
    lights,
  };
}
