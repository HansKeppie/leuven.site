import * as T from 'three';

type Part = { shape: T.BufferGeometry; at: T.Vector3; turn: T.Quaternion; tint: string };
const { cos, sin, PI } = Math;

// Store one copy of each shape while assembling the meal. Only the packed
// triangles go to the renderer. Each order reuses the same draw and buffers.
function assemble(parts: Part[]) {
  let vertices = 0,
    indices = 0;
  for (const { shape } of parts) {
    vertices += shape.attributes.position.count;
    indices += shape.index!.count;
  }
  const positions = new Float32Array(3 * vertices);
  const normals = new Float32Array(3 * vertices);
  const colours = new Uint16Array(3 * vertices);
  const index = new Uint16Array(indices);
  const v = new T.Vector3(),
    colour = new T.Color();
  let base = 0,
    k = 0;
  for (const { shape, at, turn, tint } of parts) {
    const { position, normal } = shape.attributes;
    colour.set(tint);
    const r = Math.round(65535 * colour.r),
      g = Math.round(65535 * colour.g),
      b = Math.round(65535 * colour.b);
    for (let i = 0; i < position.count; i++) {
      const n = (base + i) * 3;
      v.fromBufferAttribute(position, i).applyQuaternion(turn).add(at).toArray(positions, n);
      v.fromBufferAttribute(normal, i).applyQuaternion(turn).toArray(normals, n);
      colours[n] = r;
      colours[n + 1] = g;
      colours[n + 2] = b;
    }
    const faces = shape.index!.array;
    for (let i = 0; i < faces.length; i++) index[k++] = base + faces[i];
    base += position.count;
  }
  const result = new T.BufferGeometry();
  result.setAttribute('position', new T.BufferAttribute(positions, 3));
  result.setAttribute('normal', new T.BufferAttribute(normals, 3));
  result.setAttribute('color', new T.BufferAttribute(colours, 3, true));
  result.setIndex(new T.BufferAttribute(index, 1));
  return result;
}

// Two matching lips meet at the narrow hinge. A distinct pale line follows
// the edge of each valve. The domed outer faces darken towards the hinge.
function valve(sign: number) {
  const points: number[] = [],
    triangles: number[] = [],
    arc: T.Vector3[] = [];
  const rings = 6,
    segments = 18;
  for (let i = 0; i <= rings; i++) {
    const r = i / rings;
    for (let j = 0; j < (i === 0 ? 1 : segments); j++) {
      const a = (2 * PI * j) / segments;
      const t = r * cos(a);
      const u = 0.031 * (1 + t);
      const z = sin(a) * 0.016 * r * (1 + 0.35 * t);
      const h = sign * (0.0102 * (1 - r * r) + 0.001 * (1 - t * t));
      points.push(u, h, z);
      if (i === rings) arc.push(new T.Vector3(u, h, z));
      if (!i) continue;
      const b = 1 + (i - 1) * segments + j,
        c = b + 1 - (j === segments - 1 ? segments : 0);
      const a0 = i === 1 ? 0 : b - segments;
      triangles.push(a0, b, c);
      if (i > 1) triangles.push(a0, c, c - segments);
    }
  }
  if (sign === 1) triangles.reverse();
  const face = new T.BufferGeometry();
  face.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  face.setIndex(triangles);
  face.computeVertexNormals();
  // One continuous bead around the lip replaces eighteen separate rods.
  const rim = new T.TubeGeometry(new T.CatmullRomCurve3(arc, true), segments, 0.00068, 4, true);
  return { sign, face, rim };
}
const axis = new T.Vector3(0, 0, 1);
const up = new T.Vector3(0, 1, 0);

export function musselShells() {
  const parts: Part[] = [];
  const halves = [valve(-1), valve(1)];
  const meat = new T.SphereGeometry(1, 10, 7).scale(0.021, 0.009, 0.011);
  const parsley = new T.SphereGeometry(1, 6, 4).scale(0.008, 0.002, 0.004);
  parts.push({
    shape: new T.CylinderGeometry(0.142, 0.142, 0.007, 36),
    at: new T.Vector3(0, 0.136, 0),
    turn: new T.Quaternion(),
    tint: '#dab04a',
  });
  for (let i = 0; i < 34; i++) {
    const yaw = i * 2.39996,
      r = 0.103 * Math.sqrt(i / 34);
    const p = new T.Vector3(cos(yaw) * r, 0.171 - (0.019 * r) / 0.103 + 0.006 * cos(7 * i), sin(yaw) * r);
    const turn = new T.Quaternion().setFromEuler(
      new T.Euler(0.71 * cos(1.69 * i), -yaw + 0.83 * sin(3.21 * i), 0.47 * sin(i * 2.71), 'YXZ'),
    );
    const at = p.clone().sub(new T.Vector3(0.031, 0, 0).applyQuaternion(turn));
    const gap = 0.19 + 0.12 * cos(3.87 * i);
    for (const { sign, face, rim } of halves) {
      const swing = new T.Quaternion().setFromAxisAngle(axis, sign * gap).premultiply(turn);
      parts.push({ shape: face, at, turn: swing, tint: ['#121e38', '#2d4359', '#17222a', '#2e374b'][i % 4] });
      parts.push({ shape: rim, at, turn: swing, tint: '#8397ac' });
    }
    parts.push({ shape: meat, at: p, turn, tint: i % 3 === 0 ? '#ffa72c' : '#f1bb6b' });
    if (i % 2 === 0)
      for (let j = 0; j < 3; j++) {
        const a = i + 2.094 * j;
        parts.push({
          shape: parsley,
          at: new T.Vector3(p.x + 0.006 * cos(a), p.y + 0.019, p.z + 0.006 * sin(a)),
          turn: new T.Quaternion().setFromAxisAngle(up, -a),
          tint: j === 1 ? '#568a29' : '#28713c',
        });
      }
  }
  const mesh = new T.Mesh(
    assemble(parts),
    new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.18, roughness: 0.27, side: T.DoubleSide }),
  );
  mesh.name = 'De Valck · Open shells';
  return mesh;
}
