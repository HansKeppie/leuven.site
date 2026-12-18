import * as T from 'three';
import { streetModel } from './streetModel.ts';

type Surface = ReturnType<typeof streetModel>;
const { cos, sin, PI } = Math;

// Two matching lips meet at the narrow hinge. A distinct pale line follows
// the edge of each valve. The domed outer faces darken towards the hinge.
function valve(batch: Surface, at: T.Vector3, turn: T.Quaternion, sign: number, gap: number, colour: string) {
  const points: number[] = [],
    triangles: number[] = [];
  const point = new T.Vector3(),
    arc: T.Vector3[] = [];
  const rings = 6,
    segments = 18;
  for (let i = 0; i <= rings; i++) {
    const r = i / rings;
    for (let j = 0; j < segments; j++) {
      const a = (2 * PI * j) / segments;
      const t = r * cos(a);
      const u = 0.031 * (1 + t);
      const z = sin(a) * 0.016 * r * (1 + 0.35 * t);
      const h = sign * (0.0102 * (1 - r * r) + 0.001 * (1 - t * t));
      point
        .set(u, h, z)
        .applyAxisAngle(axis, sign * gap)
        .applyQuaternion(turn)
        .add(at);
      points.push(point.x, point.y, point.z);
      if (i === rings) arc.push(point.clone());
      if (i === 0) continue;
      const b = i * segments + j,
        c = i * segments + ((j + 1) % segments);
      const a0 = b - segments,
        a1 = c - segments;
      if (sign === 1) triangles.push(a0, b, c, a0, c, a1);
      else triangles.push(a0, c, b, a0, a1, c);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geo.setIndex(triangles);
  geo.computeVertexNormals();
  batch.paint(geo, colour);
  for (let j = 0; j < segments; j++) {
    batch.rod(arc[j].toArray(), arc[(j + 1) % segments].toArray(), 0.00068, '#8397ac', 4);
  }
}
const axis = new T.Vector3(0, 0, 1);

export function musselShells() {
  const batch = streetModel();
  batch.disk(0, 0.136, 0, 0.142, 0.142, 0.007, '#dab04a', 36);
  for (let i = 0; i < 34; i++) {
    const yaw = i * 2.39996,
      r = 0.103 * Math.sqrt(i / 34);
    const p = new T.Vector3(cos(yaw) * r, 0.171 - (0.019 * r) / 0.103 + 0.006 * cos(7 * i), sin(yaw) * r);
    const turn = new T.Quaternion().setFromEuler(
      new T.Euler(0.71 * cos(1.69 * i), -yaw + 0.83 * sin(3.21 * i), 0.47 * sin(i * 2.71), 'YXZ'),
    );
    const at = p.clone().sub(new T.Vector3(0.031, 0, 0).applyQuaternion(turn));
    const gap = 0.19 + 0.12 * cos(3.87 * i);
    for (const sign of [-1, 1]) valve(batch, at, turn, sign, gap, ['#121e38', '#2d4359', '#17222a', '#2e374b'][i % 4]);
    batch.paint(
      new T.SphereGeometry(1, 10, 7).scale(0.021, 0.009, 0.011).applyQuaternion(turn).translate(p.x, p.y, p.z),
      i % 3 === 0 ? '#ffa72c' : '#f1bb6b',
    );
    if (i % 2 === 0)
      for (let j = 0; j < 3; j++) {
        const a = i + 2.094 * j;
        batch.paint(
          new T.SphereGeometry(1, 6, 4)
            .scale(0.008, 0.002, 0.004)
            .rotateY(-a)
            .translate(p.x + 0.006 * cos(a), p.y + 0.019, p.z + 0.006 * sin(a)),
          j === 1 ? '#568a29' : '#28713c',
        );
      }
  }
  const mesh = new T.Mesh(
    batch.finish(),
    new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.18, roughness: 0.27, side: T.DoubleSide }),
  );
  mesh.name = 'De Valck · Open shells';
  return mesh;
}
