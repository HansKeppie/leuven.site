import * as T from 'three';
import { stationArch } from '../engine/rainCover.ts';

type Foot = 'left' | 'right';

// The marble in leuvenPaving starts at the main arch, 32 mm above terrain.
const { yaw } = stationArch;
const alongX = Math.cos(yaw), alongZ = -Math.sin(yaw);
const limit = 6;

export function stationPrints(scene: T.Scene, floor: (x: number, z: number) => number) {
  const trail = new T.Group();
  trail.name = 'Station Leuven · wet soles';
  const geometry = new T.PlaneGeometry(0.142, 0.304).rotateX(-Math.PI / 2);
  const marks = Array.from({ length: limit }, () => {
    const mesh = new T.Mesh(geometry, new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { wet: { value: 0 } },
      vertexShader: `
        varying vec2 p;
        void main(){
          p = (uv - .5) * vec2(.142,.304);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec2 p;
        uniform float wet;
        void main(){
          float toe = length((p - vec2(.004,.058)) * vec2(1.,.66)) - .055;
          float heel = length((p + vec2(.006,.086)) * vec2(1.,.81)) - .043;
          float edge = min(toe,heel);
          float aa = max(.001, fwidth(edge));
          float mask = 1. - smoothstep(-aa,aa,edge);
          float grooves = abs(fract((p.y+.39*abs(p.x))/.029)-.5);
          float tread = smoothstep(.08,.2,grooves);
          float glint = smoothstep(-.012,-.003,edge) * (.44 + .48*smoothstep(-.015,.035,-p.x));
          gl_FragColor = vec4(mix(vec3(.006,.011,.018),vec3(.39,.5,.56),glint),
                              wet * mask * (.48+.52*tread));
        }`,
    }));
    mesh.visible = false;
    trail.add(mesh);
    return { mesh, age: 0, strength: 0 };
  });
  scene.add(trail);
  let next = 0, remaining = 0, damp = 0, idle = 0;
  let previous: Foot | undefined;
  const ankle = new T.Vector3();

  return {
    update(dt: number, x: number, z: number, facing: number, rain: number, walking: boolean,
      step?: Foot, model?: { root: T.Object3D; footfall?: Foot }) {
      if (trail.visible) {
        trail.visible = false;
        for (const mark of marks) {
          if (!mark.mesh.visible) continue;
          mark.age += dt;
          mark.mesh.material.uniforms.wet.value = mark.strength * (1 - T.MathUtils.smoothstep(mark.age, 2, 9));
          if (mark.age >= 9) mark.mesh.visible = false;
          else trail.visible = true;
        }
      }
      idle += dt;
      const dx = x - stationArch.x, dz = z - stationArch.z;
      if (!walking || Math.abs(dx) > 16 || Math.abs(dz) > 16) {
        remaining = 0;
        previous = undefined;
        return;
      }
      if (idle > 8) remaining = 0;
      const animated = model?.root.visible ? model.footfall : undefined;
      // Use heel strikes in chase view. In first person the body sleeps,
      // so use the same alternating step as the footstep sound.
      const foot = animated ? (animated !== previous ? animated : undefined) : step;
      previous = animated;
      if (!foot) return;
      idle = 0;
      const d = dx * alongZ - dz * alongX;
      const u = Math.abs(dx * alongX + dz * alongZ);
      if (d < 0) {
        remaining = rain > .12 && u < 11 ? limit : 0;
        damp = Math.sqrt(rain);
        return;
      }
      if (!remaining || d > 10 || u > (d < 1 ? 1.85 : 9)) return;
      const mark = marks[next];
      next = (next + 1) % limit;
      const lateral = foot === 'left' ? -.105 : .105;
      const joint = animated && model?.root.getObjectByName(foot === 'left' ? 'ikfootL' : 'ikfootR');
      const c = Math.cos(facing), s = Math.sin(facing);
      if (joint) {
        joint.getWorldPosition(ankle);
        x = ankle.x - s * .06;
        z = ankle.z - c * .06;
      } else {
        x += lateral * c;
        z -= lateral * s;
      }
      mark.mesh.position.set(x, floor(x, z) + .043, z);
      mark.mesh.rotation.y = facing;
      mark.mesh.scale.x = Math.sign(-lateral);
      mark.strength = damp * (.16 + .1 * remaining--);
      mark.age = 0;
      mark.mesh.material.uniforms.wet.value = mark.strength;
      mark.mesh.visible = trail.visible = true;
    },
    dispose() {
      trail.removeFromParent();
      geometry.dispose();
      for (const mark of marks) mark.mesh.material.dispose();
    },
  };
}
