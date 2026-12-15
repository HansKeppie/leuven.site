import * as T from 'three';
import {
  atRamp,
  crossingPosts,
  crossingMesh,
  halfRamp,
  type heverleeGrade,
  rampFoot,
  rampMiddle,
  rampTop,
} from '../../../shared/heverlee.ts';
import { streetModel } from './streetModel.ts';

export function heverleeCrossing(grade: ReturnType<typeof heverleeGrade>) {
  const pos: number[] = [],
    cells: number[] = [],
    indices: number[] = [];
  type Sample = (a: number, b: number) => [number, number, number];
  function patch(f: Sample, n: number, m: number, ramp = 0) {
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        const k = pos.length / 3;
        pos.push(...f(i / n, j / m));
        cells.push(ramp);
        if (i && j) indices.push(k - m - 2, k - m - 1, k, k - m - 2, k, k - 1);
      }
  }
  // Grade the entire junction, including the side street and cycle tracks.
  const mesh = crossingMesh;
  patch(
    (a, b) => {
      const x = mesh.x + a * mesh.width,
        z = mesh.z + b * mesh.depth;
      return [x, grade.pavement(x, z) + mesh.lift, z];
    },
    mesh.nx,
    mesh.nz,
  );
  const frame = streetModel();
  const point = (u: number, d: number, h = 0): [number, number, number] => {
    const { x, z } = atRamp(u, d);
    return [x, grade.ramp(u, d) + h, z];
  };
  const u = (t: number) => rampTop + (rampFoot - rampTop) * t;
  patch((a, b) => point(u(a), rampMiddle + (b * 2 - 1) * halfRamp), 18, 2, 1);
  for (const s of [-1, 1]) {
    const d = rampMiddle + s * halfRamp,
      inside = d - s * 0.085;
    patch((a, b) => point(u(a), d, -2 * b), 18, 1, 1);
    for (let i = 0; i <= 10; i++) {
      const a = u(i / 10),
        b = u((i + 1) / 10);
      frame.rod(point(a, inside, -0.01), point(a, inside, 1.035), 0.041, '#344a51');
      frame.rod(point(a, inside, 0), point(a, inside, 0.12), 0.094, '#617377');
      if (i === 10) continue;
      for (const h of [0.178, 0.658, 1.034])
        frame.rod(point(a, inside, h), point(b, inside, h), h === 1.034 ? 0.043 : 0.026, '#40585e');
      frame.rod(point(a, inside - s * 0.21, 0.014), point(b, inside - s * 0.21, 0.014), 0.027, '#f3c342');
    }
  }

  for (const { x, z, side } of crossingPosts) {
    const y = grade.pavement(x, z);
    frame.disk(x, y + 0.132, z, 0.172, 0.191, 0.297, '#66665f');
    for (let i = 0; i < 11; i++)
      frame.disk(x, y + 0.382 + 0.299 * i, z, 0.062, 0.062, 0.304, i % 2 ? '#eeece3' : '#292926');
    for (const k of [-1, 1]) {
      for (let j = -2; j <= 2; j++) {
        frame.paint(
          new T.BoxGeometry(0.37, 0.154, 0.059)
            .rotateZ(0.545 * k)
            .translate(x + j * 0.31, y + 3.68 + j * 0.189 * k, z + 0.095 * side),
          Math.abs(j) === 2 ? '#ba2d22' : '#f6ebd6',
        );
      }
      frame.paint(
        new T.BoxGeometry(0.865, 0.124, 0.046).rotateZ(0.545 * k).translate(x + k * 0.405, y + 3.085, z + 0.097 * side),
        '#ebdece',
      );
      frame.paint(
        new T.BoxGeometry(0.374, 0.13, 0.057).rotateZ(0.545 * k).translate(x + k * 0.64, y + 3.23, z + 0.105 * side),
        '#c53829',
      );
    }
    for (const dx of [-0.242, 0.242, 0]) {
      const h = dx ? 2.54 : 2.182;
      frame.paint(
        new T.CylinderGeometry(0.247, 0.247, 0.192, 16).rotateX(Math.PI / 2).translate(x + dx, y + h, z + side * 0.095),
        '#22272a',
      );
      frame.paint(
        new T.CylinderGeometry(0.123, 0.123, 0.064, 16).rotateX(Math.PI / 2).translate(x + dx, y + h, z + side * 0.193),
        dx ? '#661a1c' : '#d6cdb2',
      );
    }
  }

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('ramp', new T.Float32BufferAttribute(cells, 1));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({ roughness: 0.894, side: T.DoubleSide });
  mat.customProgramCacheKey = () => 'heverlee-overweg';
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute float ramp; varying float onRamp;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n onRamp=ramp;');
    shader.fragmentShader =
      'varying float onRamp;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 p=vStreetWorld.xz;
      float x=p.x,z=p.y;
      float d=dot(p-vec2(-385.87,1943.52),vec2(-.13419,-.99095));
      float side=x+323.42+.012*(z-1932.);
      float stripe=abs(side);
      bool rail=d> -2.135 && d<5.43;
      bool crossing=abs(z-1904.33)<1.49 || abs(z-1922.97)<1.47 || abs(z-1948.15)<1.42;
      bool lane=side> -5.23 && side<5.18;
      bool spur=(x< -327.7 && abs(z-(1914.6+.24*(x+330.)))<4.2) || (x> -319.2 && abs(z-1914.)<4.1);
      vec3 paving=vec3(.417,.364,.313);
      vec3 paint=vec3(.856,.827,.73);
      vec3 t=fract(vec3(floor(p*71.).xyx)*vec3(.103,.109,.123));
      t+=dot(t,t.yzx+33.7);
      float noise=fract((t.x+t.y)*t.z);
      if(onRamp>.5){
        paving=vec3(.52,.492,.423);
      }else if(rail){
        vec2 st=vec2(dot(p,vec2(.99095,-.13419)),d);
        paving=vec3(.175,.166,.151);
        if(min(abs(fract(st.x*.68)-.5),abs(fract(st.y*.9)-.5))<.021)paving*=.58;
        if(abs(stripe-5.22)<.077)paving=paint;
      }else if(lane || spur){
        paving=vec3(.202,.186,.155);
        if(lane && !spur){
          if(stripe>3.74)paving=vec3(.424,.18,.11);
          if(abs(stripe-3.74)<.072||abs(stripe-5.086)<.085)paving=paint;
          if(stripe<.068 && fract(z/5.)<.48)paving=paint;
        }
        if(crossing && lane && fract((side+.256)/.974)<.494)paving=paint;
        if((abs(z-1926.)<.192 && side>0. || abs(z-1943.06)<.192 && side<0.) && lane)paving=paint;
        if(x< -330.9 && x> -334. && spur && fract((z+.21*x)/.954)<.47)paving=paint;
      }
      if(onRamp>.5||(!lane&&!rail&&!spur)){
        vec2 st=p/vec2(.312,.163);
        st.x+=mod(floor(st.y),2.)*.5;
        float seam=max(abs(fract(st.x)-.5),abs(fract(st.y)-.5));
        float near=1.-smoothstep(.2,1.3,length(fwidth(st)));
        paving*=1.+near*(.082*sin(dot(floor(st),vec2(.612,11.91)))-.26*smoothstep(.424,.497,seam));
        if(crossing && stripe<5.91 && onRamp<.5)paving=paint*.78;
      }
      diffuseColor.rgb=paving*(.856+.282*noise);
    `,
      );
  };
  const surface = new T.Mesh(geo, mat);
  surface.name = 'Naamsesteenweg · overweg';
  const fittings = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.71 });
  const railings = new T.Mesh(frame.finish(), fittings);
  railings.name = 'Heverlee · perronhelling';
  return {
    surface,
    railings,
    dispose() {
      geo.dispose();
      mat.dispose();
      railings.geometry.dispose();
      fittings.dispose();
    },
  };
}
