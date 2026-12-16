import * as T from 'three';
import { spiral, spiralJoin } from '../../../shared/stationSpiral.ts';
import { receiveStreetSun } from './streetLighting.ts';

// Sweep one cross-section around the same centreline the tyres sample.
// Bake the steelwork together so the entire ramp costs one draw call.
export function stationSpiral(scene: T.Scene) {
  const pos: number[] = [],
    color: number[] = [];
  const white = 0xf3f1e8,
    silver = 0xa2adb1,
    steel = 0x555f63;
  const rgb = new T.Color();
  type Section = (typeof spiral)[number];
  const point = (p: Section, side: number, height: number) =>
    new T.Vector3(p.x + p.nx * side, p.y + height, p.z + p.nz * side);
  function face(a: T.Vector3, b: T.Vector3, c: T.Vector3, d: T.Vector3, tint: number) {
    rgb.setHex(tint);
    for (const p of [a, b, d, b, c, d]) {
      pos.push(p.x, p.y, p.z);
      color.push(rgb.r, rgb.g, rgb.b);
    }
  }
  function tube(a: T.Vector3, b: T.Vector3, r: number, tint: number, n = 6) {
    const dir = b.clone().sub(a).normalize();
    const u = new T.Vector3(0, Math.abs(dir.y) > 0.9 ? 0 : 1, Math.abs(dir.y) > 0.9 ? 1 : 0).cross(dir).normalize();
    const v = dir.clone().cross(u);
    function offset(i: number) {
      const t = (i * Math.PI * 2) / n;
      return u
        .clone()
        .multiplyScalar(r * Math.cos(t))
        .addScaledVector(v, r * Math.sin(t));
    }
    let prev = offset(0);
    for (let i = 1; i <= n; i++) {
      const next = offset(i);
      face(a.clone().add(prev), a.clone().add(next), b.clone().add(next), b.clone().add(prev), tint);
      prev = next;
    }
  }
  for (let i = 0; i < spiral.length - 2; i++) {
    const p = spiral[i],
      q = spiral[i + 1];
    function strip(side: number, u: number, h: number, v: number, k: number, tint: number) {
      const edge = (s: Section, offset: number, height: number) => point(s, side * (s.width + offset), height);
      face(edge(p, u, h), edge(q, u, h), edge(q, v, k), edge(p, v, k), tint);
    }
    const deck = (s: Section, side: number, h: number) => point(s, side * s.width, h);
    if (i < spiralJoin) {
      face(deck(p, -1, 0), deck(q, -1, 0), deck(q, 1, 0), deck(p, 1, 0), 0x6a7072);
      face(deck(p, 1, -0.32), deck(q, 1, -0.32), deck(q, -1, -0.32), deck(p, -1, -0.32), 0x899093);
    }
    for (const side of [-1, 1]) {
      strip(side, -0.19, 0.006, -0.135, 0.006, 0xf5edcb);
      strip(side, -0.08, 0, -0.08, 0.105, silver);
      strip(side, -0.08, 0.105, 0.07, 0.105, white);
      strip(side, 0.07, 0.105, 0.07, -0.24, white);
      strip(side, 0.07, -0.24, 0, -0.32, steel);
      strip(side, 0, 0.24, 0, 0.28, silver);
      for (let j = 1; j <= 4; j++) strip(side, 0, 0.25 + 0.16 * j, 0, 0.264 + 0.16 * j, silver);
      strip(side, 0, 0.99, 0, 1.04, silver);
      for (let j = 0; j < 6; j++) {
        const a = (j * Math.PI) / 3,
          b = ((j + 1) * Math.PI) / 3;
        strip(
          side,
          0.058 * Math.cos(a),
          1.16 + 0.058 * Math.sin(a),
          0.058 * Math.cos(b),
          1.16 + 0.058 * Math.sin(b),
          white,
        );
      }
      const posts = i < spiralJoin ? (i % 4 === 0 ? 1 : 0) : 4;
      for (let j = 0; j < posts; j++) {
        const base = deck(p, side, 0.09).lerp(deck(q, side, 0.09), j / posts);
        tube(base, base.clone().add(new T.Vector3(0, 1.07, 0)), 0.041, white);
      }
    }
    // Place paired piers outside the clear riding envelope. The second
    // lap bears on the same piers, without posts through the lower lane.
    const upper = i >= 16 && i <= 128 && i % 16 === 0 ? spiral[i + 140] : undefined;
    if (upper || (i % 24 === 0 && p.s > 145 && p.x < 1085)) {
      for (const side of [-1, 1]) {
        const top = (upper ?? p).y - 0.54;
        const foot = point(p, side * (p.width + 0.26), 29 - p.y);
        tube(foot, foot.clone().setY(top), 0.16, white, 10);
        tube(foot, foot.clone().setY(29.95), 0.225, steel, 10);
        tube(foot.clone().setY(p.y - 1.08), point(p, side * (p.width - 0.59), -0.32), 0.112, silver);
        if (upper)
          tube(foot.clone().setY(upper.y - 1.08), point(upper, side * (upper.width - 0.59), -0.28), 0.112, silver);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(color, 3));
  geo.computeVertexNormals();
  const material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.8 });
  const mesh = new T.Mesh(geo, material);
  mesh.name = 'Fietsspiraal Station Leuven';
  receiveStreetSun(mesh);
  scene.add(mesh);
  return () => {
    mesh.removeFromParent();
    geo.dispose();
    material.dispose();
  };
}
