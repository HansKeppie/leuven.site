import * as T from 'three';
import { chipShop, shopPoint } from '../../../shared/pepas.ts';
import { U } from '../engine/env.ts';

const tray = shopPoint(0.19, -4.269);

// The shop is sheltered. Even in a gust the air moves much more slowly
// over the counter than on the pavement, and mostly towards the opening.
export function draught(time: number, wind: number, rain: number) {
  const pulse = 0.5 + 0.5 * Math.sin(2.4 * time + 0.77 * Math.sin(1.38 * time));
  return 0.025 + (0.035 + wind * 0.088 + 0.056 * rain) * pulse * pulse;
}

export function chipSteam(prepare?: (mesh: T.Mesh) => Promise<unknown>) {
  const geometry = new T.InstancedBufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3));
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  geometry.instanceCount = 12;
  const time = { value: 0 },
    breeze = { value: 0 },
    strength = { value: 0 };
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time, breeze, strength, night: U.uNight },
    vertexShader: `
      uniform float time, breeze;
      varying vec2 p;
      varying float age, seed, outside;
      void main() {
        seed = float(gl_InstanceID);
        age = fract(time * (.65 + .11 * sin(seed*6.82)) + seed * .618034);
        float lift = age * (.41 + .066 * sin(seed*3.1));
        vec3 drift = vec3(.067*sin(seed*3.7),lift,.026*cos(seed*8.9));
        drift += vec3(-.2,0.,1.) * breeze * age*age;
        drift.x += .048 * age * cos(8.*lift + time*2.7 + seed);
        vec4 centre = modelViewMatrix * vec4(drift,1.);
        centre.xy += position.xy * vec2(.056 + .082*age,.088+.098*age);
        gl_Position = projectionMatrix * centre;
        outside = smoothstep(-6.07,-4.32,cameraPosition.x);
        p = position.xy;
      }`,
    fragmentShader: `
      uniform float time, strength, night;
      varying vec2 p;
      varying float age, seed, outside;
      void main() {
        float curl = .24 * sin(p.y*3.6 - time*3.2 + seed) * (1.-p.y*p.y);
        vec2 q = vec2((p.x + curl)*1.47,p.y);
        float fog = max(0.,1.-dot(q,q));
        float haze = fog*fog * smoothstep(0.,.16,age) * (1.-smoothstep(.23,1.,age));
        float light = mix(.38+.45*outside,1.,night);
        gl_FragColor = vec4(1.,.94,.83,haze * strength * light);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'Pepas · hot tray';
  mesh.position.set(0.19, 1.076, -4.269);
  mesh.visible = false;
  let requested = false;
  return {
    mesh,
    update(x: number, z: number, dt: number, reduced: boolean) {
      mesh.visible = false;
      if (reduced) return;
      const visit = chipShop.visit({ x, z });
      if (!visit) return;
      if (!visit.inside) {
        // Only the approach to the door needs this variant. Leave the mesh
        // hidden and let the normal first draw handle a failed warm-up.
        if (!requested && prepare) {
          requested = true;
          void prepare(mesh).catch(() => {});
        }
        return;
      }
      const distance = Math.hypot(x - tray.x, z - tray.z);
      if (distance >= 4) return;
      requested = true;
      mesh.visible = true;
      time.value += dt;
      breeze.value = draught(time.value, U.uWave.value, U.uShower.value);
      strength.value = 0.235 * (1 - T.MathUtils.smoothstep(distance, 2.1, 4));
    },
    dispose() {
      mesh.removeFromParent();
      geometry.dispose();
      material.dispose();
    },
  };
}
