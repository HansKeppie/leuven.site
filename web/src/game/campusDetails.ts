import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { campusCrossings, campusPoint } from '../../../shared/gasthuisberg.ts';
import { rackRoof, rackSpacing, residentBikes, slabRise } from './bikeRack.ts';
import { streetModel } from './streetModel.ts';

type Crossing = (typeof campusCrossings)[number];

export function raisedCrossing(at: Crossing) {
  const m = streetModel();
  const stripe = (u: number, d: number, w: number, l: number, y: number, color: string) => {
    const g = new T.PlaneGeometry(w, l, Math.ceil(w * 4), Math.ceil(l * 4));
    m.paint(g.rotateX(-Math.PI / 2).translate(u, y, d), color);
  };
  stripe(0, 0, 7.06, 2 * at.half, 0.006, '#8e7265');
  for (let d = 1 - Math.floor(at.half); d < at.half - 0.8; d++) stripe(0, d, 3.44, 0.505, 0.011, '#f4f3e7');
  for (const side of [-1, 1]) {
    stripe(1.86 * side, 0, 0.065, 2 * at.half - 1.6, 0.01, '#f5e8ce');
    for (let j = -1; j <= 1; j++) {
      const arrow = new T.PlaneGeometry(1.02, 0.92, 8, 2).rotateX(-Math.PI / 2);
      const points = arrow.getAttribute('position');
      for (let k = 0; k < points.count; k++) {
        const tip = 0.5 - (side * points.getX(k)) / 1.02;
        points.setZ(k, j * 1.1 + points.getZ(k) * (1 - 0.97 * tip));
      }
      m.paint(arrow.translate(side * 2.58, 0.011, 0), '#f5e8ce');
    }
    for (let j = -8; j <= 8; j++) stripe(j * 0.17, side * (at.half - 0.54), 0.085, 0.46, 0.014, '#eabd62');
  }
  return m.finish();
}

