import * as T from 'three';
import { entrance, stationPoint, passage, square, type Section } from '../../../shared/benedenplein.ts';
import { receiveStreetSun } from './streetLighting.ts';

// The retaining walls follow the original grade outside the cut. Build
// the two inclines from the same elevation samples as the walking grid.
export function stationPaving(terrain: (x: number, z: number) => number) {
  type Point = [number, number, number];
  const positions: number[] = [],
    colors: number[] = [],
    normals: number[] = [];
  const a = new T.Vector3(),
    b = new T.Vector3(),
    rgb = new T.Color();
  function tri(p: Point, q: Point, r: Point, color: number) {
    const n = a
      .set(q[0] - p[0], q[1] - p[1], q[2] - p[2])
      .cross(b.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]))
      .normalize();
    positions.push(...p, ...q, ...r);
    rgb.setHex(color);
    for (let j = 0; j < 3; j++) {
      colors.push(rgb.r, rgb.g, rgb.b);
      normals.push(n.x, n.y, n.z);
    }
  }
  function face(p: Point, q: Point, r: Point, s: Point, color: number) {
    tri(p, q, s, color);
    tri(q, r, s, color);
  }
  function ground(u: number, v: number) {
    const { x, z } = stationPoint(u, v);
    return terrain(x, z);
  }
  function wall(l: Point, r: Point) {
    const top = ([u, , v]: Point) => ground(u, v) + 0.24;
    const lift = (p: Point, h: number): Point => [p[0], h, p[2]];
    const ll = lift(l, top(l)),
      rr = lift(r, top(r));
    face(l, r, rr, ll, 0xbfb5a4);
    face(ll, rr, lift(rr, rr[1] + 0.09), lift(ll, ll[1] + 0.09), 0x554f49);
  }
  function strip(from: Section, to: Section) {
    const [u0, n0, s0, h0] = from;
    const [u1, n1, s1, h1] = to;
    const steps = h0 && h1 ? Math.ceil((u1 - u0) / 2) : Math.ceil((u1 - u0) * 2);
    const count = h0 && h1 ? 1 : Math.ceil(Math.max(s0 - n0, s1 - n1) * 2);
    const row = (i: number) => {
      const t = i / steps,
        u = u0 + (u1 - u0) * t,
        n = n0 + (n1 - n0) * t,
        s = s0 + (s1 - s0) * t;
      const points: Point[] = [];
      for (let j = 0; j <= count; j++) {
        const v = n + ((s - n) * j) / count,
          y = (h0 || ground(u, v)) * (1 - t) + (h1 || ground(u, v)) * t;
        points.push([u, y, v]);
      }
      return points;
    };
    let left = row(0);
    for (let i = 1; i <= steps; i++) {
      const right = row(i);
      for (let j = 0; j < count; j++) face(left[j], left[j + 1], right[j + 1], right[j], 0x98958d);
      wall(left[0], right[0]);
      wall(right[count], left[count]);
      left = right;
    }
  }
  for (const rows of [passage, square]) for (let i = 1; i < rows.length; i++) strip(rows[i - 1], rows[i]);
  wall([0, 24.8, -14], [0, 24.8, -3.36]);
  const g = new T.BufferGeometry();
  for (const [name, data] of Object.entries({ position: positions, normal: normals, color: colors }))
    g.setAttribute(name, new T.Float32BufferAttribute(data, 3));
  return g;
}

export function lowerSquare(scene: T.Scene, terrain: (x: number, z: number) => number) {
  const material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.88 });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 vPassage; varying float vIsPaving;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vPassage=position; vIsPaving=abs(normal.y);',
      );
    shader.fragmentShader =
      'varying vec3 vPassage; varying float vIsPaving;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
   #include <color_fragment>
   vec3 p=vPassage;
   bool tile=vIsPaving>.75;
   vec2 st=tile?p.xz/vec2(.52,.265):vec2(p.x+p.z,p.y)/vec2(1.45,.67);
   if(tile)st.x+=.5*mod(floor(st.y),2.);
   vec2 m=abs(fract(st)-.5),w=max(fwidth(st),vec2(.002));
   float joint=max(smoothstep(.472-w.x*.5,.48+w.x*.5,m.x),smoothstep(.464-w.y*.5,.48+w.y*.5,m.y));
   float light=fract(sin(dot(floor(st),vec2(54.235,13.726)))*1321.);
   diffuseColor.rgb*=(.89+.19*light-.31*joint);
   if(tile&&p.x<.1) {
     float guide=abs(p.z+.55);
     if(guide<.162)diffuseColor.rgb=vec3(.69,.66,.54)*(.77+.21*smoothstep(.11,.23,abs(fract(guide*18.)-.5)));
     float pool=smoothstep(.1,.45,abs(fract((p.x-1.)/4.)-.5));
     if(p.x> -86.)totalEmissiveRadiance+=diffuseColor.rgb*(.18+.16*pool);
   }
   `,
      );
  };
  const mesh = new T.Mesh(stationPaving(terrain), material);
  mesh.name = 'Benedenplein';
  mesh.rotation.y = entrance.yaw;
  mesh.position.set(entrance.x, 0, entrance.z);
  receiveStreetSun(mesh);
  scene.add(mesh);
  return () => {
    mesh.removeFromParent();
    mesh.geometry.dispose();
    material.dispose();
  };
}
