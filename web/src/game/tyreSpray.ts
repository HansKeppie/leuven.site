import * as T from 'three';
import { U } from '../engine/env.ts';
import { rainCover, visibleRain } from '../engine/rainCover.ts';
import { wheelContacts } from './roadMotion.ts';

// Sample the same repeating red channel as the puddle pass. At a tyre
// contact we want the undiluted footprint, independent of camera distance.
function sample(image: Noise, u: number, v: number) {
  const width = image.width,
    height = image.height;
  const x = (u - Math.floor(u)) * width - 0.5,
    y = (v - Math.floor(v)) * height - 0.5;
  const col = Math.floor(x),
    row = Math.floor(y),
    a = x - col,
    b = y - row;
  const x0 = (col + width) % width,
    x1 = (col + 1) % width;
  const y0 = ((row + height) % height) * width,
    y1 = ((row + 1) % height) * width;
  const data = image.data;
  return (
    ((data[y0 + x0] * (1 - a) + data[y0 + x1] * a) * (1 - b) + (data[y1 + x0] * (1 - a) + data[y1 + x1] * a) * b) / 255
  );
}
type Noise = { width: number; height: number; data: Uint8Array };
export function waterDepth(image: Noise, x: number, z: number, rain: number) {
  if (rain <= visibleRain) return 0;
  const fine = sample(image, x * 0.63, z * 0.63) - 0.5;
  const basin = sample(image, x * 0.039, z * 0.039) + 0.32 * sample(image, z * 0.17, x * 0.17) + 0.15 * fine;
  return T.MathUtils.smoothstep(basin + rain * 0.116, 0.695, 0.84) * rain;
}

