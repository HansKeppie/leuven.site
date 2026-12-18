import * as T from 'three';
import { U } from '../engine/env.ts';
import { lidPose } from './musselLid.ts';

// Steam emerges at the seal, spreads along the lifted lid and thins as
// the small draught down the dining aisle carries it away from the table.
export function musselSteam() {
  const plane = new T.InstancedBufferGeometry();
  plane.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3));
  plane.setIndex([0, 1, 2, 2, 1, 3]);
  plane.instanceCount = 18;
  const clock = { value: 0 },
    plume = { value: 0 },
    ceiling = { value: 0 };
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { clock, plume, ceiling, uGrain: U.uNoise },
    vertexShader: `
    varying vec2 uv0;
    varying float age, seed;
    uniform float clock, ceiling;
    void main() {
      seed=float(gl_InstanceID);
      age=fract(.618*seed+clock*(.87+.173*sin(seed*2.7)));
      vec3 p=vec3(.076*cos(seed*1.95),.193+age*.424,.073*sin(seed*3.65));
      p.x-=age*age*(.094+.062*sin(seed));
      p.z+=.048*sin(6.7*age+seed)*age;
      float press=max(0.,p.y-ceiling);
      p.x+=.441*press*cos(seed*7.);
      p.y-=press;
      vec4 c=modelViewMatrix*vec4(p,1.);
      c.xy+=position.xy*vec2(.061+.122*age,.068+.12*age);
      gl_Position=projectionMatrix*c;
      uv0=position.xy;
    }`,
    fragmentShader: `
    varying vec2 uv0;
    varying float age,seed;
    uniform float clock,plume;
    uniform sampler2D uGrain;
    void main(){
      vec2 n=uv0*.056+vec2(.629*seed,-.121*clock);
      float noise=texture2D(uGrain,n).r;
      vec2 q=uv0;
      q.x+=.22*sin(uv0.y*3.71+seed+clock*3.)+.25*(noise-.5);
      float f=max(0.,1.-dot(q,q));
      float a=f*f*smoothstep(0.,.11,age)*(1.-smoothstep(.22,1.,age));
      gl_FragColor=vec4(1.,.959,.887,a*plume*(.22+.39*noise));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  const mesh = new T.Mesh(plane, mat);
  mesh.name = 'De Valck · Steam';
  mesh.visible = false;
  return {
    mesh,
    update(t: number, pose: ReturnType<typeof lidPose>) {
      mesh.visible = pose.plume > 0;
      clock.value = t;
      ceiling.value = pose.ceiling;
      plume.value = pose.plume;
    },
    dispose() {
      plane.dispose();
      mat.dispose();
    },
  };
}
