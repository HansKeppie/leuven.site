import * as T from 'three';
import { duckLoop, water } from '../../../shared/stadspark.ts';

// Fit a separate arc-length path to each bird. Offsetting a single tangent
// every frame makes the inner bird reverse on a sufficiently tight bend.
const centre = new T.CatmullRomCurve3(
  duckLoop.map(([x, z]) => new T.Vector3(x, water, z)),
  true,
);
const lanes = Array.from({ length: 6 }, (_, i) => {
  const offset = i < 2 ? i * 0.493 : Math.sin(i * 2.7) * 0.345;
  const path = new T.CatmullRomCurve3(
    centre.points.map((p, j) => {
      const v = centre.getTangent(j / centre.points.length);
      return new T.Vector3(p.x + offset * v.z, water, p.z - offset * v.x);
    }),
    true,
  );
  path.arcLengthDivisions = 720;
  return path;
});
const circle = 2 * Math.PI;
export const duckSize = (i: number) => (i < 2 ? 1 : 0.43 + 0.024 * i);
function along(time: number, i: number) {
  const cycle = (time * circle) / 104;
  // Ducklings kick more frequently. Both power strokes contribute to
  // speed, with a much slower change of pace across the open water.
  const beat = cycle * (i < 2 ? 94 + 9 * i : 130 + i * 6) + i * 2.3 + 0.77 * Math.sin(13 * cycle + i);
  const progress = T.MathUtils.euclideanModulo(
    0.416 + time / 104 - i * 0.025 + Math.sin(6 * cycle + i) * 0.0019 + 0.000038 * Math.sin(2 * beat),
    1,
  );
  const lane = lanes[i];
  const p = lane.getPointAt(progress),
    v = lane.getTangentAt(progress);
  return { p, v, beat, progress };
}
export function duckPose(t: number, i: number) {
  const { p, v, beat, progress } = along(t, i);
  const ahead = lanes[i].getTangentAt((progress + 0.006) % 1);
  const turn = Math.atan2(ahead.x * v.z - ahead.z * v.x, v.dot(ahead));
  const size = duckSize(i);
  p.y += size * (0.006 * Math.sin(3 * t + i * 1.72) + 0.0036 * Math.sin(beat * 2));
  const yaw = Math.atan2(v.x, v.z) + 0.037 * Math.sin(beat);
  const pitch = 0.021 * Math.cos(beat * 2) - 0.018;
  const roll = 0.042 * Math.sin(beat) - 0.21 * turn;
  const look = turn * 0.65 + 0.17 * Math.sin(1.75 * t + i);
  const stroke = 0.72 * Math.sin(beat);
  return { p, yaw, pitch, roll, look, stroke };
}

// Follow the recent track back from the breast. The two trails widen,
// taper and fade separately, with small ripples left by alternate kicks.
const samples = 16;
export function duckWakes() {
  const geometry = new T.BufferGeometry();
  const count = lanes.length * 2 * (samples + 1) * 2;
  const pos = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage);
  const colour = new T.BufferAttribute(new Float32Array(count * 4), 4);
  const faces: number[] = [];
  for (let i = 0; i < count; i += 2) {
    const row = (i / 2) % (samples + 1);
    const alpha = 0.53 * (1 - row / samples) ** 1.4;
    for (const k of [i, i + 1]) colour.setXYZW(k, 0.67, 0.87, 0.82, alpha);
    if (row < samples) faces.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
  }
  geometry.setAttribute('position', pos);
  geometry.setAttribute('color', colour);
  geometry.setIndex(faces);
  const material = new T.MeshBasicMaterial({
    side: T.DoubleSide,
    transparent: true,
    vertexColors: true,
    depthWrite: false,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'Kielzog';
  function update(t: number) {
    for (let i = 0; i < lanes.length; i++) {
      const size = duckSize(i);
      for (let j = 0; j <= samples; j++) {
        const age = j / samples;
        const { p, v, beat } = along(t - age * (0.61 + 0.84 * size), i);
        for (let s = 0; s < 2; s++) {
          const side = 2 * s - 1;
          const radius = size * (0.128 + age * 0.256 + 0.021 * Math.sin(beat) * side);
          const index = 2 * ((i * 2 + s) * (samples + 1) + j);
          for (let edge = 0; edge < 2; edge++) {
            const offset = side * (radius + edge * 0.034 * size * (1 - age));
            pos.setXYZ(
              index + edge,
              p.x + v.z * offset - v.x * 0.079 * size,
              water + 0.018,
              p.z - v.x * offset - v.z * 0.079 * size,
            );
          }
        }
      }
    }
    pos.needsUpdate = true;
    geometry.computeBoundingSphere();
  }
  return { mesh, update };
}
