import * as T from 'three';
import { U } from '../engine/env.ts';

// Local +Z points along the flight path. Give the breast and head depth so
// the body stays visible when the wings are edge-on.
export function rooks() {
  const vertices: number[] = [];
  function strip(...points: number[][]) {
    for (let i = 2; i < points.length; i++) {
      vertices.push(...points[i - 2], ...points[i - 1], ...points[i]);
    }
  }
  for (const s of [-1, 1]) {
    const breast = [s * 0.055, 0, 0.045];
    const head = [s * 0.036, 0.025, 0.165];
    for (const side of [-1, 1]) {
      strip(
        [0, 0, -0.17], breast, [0, side * 0.06, 0.035],
        head, [0, 0.025 + side * 0.04, 0.165], [0, 0.015, 0.25],
      );
    }
    // Fanned tail, a forward wrist and splayed primary feathers.
    strip([0, 0, -0.08], [s * 0.08, 0.014, -0.24], [0, 0.018, -0.27]);
    strip(
      [s * 0.03, 0, 0.085], [s * 0.03, 0, -0.09],
      [s * 0.16, 0, 0.095], [s * 0.16, 0, -0.115],
      [s * 0.29, 0, 0.14], [s * 0.29, 0, -0.08],
      [s * 0.46, 0, 0.085], [s * 0.46, 0, -0.065],
    );
    for (let i = 0; i < 4; i++) {
      const z = 0.085 - i * 0.0375;
      vertices.push(
        s * 0.46, 0, z,
        s * (0.62 - 0.022 * (i - 1) ** 2), 0, z - 0.035 - i * 0.013,
        s * 0.46, 0, z - 0.0375,
      );
    }
  }
  const geo = new T.InstancedBufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.instanceCount = 14;
  const flock = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: { clock: U.uTime, haze: U.uFogCol },
      vertexShader: `
      uniform float clock;
      void main(){
        float id=float(gl_InstanceID);
        float drift=clock*.53+id*2.4;
        float t=clock*.19+id*.058+.048*sin(drift);
        float r=37.+sin(id*4.3)*7.+1.6*cos(drift);
        float beat=clock*(19.+2.*sin(id*3.7))+id*4.;
        float effort=smoothstep(-.55,.18,sin(clock*(1.6+.3*cos(id))+id*2.7));
        vec3 p=position;
        // The wrist leads the tips. Keep the span constant through the
        // stroke and leave a shallow arch when the bird coasts.
        float arm=clamp(abs(p.x)-.055,0.,.235);
        float hand=max(abs(p.x)-.29,0.);
        float lift=.35+.82*effort*sin(beat);
        float flex=-.27+effort*(.19+1.04*sin(beat-.85));
        p.x+=sign(p.x)*(arm*(cos(lift)-1.)+hand*(cos(flex)-1.));
        p.y+=arm*sin(lift)+hand*sin(flex);
        float bank=.21+.24*cos(drift);
        p.xy=mat2(cos(bank),sin(bank),-sin(bank),cos(bank))*p.xy;
        p.y-=.036*effort*sin(beat);
        p.xz=mat2(cos(t),sin(t),-sin(t),cos(t))*p.xz;
        p*=1.-smoothstep(66.,80.,length(cameraPosition.xz-modelMatrix[3].xz));
        p+=vec3(cos(t)*r,24.+sin(id*8.)*2.7+sin(t*3.)*1.8,sin(t)*r);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
      fragmentShader: `
      uniform vec3 haze;
      void main(){gl_FragColor=vec4(vec3(.012)+haze*.18,1.);}
    `,
    }),
  );
  flock.frustumCulled = false;
  return flock;
}
