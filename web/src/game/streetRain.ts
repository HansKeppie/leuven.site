import * as T from 'three';
import { U, shopUniforms, ROOM_MASK } from '../engine/env.ts';
import { rainCover } from '../engine/rainCover.ts';

// Drop centres repeat in a camera-relative volume. Both ends of a streak
// share the same wrap offset so crossing a boundary never draws a long line.
export function streetRain(scene: T.Scene) {
  const count = 14000;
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
        clock: U.uTime,
        rain: U.uShower,
        night: U.uNight,
        torch: U.uTorch,
        aim: U.uTorchDir,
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
    uniform float clock,rain,night;
    uniform vec4 torch,bus;
    uniform vec3 aim;
    attribute vec4 seed;
    varying vec2 v;
    varying vec3 light;
    void main(){
      vec3 velocity=vec3(1.7+.6*seed.x,-9.-5.*seed.w,.55);
      vec3 delta=mod(seed.xyz*26.+velocity*clock-cameraPosition,26.)-13.;
      vec3 world=delta+cameraPosition;
      // Keep the concourse dry while rain remains visible through the doorway.
      vec2 station=world.xz-vec2(1057.69,-169.61);
      vec2 hall=vec2(dot(station,vec2(.24683,.96908)),dot(station,vec2(.96908,-.24683)));
      vec2 fromBus=world.xz-bus.xy;
      bool aboard=dot(bus.zw,bus.zw)>.5 && abs(dot(bus.zw,fromBus))<6.12 && abs(dot(vec2(bus.w,-bus.z),fromBus))<1.34;
      if(aboard || underCover(world) || shopOpening(world) || (abs(hall.x)<11.16 && hall.y>0. && hall.y<19.5 && world.y<45.1)){
        gl_Position=vec4(2.,2.,2.,1.);
        return;
      }
      float d=length(delta);
      vec4 view=viewMatrix*vec4(world+position.y*velocity*(.004+.005*seed.w),1.);
      view.x+=position.x*max(.003,d*.00084);
      gl_Position=projectionMatrix*view;
      v=position.xy;
      vec3 beam=world-torch.xyz;
      float cone=smoothstep(.86,.99,dot(normalize(beam),aim))*torch.w/(25.+dot(beam,beam));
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
    shelter(pos?: { x: number; z: number; heading: number }, indoors = false) {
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
      drops.visible = U.uShower.value > 0.01;
      // All three rivulet speeds repeat after twelve seconds. Pause the
      // clock under reduced motion, keeping the wet highlights in place.
      if (drops.visible && !still) U.uPaneTime.value = (U.uPaneTime.value + dt) % 12;
      geometry.instanceCount = Math.floor(count * U.uShower.value);
    },
    dispose() {
      drops.removeFromParent();
      geometry.dispose();
      drops.material.dispose();
      U.uShower.value = U.uPaneTime.value = 0;
      for (const foot of U.uFootfalls.value) foot.w = 0;
    },
  };
}