export const miniDrops = 240;
const capacity = 896;
type Trace = { frame: number; x: number; y: number; z: number; travel: number };
export function tyreSpray(scene: T.Scene) {
  const geometry = new T.InstancedBufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3));
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  const spawn = new T.InstancedBufferAttribute(new Float32Array(4 * capacity), 4).setUsage(T.DynamicDrawUsage);
  const launch = new T.InstancedBufferAttribute(new Float32Array(4 * capacity), 4).setUsage(T.DynamicDrawUsage);
  const streams = [spawn, launch];
  geometry.setAttribute('spawn', spawn);
  geometry.setAttribute('launch', launch);
  geometry.instanceCount = 0;
  const clock = { value: 0 };
  const mesh = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      forceSinglePass: true,
      side: T.DoubleSide,
      uniforms: { clock, night: U.uNight, uRainSlope: U.uRainSlope, uAwningFloor: U.uAwningFloor },
      vertexShader: `
      ${rainCover}
      uniform float clock,night;
      attribute vec4 spawn,launch;
      varying vec2 uvDrop;
      varying vec4 colour;
      void main(){
        float age=clock-spawn.w;
        vec3 velocity=launch.xyz;
        float fall=age*(velocity.y-4.905*age);
        if(age<0. || fall<0. || launch.w==0. || underCover(spawn.xyz)) {
          gl_Position=vec4(2.,2.,2.,1.); return;
        }
        // Keep the drop in world space after it leaves the moving tread.
        vec3 p=spawn.xyz + vec3(velocity.x*age,fall,velocity.z*age);
        velocity.y-=9.81*age;
        vec4 at=viewMatrix*vec4(p,1.);
        vec2 along=(mat3(viewMatrix)*velocity).xy;
        float streak=length(along);
        along=streak>.001 ? along/streak : vec2(0.,1.);
        // A narrow highlight in the centre of a soft, widening spray.
        float radius=.019+.019*launch.w+.082*age;
        uvDrop=position.xy;
        at.xy+=along*position.y*(radius+.019*streak)+vec2(-along.y,along.x)*position.x*radius;
        float opacity=launch.w*(1.-smoothstep(.28,1.,age*4.905/launch.y));
        colour=vec4(mix(vec3(.735,.851,.937),vec3(.249,.367,.502),night),opacity);
        gl_Position=projectionMatrix*at;
      }`,
      fragmentShader: `
      varying vec2 uvDrop;
      varying vec4 colour;
      void main(){
        float r=dot(uvDrop,uvDrop);
        float core=dot(uvDrop*vec2(4.5,1.9),uvDrop*vec2(4.5,1.9));
        float a=.12*(1.-smoothstep(0.,1.,r))+.55*(1.-smoothstep(0.,1.,core));
        gl_FragColor=vec4(colour.rgb,colour.a*a);
      }`,
    }),
  );
  mesh.name = 'Tyre spray';
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  const tracks = new WeakMap<object, Trace>();
  let frame = 0,
    head = 0,
    size = 0,
    limit = capacity,
    seed = 13477,
    end = 0,
    written = 0;
  // Independent launch speeds break up the regularly spaced tracks.
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function reset() {
    mesh.visible = false;
    head = size = 0;
    clock.value = end = 0;
    geometry.instanceCount = 0;
  }
  function launchAt(x: number, y: number, z: number, vx: number, vy: number, vz: number, alpha: number, t: number) {
    const birth = clock.value - t;
    spawn.setXYZW(head, x, y + 0.015, z, birth);
    launch.setXYZW(head, vx, vy, vz, alpha);
    end = Math.max(end, birth + vy / 4.905);
    head = (head + 1) % limit;
    if (size < limit) size++;
    written++;
  }
  function visit(root: T.Object3D, eye: T.Vector3, dt: number, noise: Noise, rain: number) {
    if (!root.visible || root.position.distanceToSquared(eye) > 22 * 22) return;
    const contacts = wheelContacts(root);
    if (!contacts) return;
    for (const w of contacts) {
      const x = w.px,
        y = w.ground,
        z = w.pz;
      const last = tracks.get(w);
      if (!last) {
        tracks.set(w, { frame, x, y, z, travel: 0 });
        continue;
      }
      if (last.frame === frame) continue;
      const dx = x - last.x,
        dz = z - last.z;
      const step = Math.hypot(dx, dz);
      const speed = step / dt;
      if (last.frame === frame - 1 && speed > 0.64 && speed < 45 && step < 2.8) {
        const angle = root.rotation.y + w.mesh.rotation.y;
        const c = Math.cos(angle),
          s = Math.sin(angle);
        const dir = dx * c - dz * s > 0 ? 1 : -1;
        const side = Math.sign(w.z);
        const energy = Math.min(1, speed / 9);
        // Space samples along the swept track to avoid bursts at low fps.
        const spacing = 0.073;
        let distance = spacing - last.travel;
        for (; distance <= step; distance += spacing) {
          const f = distance / step,
            px = last.x + dx * f,
            pz = last.z + dz * f;
          const depth = waterDepth(noise, px, pz, rain);
          if (depth < 0.12) continue;
          const out = side * (0.7 + 2.45 * random()) * energy;
          const back = -dir * energy * (0.21 + 2.41 * random());
          const lift = (0.62 + 1.56 * random()) * Math.sqrt(energy) * (0.45 + 0.55 * depth);
          const gain = depth * Math.min(0.93, energy * 1.41) * (0.42 + 0.58 * random());
          launchAt(
            px,
            last.y + (y - last.y) * f,
            pz,
            c * back + s * out,
            lift,
            c * out - s * back,
            gain,
            dt * (1 - f),
          );
        }
        last.travel = spacing + step - distance;
      } else last.travel = 0;
      last.frame = frame;
      last.x = x;
      last.y = y;
      last.z = z;
    }
  }
  return {
    mesh,
    update(
      cars: readonly T.Object3D[],
      driven: T.Object3D | undefined,
      eye: T.Vector3,
      dt: number,
      reduced: boolean,
      mini: boolean,
    ) {
      frame++;
      const rain = U.uShower.value,
        tex = U.uNoise.value;
      if (reduced || !tex || rain <= visibleRain || dt > 0.15) {
        reset();
        return;
      }
      if (dt <= 0) return;
      if (mini !== (limit === miniDrops)) {
        reset();
        limit = mini ? miniDrops : capacity;
      }
      clock.value += dt;
      if (clock.value >= end) reset();
      written = 0;
      const noise = tex.image as Noise;
      if (driven) visit(driven, eye, dt, noise, rain);
      for (const root of cars) if (root !== driven) visit(root, eye, dt, noise, rain);
      if (written) {
        // Only transfer the newly written span, split at the end of the ring.
        const count = Math.min(limit, written);
        const first = (head - count + limit) % limit;
        const span = Math.min(count, limit - first);
        for (const attr of streams) {
          attr.clearUpdateRanges();
          attr.addUpdateRange(first * 4, span * 4);
          if (span < count) attr.addUpdateRange(0, (count - span) * 4);
        }
        spawn.needsUpdate = launch.needsUpdate = true;
        geometry.instanceCount = size;
      }
      mesh.visible = size > 0;
    },
    dispose() {
      mesh.removeFromParent();
      mesh.material.dispose();
      geometry.dispose();
    },
  };
}
