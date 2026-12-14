import * as T from 'three';
import { U } from '../engine/env.ts';

// The water follows the cup and plinth in the existing Fonske mesh's frame.
// Use one shared phase for highlights in the arcs and the falling droplets.
export function fountain(statue: T.Mesh) {
  const patina = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.27, roughness: 0.36 });
  patina.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float streak=sin(dot(vStreetWorld,vec3(89.,1.6,-71.))+.4*sin(vStreetWorld.y*7.));
      float sheen=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      outgoingLight=outgoingLight*.89+vec3(.039,.043,.041)*(.51+.28*streak+2.*pow(sheen,2.6));
      #include <opaque_fragment>
    `,
    );
  };
  patina.customProgramCacheKey = () => 'patinated-copper';
  statue.material = patina;

  const water = new T.Group();
  water.name = 'Fonske water';
  statue.add(water);
  const stream = new T.ShaderMaterial({
    uniforms: { clock: U.uTime, night: U.uNight },
    transparent: true,
    depthWrite: false,
    vertexShader: `
       varying vec2 along;
       void main(){along=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader: `
       uniform float clock, night;
       varying vec2 along;
       void main(){
         float phase=along.x*32.-clock*18.;
         float glint=pow(.5+.5*cos(phase+2.*sin(phase*.5)+along.y*14.),3.);
         gl_FragColor=vec4((vec3(.39,.66,.82)+glint*.64)*(1.-night*.75),.42+glint*.55);
         #include <colorspace_fragment>
       }`,
  });
  const jets: T.Mesh<T.TubeGeometry>[] = [];
  function arc(x: number, y: number, z: number, dx: number, dy: number, dz: number, width: number) {
    const points = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      points.push(new T.Vector3(x + dx * t, y + dy * t * t, z + dz * t));
    }
    const mesh = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points), 16, width, 7, false), stream);
    water.add(mesh);
    jets.push(mesh);
  }
  arc(-0.283, 2.505, 0.094, 0.141, -0.271, -0.061, 0.014);
  for (const s of [-1, 1]) arc(0.324 * s, 0.631, 0, 0.493 * s, -0.602, 0.005, 0.012);

  const mist = new T.MeshBasicMaterial({ color: 0xc2ecfa, transparent: true, opacity: 0.75, depthWrite: false });
  const drops = new T.InstancedMesh(new T.IcosahedronGeometry(0.009, 0), mist, 51);
  const stamp = new T.Matrix4();
  drops.frustumCulled = false;
  water.add(drops);
  return {
    update(x: number, z: number) {
      water.visible = Math.hypot(x - statue.position.x, z - statue.position.z) < 29;
      if (!water.visible) return;
      const time = U.uTime.value;
      mist.opacity = 0.76 - 0.48 * U.uNight.value;
      for (let i = 0; i < drops.count; i++) {
        const side = (i % 3) - 1;
        const t = (time * (side ? 3 : 4) + i * 0.38196) % 1;
        const angle = i * 2.39;
        const spread = t * (side ? 0.235 : 0.093);
        stamp.makeScale(1, 1 + t * 1.6, 1);
        stamp.setPosition(
          side * 0.817 + (side ? 0 : -0.142) + spread * Math.cos(angle),
          (side ? 0.068 : 2.243) + (side ? 0.597 : 0.325) * t * (1 - t),
          (side ? 0 : 0.026) + spread * Math.sin(angle),
        );
        drops.setMatrixAt(i, stamp);
      }
      drops.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      water.removeFromParent();
      for (const jet of jets) jet.geometry.dispose();
      drops.geometry.dispose();
      drops.dispose();
      mist.dispose();
      stream.dispose();
      patina.dispose();
    },
  };
}
