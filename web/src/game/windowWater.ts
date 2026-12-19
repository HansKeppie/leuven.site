import * as T from 'three';
import { U } from '../engine/env.ts';
import { rainCover, visibleRain } from '../engine/rainCover.ts';

const count = 196,
  runners = 10;
const clamp = T.MathUtils.clamp;
type Drop = { x: number; y: number; r: number; age: number; vx: number; vy: number; phase: number };

// Metres from the top rear corner of the glass, down and towards the
// windscreen. Small pinned beads grow back after a rivulet collects them.
export function windowWater() {
  let seed = 59;
  function sample() {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  }
  const beads: Drop[] = [];
  let width = 0,
    height = 0,
    previous = 0,
    force = 0;
  function reset(p: Drop, run: boolean, start: boolean) {
    p.x = 0.035 + sample() * (width - 0.07);
    p.y = run && !start ? 0.028 : 0.028 + (height - 0.056) * sample() ** (run ? 1 : 1.65);
    p.r = run ? 0.005 + 0.0027 * sample() : 0.0013 + 0.0028 * sample();
    p.age = start ? 1 : -sample() * 1.8;
    p.vx = 0;
    p.vy = 0;
    p.phase = sample() * Math.PI * 2;
  }
  return {
    beads,
    start(w: number, h: number, speed: number) {
      width = w;
      height = h;
      previous = speed;
      force = 0;
      seed = 59;
      for (let i = 0; i < count; i++) reset((beads[i] ??= {} as Drop), i < runners, true);
    },
    step(dt: number, speed: number, size: number, still: boolean) {
      const delta = speed - previous;
      previous = speed;
      if (dt <= 0 || still) return;
      dt = Math.min(dt, 0.08);
      force = T.MathUtils.damp(force, clamp(-delta / dt, -8, 8), 11, dt);
      for (let i = 0; i < size; i++) {
        const p = beads[i];
        p.age = Math.min(p.age + dt, 1);
        if (i >= runners || p.age < 0) continue;
        const slip = 0.014 * Math.sin(28 * p.y + p.phase) + 0.008 * Math.cos(61 * p.y - p.phase);
        p.vx = T.MathUtils.damp(p.vx, slip + 0.012 * force, 12, dt);
        p.vy = T.MathUtils.damp(p.vy, 0.06 + 34 * (p.r - 0.004), 8, dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.x < 0.025 || p.x > width - 0.025 || p.y > height - 0.023) {
          reset(p, true, false);
          continue;
        }
        // Keep the combined volume until surface tension sheds the excess.
        for (let j = runners; j < size; j++) {
          const q = beads[j];
          const dx = q.x - p.x;
          if (Math.abs(dx) > 0.016 || q.age < 0.5) continue;
          if (dx * dx + (q.y - p.y) ** 2 < (p.r + q.r) ** 2) {
            p.r = Math.min(0.0095, Math.cbrt(p.r ** 3 + q.r ** 3));
            reset(q, false, false);
          }
        }
      }
    },
  };
}

// One small transparent pass follows the actual pane as the door swings.
// Leave the glass material shared by the rest of the fleet untouched.
export function driverWindow() {
  const film = windowWater();
  const geometry = new T.InstancedBufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3));
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  const beads = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(T.DynamicDrawUsage);
  const drift = new T.InstancedBufferAttribute(new Float32Array(count), 1).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('bead', beads);
  geometry.setAttribute('drift', drift);
  const top = new T.Vector3(),
    down = new T.Vector3();
  const mesh = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      uniforms: {
        topRear: { value: top },
        down: { value: down },
        uAwningFloor: U.uAwningFloor,
        night: U.uNight,
        wet: U.uShower,
      },
      vertexShader: `
      ${rainCover}
      uniform vec3 topRear,down;
      attribute vec4 bead;
      attribute float drift;
      varying vec3 drop;
      void main(){
        float r=bead.z;
        float y=mix(-bead.w-r,r,position.y);
        vec3 p=topRear+vec3(bead.x+position.x*r+drift*y,0.,0.)+down*(bead.y+y);
        vec4 centre=modelMatrix*vec4(topRear+vec3(bead.x,0.,0.)+down*bead.y,1.);
        if(r<=0.||underCover(centre.xyz)){gl_Position=vec4(2.,2.,2.,1.);return;}
        drop=vec3(position.x,y/r,position.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }
    `,
      fragmentShader: `
      uniform float night,wet;
      varying vec3 drop;
      void main(){
        float d=length(drop.xy);
        float edge=clamp(fwidth(d),.04,.95);
        float lens=1.-smoothstep(1.-edge,1.+edge,d);
        float tail=(1.-smoothstep(.06,.32,abs(drop.x))) * smoothstep(.0,.68,drop.z) * (1.-smoothstep(-1.,-.6,drop.y));
        // Dome reflecting a sliver of sky above a darker street. The
        // lower edge collects light from the brighter half of the sky.
        float glint=1.-smoothstep(.08,.38+edge*.4,length(drop.xy-vec2(-.28,-.43)));
        float rim=smoothstep(.15,.83,drop.y)*smoothstep(.26,.86,d);
        vec3 sky=mix(vec3(.71,.86,1.),vec3(.17,.33,.51),night);
        vec3 tint=sky*(.08+1.07*rim+1.45*glint+.58*tail);
        float alpha=lens*(.36+.44*glint+.28*rim)+.32*tail;
        gl_FragColor=vec4(tint,alpha*min(1.,wet*1.65));
      }
    `,
    }),
  );
  mesh.name = 'Rain on driver window';
  mesh.renderOrder = 2;
  mesh.visible = false;
  let last: T.Object3D | undefined,
    frozen = false;
  function off() {
    mesh.visible = false;
    mesh.removeFromParent();
    last = undefined;
  }
  return {
    mesh,
    update(root: T.Object3D, eye: T.Vector3, speed: number, dt: number, still: boolean, mini: boolean) {
      if (U.uShower.value < visibleRain || root.position.distanceToSquared(eye) > 14 ** 2) return off();
      if (last !== root) {
        off();
        const pane = root.getObjectByName('Driver window') as T.Mesh | undefined;
        if (!pane) return;
        const pos = pane.geometry.attributes.position;
        top.fromBufferAttribute(pos, 3);
        down.fromBufferAttribute(pos, 0).sub(top);
        film.start(pos.getX(2) - top.x, down.length(), speed);
        down.normalize();
        pane.add(mesh);
        if (!pane.geometry.boundingSphere) pane.geometry.computeBoundingSphere();
        geometry.boundingSphere = pane.geometry.boundingSphere!.clone();
        mesh.visible = true;
        last = root;
        frozen = false;
      }
      const size = mini ? count / 2 : count;
      film.step(dt, speed, size, still);
      if (still && frozen && geometry.instanceCount === size) return;
      frozen = still;
      for (let i = 0; i < size; i++) {
        const p = film.beads[i];
        const radius = p.r * clamp(2 * p.age, 0, 1);
        beads.setXYZW(i, p.x, p.y, radius, Math.min(p.y - 0.018, p.vy * 0.31));
        drift.setX(i, p.vx / Math.max(0.18, p.vy));
      }
      geometry.instanceCount = size;
      beads.needsUpdate = drift.needsUpdate = true;
    },
    dispose() {
      off();
      geometry.dispose();
      mesh.material.dispose();
    },
  };
}