// Drape both paint and paving over the same floor sampled by the wheels.
// The south end of the crossing bends across two terrain triangles.
export function fitCrossing(mesh: T.InstancedMesh, at: Crossing, floor: (x: number, z: number) => number) {
  const g = mesh.geometry,
    p = g.getAttribute('position');
  const paint = Float32Array.from({ length: p.count }, (_, i) => p.getY(i));
  // A grade tile can finish while this mesh is visible. An unrelated
  // revision elsewhere in the city should not re-upload the crossing.
  const probes = [-3.5, 0, 3.5].flatMap((u) => [-at.half, 0, at.half].map((d) => campusPoint(at, u, d)));
  const samples = new Float64Array(probes.length).fill(NaN);
  let revision = -1;
  return (next: number) => {
    if (!mesh.visible || revision === next) return;
    revision = next;
    let changed = false;
    for (let i = 0; i < probes.length; i++) {
      const { x, z } = probes[i];
      const y = floor(x, z);
      if (samples[i] !== y) changed = true;
      samples[i] = y;
    }
    if (!changed) return;
    const base = samples[4];
    for (let i = 0; i < p.count; i++) {
      const { x, z } = campusPoint(at, p.getX(i), p.getZ(i));
      p.setY(i, floor(x, z) - base + paint[i]);
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
    g.computeBoundingSphere();
    mesh.computeBoundingSphere();
  };
}

const zinc = '#9da6a6',
  steel = '#30373b';
export function wayfinder() {
  const m = streetModel();
  for (const x of [-1.23, 1.23]) {
    m.box(x, 0.57, 0, 0.128, 1.85, 0.181, steel);
    m.box(x, 0.11, 0, 0.232, 0.59, 0.252, zinc);
  }
  m.box(0, 2.127, 0, 3.04, 2.81, 0.247, steel);
  m.box(0, 3.553, 0, 3.16, 0.061, 0.377, zinc);
  for (const x of [-1.5, 1.5]) m.box(x, 2.128, 0, 0.048, 2.806, 0.265, zinc);
  return m.finish();
}

export function signFaces(i: number) {
  const faces = [0, 1].map((side) => {
    const f = new T.PlaneGeometry(2.94, 2.714);
    const uv = f.getAttribute('uv');
    for (let v = 0; v < uv.count; v++) {
      const u = ((i % 2) + uv.getX(v)) * 0.5;
      const t = 1 - (Math.floor(i / 2) + 1 - uv.getY(v)) * 0.5;
      uv.setXY(v, u, t);
    }
    return f.translate(0, 2.128, 0.128).rotateY(side * Math.PI);
  });
  const result = mergeGeometries(faces)!;
  faces.forEach((f) => f.dispose());
  return result;
}

export function bollard() {
  const m = streetModel();
  m.disk(0, 0.01, 0, 0.169, 0.186, 0.134, steel);
  m.disk(0, 0.475, 0, 0.108, 0.122, 0.94, '#196e60');
  for (const y of [0.64, 0.79]) m.disk(0, y, 0, 0.116, 0.119, 0.086, '#fff3d4');
  m.disk(0, 0.946, 0, 0.082, 0.113, 0.055, zinc);
  return m.finish();
}

// A short section of the covered visitor parking, with alternate high and
// low front wheel rests. Leave several racks empty to expose their shape.
export function bikeParking(west: boolean) {
  const m = streetModel();
  const rail = west ? -2 : -1;
  const post = '#d5b779';
  const bikes = residentBikes;
  // Bake the shade against the rear slats and the two small contact
  // patches under each parked bicycle into the slab's vertex colours.
  const slab = new T.BoxGeometry(7.88, 0.23, 2.88, 66, 1, 24).translate(0, -0.071, 0);
  m.paint(slab, '#c7af84');
  const rgb = slab.getAttribute('color'),
    p = slab.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i),
      d = p.getZ(i);
    const edge = Math.max(Math.abs(u) - 2.89, d - 0.28);
    let factor = 0.4 + 0.6 * T.MathUtils.smoothstep(edge, -0.6, 1.08);
    for (const slot of bikes) {
      const offset = (u - slot * rackSpacing) / 0.121,
        wheel = (Math.abs(d) - 0.545) / 0.234;
      factor *= 1 - 0.76 * Math.exp(-offset * offset - wheel * wheel);
    }
    rgb.setXYZ(i, rgb.getX(i) * factor, rgb.getY(i) * factor, rgb.getZ(i) * factor);
  }
  const { half, depth, bottom, thickness } = rackRoof;
  m.box(0, bottom + thickness / 2, 0, half * 2, thickness, depth * 2, '#49362e');
  m.box(0, 2.677, 0, 8.06, 0.08, 3.04, '#5b3324');
  for (let i = 0; i < 5; i++) {
    m.box(0, 2.277 + i * 0.09, 1.449, 7.99, 0.066, 0.094, i % 2 ? '#7b3924' : '#59291f');
  }
  for (const x of [-3.61, 3.61]) {
    for (const z of [-1.1, 0.97]) m.box(x, 1.18, z, 0.19, 2.77, 0.21, post);
    m.box(x, 2.401, 0, 0.19, 0.25, 2.83, post);
  }
  m.box(0, 0.691, -1.16, 7.32, 1.54, 0.12, '#52483b');
  for (let j = 0; j < 21; j++) m.box((j - 10) * 0.35, 1.96, -1.16, 0.037, 1.14, 0.039, steel);
  for (const x of [-1.8, 1.8]) m.box(x, 2.49, 0.33, 2.23, 0.038, 0.119, '#fff6bb');
  m.box(0, 0.137, -0.75, 6.65, 0.115, 0.12, steel);
  for (let i = -5; i <= 5; i++) {
    const x = i * rackSpacing,
      h = i % 2 ? 0.54 : 0.38;
    for (const a of [-0.067, 0.067]) {
      m.rod([x + a, 0.098, -0.2], [x + a, h, -0.7], 0.025, zinc, 10, rail);
      m.rod([x + a, h, -0.7], [x + a, 0.129, -0.85], 0.025, zinc, 10, rail);
    }
    const index = bikes.indexOf(i);
    if (index === -1) continue;
    const tube = ['#cec7bb', '#a04127', '#388883', '#244167', '#b48844'][index];
    for (const z of [-0.556, 0.535]) {
      m.paint(new T.TorusGeometry(0.322, 0.029, 5, 20).rotateY(Math.PI / 2).translate(x, 0.392, z), '#1c2123');
      for (const angle of [0, 1.047, 2.094]) {
        const v = 0.301 * Math.cos(angle),
          w = 0.301 * Math.sin(angle);
        m.rod([x, 0.392 + v, z + w], [x, 0.392 - v, z - w], 0.007, zinc, 3);
      }
    }
    m.rod([x, 0.392, 0.535], [x, 0.36, 0.069], 0.022, tube);
    m.rod([x, 0.392, 0.535], [x, 0.89, 0.181], 0.019, tube);
    m.rod([x, 0.36, 0.069], [x, 0.94, 0.197], 0.032, tube);
    m.rod([x, 0.36, 0.069], [x, 0.831, -0.423], 0.032, tube);
    m.rod([x, 0.798, 0.147], [x, 0.831, -0.423], 0.025, tube);
    m.rod([x, 0.392, -0.556], [x, 1.018, -0.371], 0.022, zinc, 8, rail);
    m.box(x, 0.965, 0.197, 0.16, 0.056, 0.235, steel);
    m.box(x, 1.019, -0.371, 0.452, 0.037, 0.046, steel);
    m.box(x, 0.807, 0.545, 0.164, 0.035, 0.43, zinc, rail);
    m.box(x, 0.781, 0.762, 0.063, 0.062, 0.032, '#cb3f1c');
  }
  const g = m.finish();
  const pos = g.getAttribute('position');
  // The concrete slab at West crosses a diagonal break in the hillside.
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i);
    const y = slabRise(west, x, z);
    pos.setY(i, pos.getY(i) + y);
  }
  g.computeVertexNormals();
  return g;
}
