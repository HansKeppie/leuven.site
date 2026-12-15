import * as T from 'three';
import { hallCentre, hallKettles } from '../../../shared/hoornVisit.ts';
import { U } from '../engine/env.ts';

export function hallSurface() {
  const mat = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.68, vertexColors: true });
  mat.customProgramCacheKey = () => 'De Hoorn brewing hall';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uGalleryNight = U.uLamps;
    shader.fragmentShader =
      'uniform float uGalleryNight;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
     vec2 local=mat2(.99358,.11317,.11317,-.99358)*(vStreetWorld.xz-vec2(-31.07,-806.34));
     float y=vStreetWorld.y-19.25;
     vec2 q=vec2(-local.x,local.y-26.895);
     vec3 tint=diffuseColor.rgb;
     if(abs(y-3.77)<.002||abs(y-5.66)<.002){
       vec2 course=q/.314;
       float tile=mod(dot(floor(course),vec2(1.)),2.);
       tint=mix(vec3(.318,.292,.266),vec3(.692,.629,.503),tile);
       if(abs(q.y)<1.056){
         float stripe=abs(q.y);
         float line=step(.73,stripe)*step(stripe,.868)+step(.984,stripe);
         tint=mix(vec3(.542,.394,.266),vec3(.195,.072,.034),line);
       }
       vec2 gap=smoothstep(vec2(.001),.011+fwidth(course),abs(fract(course+.5)-.5));
       float grain=fract(65.245*sin(dot(floor(q*118.),vec2(51.5,23.1))));
       tint*=.612+.307*min(gap.x,gap.y)+.11*grain;
     }
     float bay=pow(.5+.5*cos((q.x-3.13)*1.0046),3.);
     float pool=smoothstep(3.2,8.52,abs(q.y))*(.443+.553*bay);
     float sun=exp(-q.x*.124);
     float dark=smoothstep(.45,3.8,y);
     vec3 light=vec3(.65,.598,.533)+.37*vec3(sun+pool);
     vec3 evening=vec3(.427,.294,.206)+vec3(1.91,.73,.339)*pool;
     outgoingLight=mix(outgoingLight*.22+tint*mix(light,evening,uGalleryNight),outgoingLight*.22+tint*.43,(1.-dark)*.5);
     #include <opaque_fragment>
   `,
      );
  };
  return mat;
}

// Eight kettles and the openwork rail share a handful of meshes. Keep
// capitals and pickets upright as their bases climb the stairs.
export function hallDetails(source: T.Group, surface: T.Material, metal: T.Material) {
  const fittings: T.InstancedMesh[] = [];
  function repeat(name: string, material: T.Material, placements: T.Matrix4[]) {
    const g = (source.getObjectByName(name) as T.Mesh).geometry;
    const mesh = new T.InstancedMesh(g, material, placements.length);
    mesh.name = name;
    placements.forEach((m, i) => mesh.setMatrixAt(i, m));
    fittings.push(mesh);
  }
  for (const name of ['Koepel', 'Ketelsteen', 'Mantel', 'Beslag', 'Schouw', 'Voet']) {
    const tiles = name === 'Ketelsteen';
    const locations = hallKettles.filter(({ row }) => {
      if (tiles) return row === 0;
      if (name === 'Mantel') return row !== 0;
      return name !== 'Voet' || row !== 3;
    });
    const placements = locations.map(({ u, d, scale, side, row, y }) => {
      const flue = name === 'Schouw';
      const w = flue && row === 0 ? 0.34 : scale;
      const h = flue ? 9.49 - y : 1;
      const yaw = (side < 0 ? Math.PI : 0) + side * (row % 2 ? 0.24 : -0.18);
      const m = new T.Matrix4().makeRotationY(yaw);
      return m.scale(new T.Vector3(w, h, w)).setPosition(u, y + (flue ? 2.49 : 0), -d);
    });
    repeat(name, tiles || name === 'Beslag' || name === 'Voet' ? surface : metal, placements);
  }
  const rails: T.Matrix4[] = [];
  function rail(x: number, d: number, h: number, dx: number, dd: number, rise: number) {
    const length = Math.hypot(dx, dd);
    const count = Math.ceil(length);
    for (let i = 0; i < count; i++) {
      const m = new T.Matrix4().makeRotationY(Math.atan2(dd, dx));
      m.scale(new T.Vector3(length / count, 1, 1));
      m.elements[1] = rise / count;
      m.setPosition(x + (dx * i) / count, h + (rise * i) / count, -d - (dd * i) / count);
      rails.push(m);
    }
  }
  for (const sign of [-1, 1]) {
    const edge = hallCentre + sign * 1.236;
    rail(-0.491, edge, 3.77, -7.399, 0, 0);
    rail(-1.35, edge, 0.09, -6.54, 0, 3.68);
    rail(-20.3, edge, 3.77, -3.05, 0, 1.89);
    rail(-23.35, edge, 5.66, 0, sign * 7.143, 0);
  }
  repeat('Gietijzer', surface, rails);
  return fittings;
}
