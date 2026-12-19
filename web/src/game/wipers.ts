import * as T from 'three';
import { U } from '../engine/env.ts';
import { rainCover, visibleRain } from '../engine/rainCover.ts';
import { finish, propModel } from './livingFinish.ts';

// Metres in the plane of the glass, measured left and uphill from its sill.
const pivots = [0.085, -0.61];
const sill = 0.036,
  heel = 0.066,
  tip = 0.679;
const rest = 0.098,
  arc = 1.56;
const out = 0.64,
  back = 0.72,
  stroke = out + back;

export function bladeAngle(seconds: number) {
  const phase = seconds < out ? seconds / out : Math.max(0, (stroke - seconds) / back);
  return rest + arc * (0.5 - 0.5 * Math.cos(Math.PI * phase));
}

// Invert the crank motion once per bead. The shader needs only the times
// the rubber crosses this point on the outward and return strokes.
export function bladePass(x: number, y: number) {
  for (const pivot of pivots) {
    const dx = x - pivot,
      dy = y - sill;
    const r = Math.hypot(dx, dy),
      a = Math.atan2(dy, dx) - rest;
    if (r >= heel && r <= tip && a >= 0 && a <= arc) return Math.acos(1 - (2 * a) / arc) / Math.PI;
  }
  return -1;
}

function blade() {
  const m = propModel(false);
  const dark = '#151c21';
  m.paint(new T.CylinderGeometry(0.019, 0.019, 0.034, 12).rotateX(Math.PI / 2).translate(0, 0, 0.017), dark);
  m.rod([0, 0, 0.026], [0.112, 0.012, 0.038], 0.01, dark);
  m.rod([0.112, 0.012, 0.038], [0.367, 0, 0.023], 0.007, '#384449');
  m.box(0.367, 0, 0.017, 0.041, 0.019, 0.018, dark);
  m.box((tip + heel) / 2, 0, 0.011, tip - heel, 0.013, 0.008, '#273236');
  m.box((tip + heel) / 2, 0, 0.005, tip - heel, 0.006, 0.009, dark, finish.rubber);
  return m.finish();
}

const count = 1240;
function drops(height: number, halfBottom: number, halfTop: number) {
  const geometry = new T.InstancedBufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3));
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  const beads = [];
  // Two narrow strips in the same batch carry the collected water.
  for (const x of pivots) beads.push(x, sill, -1, 0);
  let seed = 391;
  function sample() {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  }
  for (let i = 0; i < count; i++) {
    const y = 0.015 + (height - 0.03) * sample();
    const x = (2 * sample() - 1) * (T.MathUtils.lerp(halfBottom, halfTop, y / height) - 0.014);
    beads.push(x, y, 0.00165 + 0.0048 * sample() ** 3, bladePass(x, y));
  }
  geometry.setAttribute('bead', new T.InstancedBufferAttribute(new Float32Array(beads), 4));
  geometry.boundingSphere = new T.Sphere(new T.Vector3(0, height / 2, 0), Math.hypot(halfBottom, height / 2));
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: {
      wet: U.uShower,
      night: U.uNight,
      uAwningFloor: U.uAwningFloor,
      clock: { value: 0 },
      previous: { value: 0 },
      angle: { value: rest },
      mode: { value: 0 },
    },
    vertexShader: `
    ${rainCover}
    attribute vec4 bead;
    uniform float clock,previous,angle,wet,mode;
    varying vec2 uvDrop;
    varying float ridge,opacity;
    void main(){
      vec2 p=bead.xy;
      uvDrop=position.xy;
      opacity=1.;
      ridge=bead.z<0.?1.:0.;
      if(ridge>0.){
        // The upper ridge drains before the blade collects a smaller
        // ridge on its return. Reuse the strip for the second reversal.
        bool falling=clock>${out + 0.32};
        float dir=falling?-1.:1.;
        float turn=clock-(falling?${stroke}:${out});
        float t=clamp(turn,0.,.32);
        float a=turn>0.?(falling?${rest}:${rest + arc})+dir*t*.085:angle;
        vec2 axis=vec2(cos(a),sin(a));
        float r=mix(${heel},${tip},.5+.5*position.x);
        p+=axis*r+vec2(-axis.y,axis.x)*dir*(.009+.003*position.y);
        p.y-=t*t*(falling?.18:.32);
        float gather=falling?.72*smoothstep(-.4,-.08,turn):smoothstep(.06,.48,clock);
        opacity=mode>0.?gather*(1.-smoothstep(0.,.32,turn)):0.;
      }else{
        float f=bead.w;
        if(f>=0. && mode!=0.){
          float first=f*${out},last=${stroke}-f*${back};
          float elapsed=clock-(clock>=last?last:first);
          if(clock<first) elapsed=previous>0.?clock+previous-last:1000.;
          opacity=mode<0.?0.:smoothstep(.04,.44+bead.z*78.,elapsed*wet);
        }
        p+=position.xy*bead.z*sqrt(opacity);
      }
      vec4 local=vec4(p,.002,1.);
      if(opacity<=0.||underCover((modelMatrix*local).xyz)){gl_Position=vec4(2.,2.,2.,1.);return;}
      gl_Position=projectionMatrix*modelViewMatrix*local;
    }`,
    fragmentShader: `
    varying vec2 uvDrop;
    varying float ridge,opacity;
    uniform float night,wet;
    void main(){
      float d=mix(length(uvDrop),abs(uvDrop.y),ridge);
      float edge=clamp(fwidth(d),.05,.95);
      float cover=1.-smoothstep(1.-edge,1.+edge,d);
      float glint=1.-smoothstep(.1,.45+.25*edge,length(vec2(uvDrop.x*(1.-ridge)+.2,uvDrop.y+.42)));
      float rim=smoothstep(.19,.89,uvDrop.y)*smoothstep(.24,.91,d);
      vec3 sky=mix(vec3(.71,.86,1.),vec3(.17,.33,.51),night);
      float a=cover*opacity*min(1.,wet*2.)*(.42+.37*glint+.17*rim);
      gl_FragColor=vec4(sky*(.072+.96*rim+1.56*glint),a);
    }`,
  });
  // The actor shadow pass replaces materials with an opaque depth shader.
  // Its raw unit quad would cast a square shadow over the whole cabin.
  material.allowOverride = false;
  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'Windscreen water';
  mesh.renderOrder = 2;
  mesh.visible = false;
  return mesh;
}

