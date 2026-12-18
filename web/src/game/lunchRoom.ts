import { Group, MathUtils, type Material, type Vector2, type MeshStandardMaterial, type Object3D } from 'three';
import { lunchRoom, lunchPlan } from '../../../shared/lukemieke.ts';
import { U } from '../engine/env.ts';
import type { Point } from '../../../shared/game.ts';

// Hinge at the right jamb. Open before the leading shoulder gets to
// the handle. The glass, lettering and pull follow the same pivot.
export function lunchSwing(p: Point) {
  const { u, d } = lunchRoom.local(p);
  const approach = Math.hypot(d, Math.max(0, Math.abs(u) - 0.28) * 1.6);
  return -Math.PI * 0.5 * (1 - MathUtils.smoothstep(approach, 1.34, 2.77));
}
const jamb = { x: -1.313, z: 0.15 };
export function glassDoor(model: Object3D, rail: Vector2) {
  const hinge = new Group();
  hinge.position.set(jamb.x, 0, jamb.z);
  hinge.name = 'Lukemieke hinge';
  model.add(hinge);
  for (const name of ['Lukemieke_Door', 'Lukemieke_Pane']) {
    const part = model.getObjectByName(name)!;
    part.position.sub(hinge.position);
    hinge.add(part);
  }
  return (visitor: Point) => {
    const angle = lunchSwing(visitor);
    if (angle === hinge.rotation.y) return;
    hinge.rotation.y = angle;
    // Unit vector from jamb to handle, in the floor's local xz plane.
    rail.set(-Math.cos(angle), Math.sin(angle));
  };
}

// The strip of light tracks the angle of the glass, with parallax along
// its length. Keep the existing street reflection underneath.
export function doorReflection(surface: Material, rail: Vector2) {
  const windows = surface.onBeforeCompile;
  surface.customProgramCacheKey = () => 'Lukemieke swinging glass';
  surface.onBeforeCompile = function (shader, renderer) {
    windows.call(this, shader, renderer);
    shader.uniforms.uRail = { value: rail };
    shader.vertexShader =
      'varying vec3 vDoorLight;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      vec3 toEye = -(modelViewMatrix * vec4(position,1.)).xyz;
      vDoorLight = vec3(${jamb.x}-position.x,position.y,dot(toEye,modelViewMatrix[0].xyz));`,
      );
    shader.fragmentShader =
      'varying vec3 vDoorLight; uniform vec2 uRail;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float side = vDoorLight.z / max(length(vViewPosition), .01);
      float centre = 1.032 + .91*uRail.y + .115*side;
      float offset = vDoorLight.x - centre + .053*(vDoorLight.y-1.6);
      float pixel = max(.001, fwidth(offset));
      float bar = 1.-smoothstep(.006,.026+pixel,abs(offset));
      float rim = 1.-smoothstep(.001,.007+pixel,abs(offset-.044));
      float soft = 1.-smoothstep(.0,.125,abs(offset));
      float gleam = (.8*bar+.34*rim+.17*soft)*(.016/max(.016,pixel))
                      *(1.-smoothstep(.18,1.44,abs(vDoorLight.y-1.67)));
      vec3 tint = mix(vec3(1.48,1.79,1.98),vec3(1.41,.84,.39),uLitWindows);
      outgoingLight += gleam*tint;
      diffuseColor.a += .19*gleam;
      #include <opaque_fragment>`,
      );
  };
}

