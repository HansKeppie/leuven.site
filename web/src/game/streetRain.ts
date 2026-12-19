import { cabinRain, cabinUniforms, coverCabin } from '../engine/cabinRain.ts';
import * as T from 'three';
import { U, shopUniforms, ROOM_MASK, DIPPED_BEAM } from '../engine/env.ts';
import { rainCover, visibleRain } from '../engine/rainCover.ts';

// Drop centres repeat in a camera-relative volume. Both ends of a streak
// share the same wrap offset so crossing a boundary never draws a long line.
export function streetRain(scene: T.Scene) {
  const count = 14000;
  const drift = new T.Vector2(), fall = { value: 0 };
  const geometry = new T.InstancedBufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3));
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  geometry.setAttribute(
    'seed',
    new T.InstancedBufferAttribute(
      Float32Array.from({ length: count * 4 }, () => Math.random()),
      4,
    ),
  );
  const drops = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      uniforms: {
        ...shopUniforms,
        ...cabinUniforms,
        clock: fall,
        rain: U.uShower,
        uAwningFloor: U.uAwningFloor,
        uRainSlope: U.uRainSlope,
        drift: { value: drift },
        night: U.uNight,
        torch: U.uTorch,
        aim: U.uTorchDir,
        uDipped: U.uDipped,
        bus: { value: new T.Vector4(0, 0, 0, 0) },
      },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader: `
    ${ROOM_MASK}
    ${rainCover}
    ${cabinRain}
    ${DIPPED_BEAM}
    uniform float clock,rain,night;
    uniform vec2 drift;
    uniform vec4 torch,bus;
    uniform vec3 aim;
    attribute vec4 seed;
    varying vec2 v;
    varying vec3 light;
    void main(){
      float speed=9.+5.*seed.w;
      vec2 sideways=uRainSlope*11.5;
      vec3 velocity=vec3(sideways.x,-speed,sideways.y);
      vec3 delta=mod(seed.xyz*26.+vec3(drift.x,-speed*clock,drift.y)-cameraPosition,26.)-13.;
      vec3 world=delta+cameraPosition;
      vec2 fromBus=world.xz-bus.xy;
      bool aboard=dot(bus.zw,bus.zw)>.5 && abs(dot(bus.zw,fromBus))<6.12 && abs(dot(vec2(bus.w,-bus.z),fromBus))<1.34;
      if(aboard || inCabin(world) || underCover(world) || shopOpening(world)){
        gl_Position=vec4(2.,2.,2.,1.);
        return;
      }
      float d=length(delta);
      vec4 view=viewMatrix*vec4(world+position.y*velocity*(.004+.005*seed.w),1.);
      view.x+=position.x*max(.003,d*.00084);
      gl_Position=projectionMatrix*view;
      v=position.xy;
      vec3 beam=world-torch.xyz;
      vec3 dir=normalize(beam);
      float axis=dot(dir,aim);
      float spot=uDipped>0. ? dippedBeam(dir,aim,axis) : smoothstep(.86,.99,axis);
      float cone=spot*torch.w/(25.+dot(beam,beam));
      light=vec3(.62,.77,.94)*(.56-.38*night)+vec3(1.,.88,.6)*cone;
      light*=smoothstep(.65,2.4,d)*(1.-smoothstep(6.,13.,d))*(.19+.23*seed.w)*sqrt(rain);
    }`,
      fragmentShader: `
    varying vec2 v;
    varying vec3 light;
    void main(){gl_FragColor=vec4(light,(1.-abs(v.x))*(1.-v.y*v.y));}`,
    }),
  );
  drops.name = 'Street rain';
  drops.frustumCulled = false;
  scene.add(drops);
  let elapsed = 0,
    step = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {
    mesh: drops,
    shelter(pos?: { x: number; z: number; heading: number }, indoors = false, car?: { body: T.Object3D; slot: number }) {
      coverCabin(drops.visible ? car : undefined);
      if (indoors) drops.visible = false;
      const cover = drops.material.uniforms.bus.value;
      if (pos) cover.set(pos.x, pos.z, Math.sin(pos.heading), Math.cos(pos.heading));
      else cover.set(0, 0, 0, 0);
    },
    footprint(x: number, z: number, yaw: number, side: number, speed: number) {
      if (reduced) return;
      const footprints = U.uFootfalls.value;
      footprints[step].set(
        x + Math.cos(yaw) * side,
        z + Math.sin(yaw) * side,
        U.uTime.value,
        Math.min(1, 0.48 + speed * 0.1),
      );
      step = (step + 1) % footprints.length;
    },
    update(dt: number, mode: string, localRain: number, still = reduced) {
      elapsed += dt;
      const strength =
        mode === 'live'
          ? localRain
          : mode === 'clear'
            ? 0
            : mode === 'rain'
              ? 1
              : T.MathUtils.clamp(0.38 + 0.38 * Math.sin(elapsed * 0.071) + 0.21 * Math.sin(elapsed * 0.123), 0, 1);
      U.uShower.value = T.MathUtils.damp(U.uShower.value, strength, 2.4, dt);
      drops.visible = U.uShower.value > visibleRain;
      // Integrate horizontal displacement instead of scaling elapsed
      // time by the latest forecast. A change of wind cannot jump a drop.
      // Retain the last footprint while the paving dries.
      if (drops.visible) U.uRainSlope.value.copy(U.uWind.value).multiplyScalar(Math.min(0.47, 0.78 * U.uWave.value));
      if (drops.visible && !still) {
        fall.value = (fall.value + dt) % 3600;
        drift.addScaledVector(U.uRainSlope.value, 11.5 * dt);
        drift.set(drift.x % 26, drift.y % 26);
      }
      // All three rivulet speeds repeat after twelve seconds. Pause the
      // clock under reduced motion, keeping the wet highlights in place.
      if (drops.visible && !still) U.uPaneTime.value = (U.uPaneTime.value + dt) % 12;
      geometry.instanceCount = Math.floor(count * U.uShower.value);
      return strength;
    },
    dispose() {
      coverCabin();
      drops.removeFromParent();
      geometry.dispose();
      drops.material.dispose();
      U.uRainSlope.value.set(0, 0);
      U.uShower.value = U.uPaneTime.value = 0;
      for (const foot of U.uFootfalls.value) foot.w = 0;
    },
  };
}
