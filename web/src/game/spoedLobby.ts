import { MathUtils, type MeshStandardMaterial, type Object3D } from 'three';
import type { Point } from '../../../shared/game.ts';
import { emergencyRoom, spoedPlan } from '../../../shared/spoed.ts';
import type { StreetView } from './roomVisibility.ts';

function distance(visitor: Point) {
  if (!emergencyRoom.nearby(visitor)) return Infinity;
  const { u, d } = emergencyRoom.local(visitor);
  return Math.hypot(Math.max(0, Math.abs(u) - 1.24) * 1.9, d - spoedPlan.door);
}

// Both panes and frames follow one continuous track. Hold the door for
// people arriving from either side, including those between network updates.
export function slidingDoors(model: Object3D) {
  const leaves = ['West', 'East'].map((side) =>
    ['Lobby', 'Screen'].map((kind) => model.getObjectByName(`Spoed_${side}_${kind}`)!),
  );
  let open = 0;
  let hold = 0;
  return ({
    visitor,
    eye,
    others,
    motionStep: dt = 0,
  }: Pick<StreetView, 'visitor' | 'eye' | 'others' | 'motionStep'>) => {
    let d = distance(visitor ?? eye);
    if (others?.size) {
      for (const p of others.values()) if (p.mode === 'walk') d = Math.min(d, distance(p));
    }
    hold = d < 3.42 ? 0.84 : dt > 0 ? Math.max(0, hold - dt) : 0;
    const target = hold > 0 ? 1 : 0;
    // At sprint speed, reach full clearance before the leading shoulder.
    // Saved links on the track and late arrivals cannot wait a frame.
    const clearance = 1 - MathUtils.smoothstep(d, 0.86, 2.92);
    open = dt > 0 ? Math.max(clearance, MathUtils.damp(open, target, target ? 7 : 3.75, dt)) : target;
    if (Math.abs(open - target) < 0.0001) open = target;
    const slide = 1.546 * MathUtils.smoothstep(open, 0, 1);
    for (let i = 0; i < leaves.length; i++) {
      for (const part of leaves[i]) part.position.x = i ? slide : -slide;
    }
  };
}

// Pools of light under the ceiling panels, with a continuous falloff at
// the skirting and soft contact beneath each row of moulded seats.
export function receptionLight(surface: MeshStandardMaterial) {
  surface.customProgramCacheKey = () => 'Spoed reception';
  surface.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 vLobby;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLobby=position;');
    shader.fragmentShader =
      'varying vec3 vLobby;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      vec3 p=vLobby-vec3(0.,${spoedPlan.floor},0.);
      vec2 spacing=vec2(3.60,2.403);
      vec2 rel=p.xz-vec2(-8.076,-21.658);
      vec2 delta=rel-spacing*clamp(floor(rel/spacing+.5),vec2(0.),vec2(3.));
      float light=.48+.38/(1.+dot(delta,delta)*.69);
      float edge=min(7.5-abs(p.x+2.35),4.77-abs(p.z+17.54));
      float shade=.68+.32*smoothstep(.04,.77,edge);
      if (p.y<.03){
        vec2 rows=p.xz+vec2(4.53,17.51);
        rows.y-=2.26*clamp(floor(rows.y/2.26+.5),-1.,1.);
        float seat=length(max(abs(rows)-vec2(1.224,.144),vec2(0.)));
        float side=length(max(abs(p.xz-vec2(4.361,-16.31))-vec2(.144,2.19),vec2(0.)));
        float desk=length(max(abs(p.xz-vec2(.25,-19.35))-vec2(2.26,.40),vec2(0.)));
        shade*=.47+.53*smoothstep(.035,.65,min(min(seat,side),desk));
      }
      diffuseColor.rgb*=shade;
      totalEmissiveRadiance+=diffuseColor.rgb*light*vec3(1.,.992,.965);`,
      );
  };
}

// The vans stay parked. Shade the concrete immediately below the chassis
// and wheels without another transparent quad or shadow-map pass.
export function bayLight(surface: MeshStandardMaterial) {
  surface.emissive.setRGB(0.055, 0.074, 0.078);
  surface.customProgramCacheKey = () => 'Spoed bay';
  surface.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 vBay;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBay=position;');
    shader.fragmentShader =
      'varying vec3 vBay;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      if(abs(vBay.y-${spoedPlan.floor})<.025 && vBay.x<-2.9) {
        vec2 p=abs(vec2(min(abs(vBay.x-(${spoedPlan.ambulances[0]})),abs(vBay.x-(${spoedPlan.ambulances[1]}))),
                        vBay.z-(${spoedPlan.vehicleDepth})));
        float chassis=length(max(p-vec2(.65,2.56),vec2(0.)));
        float tyre=length((p-vec2(.848,1.87))*vec2(.94,1.1));
        vec2 q=abs(vBay.xz-vec2(${spoedPlan.trolley.join(',')}));
        float wheel=length(q-vec2(.237,.713));
        float shade=(.48+.52*smoothstep(.02,.77,chassis))*(.36+.64*smoothstep(.064,.349,min(tyre,wheel*1.82)));
        shade*=.72+.28*smoothstep(.14,.55,length(max(q-vec2(.02,.62),vec2(0.))));
        diffuseColor.rgb*=shade;
        totalEmissiveRadiance*=shade;
      }`,
      );
  };
}