export function lunchLight(surface: MeshStandardMaterial, rail: Vector2) {
  surface.customProgramCacheKey = () => 'Lukemieke tiled aisle';
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.uRail = { value: rail };
    shader.uniforms.uLamps = U.uLamps;
    shader.uniforms.uGrain = U.uNoise;
    shader.vertexShader =
      'varying vec3 vLunch;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLunch=position;');
    shader.fragmentShader =
      'varying vec3 vLunch; uniform vec2 uRail; uniform float uLamps; uniform sampler2D uGrain;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      vec3 p=vLunch-vec3(0.,${lunchPlan.floor},0.);
      float bay=clamp(floor((-p.z-.315)/2.31),p.x>0.?0.:1.,2.);
      vec2 q=abs(vec2(abs(p.x)-1.87,p.z+1.47+bay*2.31));
      float shade=.56+.44*smoothstep(0.,.49,min(2.76-abs(p.x),p.z+10.96));
      float grain=texture2D(uGrain,(p.xz+p.y*vec2(.17,1.))*vec2(.38,2.08)).r;
      if(abs(p.y)<.002){
        // Contact under the rail, plus the soft shadow cast into the aisle.
        if (p.x < -1.0 && p.z > -1.52) {
          vec2 fromJamb=p.xz-vec2(${jamb.x},${jamb.z});
          vec2 foot=fromJamb-uRail*clamp(dot(fromJamb,uRail),0.,1.198);
          vec2 penumbra=fromJamb+mix(vec2(.044,.17),vec2(-.049,-.052),uLamps);
          penumbra-=uRail*clamp(dot(penumbra,uRail),0.,1.198);
          float contact=1.-smoothstep(.028,.102,length(foot));
          float castRail=1.-smoothstep(.026,.154,length(penumbra));
          shade*=(1.-.52*contact)*(1.-(.43-.16*uLamps)*castRail);
        }
        // Narrow bands of small blue and red squares between cream tiles.
        vec2 uv=vec2(p.x-p.z,p.x+p.z)*2.699;
        float strip=mod(floor(uv.y),5.);
        bool mosaic=strip<1.;
        vec2 cell=mosaic?uv*2.:uv;
        vec2 f=abs(fract(cell)-.5);
        float grout=1.-smoothstep(.461,.499,max(f.x,f.y));
        float alt=mod(floor(cell.x)+floor(cell.y),2.);
        vec3 tile=mosaic?mix(vec3(.35,.47,.54),vec3(.58,.315,.249),alt):vec3(.924,.887,.835);
        diffuseColor.rgb=tile*(.56+.44*grout)*(.89+.21*texture2D(uGrain,floor(cell)*.21).r);
        float legs=length(vec2(abs(q.x-.355)-.167,abs(q.y-.563)-.159));
        float base=length(max(q-vec2(.53,.71),0.));
        shade*=(.45+.55*smoothstep(.018,.138,legs))*(.51+.49*smoothstep(0.,.59,base));
        shade*=.64+.36*smoothstep(.04,.44,abs(p.z+7.46)+max(0.,1.02-abs(p.x-.37)));
      }
      // Contact shadows under the four stoneware feet, napkins and handles.
      if(p.x>1.47 && p.z< -8. && p.y>1.062 && p.y<1.097){
        vec2 tray=vec2(p.x-1.938,p.z+8.413+.593*clamp(floor((-p.z-8.1165)/.593),0.,3.));
        float foot=smoothstep(.117,.228,length(tray));
        float linen=length(max(abs(tray-vec2(-.022,.263))-vec2(.182,.044),0.));
        if(p.y<1.066)shade*=(.34+.66*foot)*(.59+.41*smoothstep(.0,.018,linen));
        else if(p.y<1.074)shade*=.56+.44*smoothstep(.007,.032,abs(tray.y-.263));
      }
      float wood=1.-smoothstep(.76,.80,p.y);
      diffuseColor.rgb*=shade*mix(.947+.096*grain,.76+.44*grain,wood);
      float well=(1.-uLamps)*smoothstep(6.7,8.4,-p.z);
      if(p.y>3.37 && p.y<3.44 && -p.z>7.54) totalEmissiveRadiance+=vec3(.78,.88,.99)*well;
      float sun=(1.-uLamps)*(1.-smoothstep(.0,7.,-p.z));
      float pool=min(length(vec3(q,p.y-2.)),length(vec3(p.x-1.69,p.y-2.,abs(p.z+9.285)-.875)));
      float glow=(.74+.39*uLamps)*(1.-smoothstep(.02,2.58,pool));
      totalEmissiveRadiance+=diffuseColor.rgb*(vec3(.22,.19,.17)+vec3(1.,.72,.44)*glow+vec3(.52,.56,.63)*(sun+.79*well));
      `,
      );
  };
}