export function wipers(glass: T.Mesh, metal: T.Material) {
  const pos = glass.geometry.attributes.position;
  const point = (i: number) => new T.Vector3().fromBufferAttribute(pos, i);
  const base = point(0).lerp(point(1), 0.5);
  const left = point(0).sub(base);
  const uphill = point(3).lerp(point(2), 0.5).sub(base);
  const film = drops(uphill.length(), left.length(), point(2).distanceTo(point(3)) / 2);
  const frame = new T.Group();
  const normal = left.normalize().clone().cross(uphill.normalize());
  frame.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(left, uphill, normal));
  frame.position.copy(base);
  const strip = blade();
  const arms = pivots.map((x) => {
    const mesh = new T.Mesh(strip, metal);
    mesh.name = 'Wiper';
    mesh.position.set(x, sill, 0);
    mesh.rotation.z = rest;
    frame.add(mesh);
    return mesh;
  });
  frame.add(film);
  glass.add(frame);
  let time = 0;
  return {
    mesh: film,
    update(dt: number, driving: boolean, still: boolean, mini: boolean, near: boolean) {
      const wet = U.uShower.value;
      frame.visible = near;
      film.visible = near && wet > visibleRain;
      const motor = driving && !still && near;
      const uniforms = film.material.uniforms;
      if (!motor) {
        uniforms.previous.value = time = 0;
      } else if (time > 0 || wet > 0.1) {
        time += dt;
        const period = stroke + 0.4 + 4.4 * (1 - wet) ** 2;
        if (wet <= 0.1 && time >= stroke) {
          uniforms.previous.value = time = 0;
        } else if (time >= period) {
          uniforms.previous.value = period;
          time -= period;
        }
      }
      const angle = bladeAngle(time);
      for (const arm of arms) arm.rotation.z = angle;
      uniforms.mode.value = !driving ? 0 : still ? -1 : 1;
      uniforms.clock.value = time;
      uniforms.angle.value = angle;
      film.geometry.instanceCount = 2 + (mini ? count / 2 : count);
    },
    dispose() {
      frame.removeFromParent();
      strip.dispose();
      film.geometry.dispose();
      film.material.dispose();
    },
  };
}
