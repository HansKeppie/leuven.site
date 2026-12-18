import { MathUtils, type MeshStandardMaterial, type Object3D, type Vector4 } from 'three';
import type { Point } from '../../../shared/game.ts';
import { emergencyRoom, spoed, spoedPlan } from '../../../shared/spoed.ts';
import type { transferContacts } from './spoedTransfer.ts';
import type { waitingRoom } from './spoedVisitors.ts';
import type { StreetView } from './roomVisibility.ts';

function distance(visitor: Point) {
  if (!emergencyRoom.nearby(visitor)) return Infinity;
  const { u, d } = emergencyRoom.local(visitor);
  return Math.hypot(Math.max(0, Math.abs(u) - 1.24) * 1.9, d - spoedPlan.door);
}

// Both panes and frames follow one continuous track. Hold the door for
// people arriving from either side, including those between network updates.
export function slidingDoors(model: Object3D, visitors?: ReturnType<typeof waitingRoom>) {
  const leaves = ['West', 'East'].map((side) =>
    ['Lobby', 'Screen'].map((kind) => model.getObjectByName(`Spoed_${side}_${kind}`)!),
  );
  let open = 0;
  let hold = 0;
  return (
    { visitor, eye, others, motionStep: dt = 0 }: Pick<StreetView, 'visitor' | 'eye' | 'others' | 'motionStep'>,
    transferDistance = Infinity,
  ) => {
    const chair = visitors?.({ visitor, eye, others, motionStep: dt }) ?? Infinity;
    let d = Math.min(distance(visitor ?? eye), chair, transferDistance);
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
    return slide;
  };
}

// One moving footprint crosses the threshold between two floor materials.
const chairContact = /* glsl */ `
  uniform vec4 chairPose, transferVan, transferCot, transferCrew;
  vec2 onAxles(vec2 p,vec4 pose) {
    return abs(mat2(pose.z,pose.w,-pose.w,pose.z)*(p-pose.xy));
  }
  float transferShade(vec2 p) {
    vec2 cot=onAxles(p,transferCot);
    float wheel=length(cot-vec2(.224,.628));
    float bed=length(max(cot-vec2(.11,.79),vec2(0.)));
    float feet=min(length(p-transferCrew.xy),length(p-transferCrew.zw));
    return (.67+.33*smoothstep(.03,.46,bed))*(.52+.48*smoothstep(.02,.18,wheel))
        *(.62+.38*smoothstep(.02,.38,feet));
  }
  float vanShade(vec2 p) {
    vec2 van=onAxles(p,transferVan);
    float chassis=length(max(van-vec2(.65,2.56),vec2(0.)));
    float tyre=length((van-vec2(.848,1.87))*vec2(.94,1.1));
    return (.48+.52*smoothstep(.02,.77,chassis))*(.36+.64*smoothstep(.064,.349,tyre));
  }
  float chairShade(vec2 p) {
    vec2 delta=p-chairPose.xy;
    vec2 local=mat2(chairPose.z,chairPose.w,-chairPose.w,chairPose.z)*delta;
    local.x=abs(local.x);
    float tyre=length(local-vec2(.278,0.));
    float caster=length(local-vec2(.222,.304));
    float seat=length((local-vec2(0.,.115))*vec2(1.1,.89));
    return (.67+.33*smoothstep(.04,.52,seat))*(.36+.64*smoothstep(.021,.153,min(tyre,caster*1.52)));
  }
`;

// Pools of light under the ceiling panels, with a continuous falloff at
// the skirting and soft contact beneath each row of moulded seats.
export function receptionLight(
  surface: MeshStandardMaterial,
  chair: { value: Vector4 },
  arrivals: ReturnType<typeof transferContacts>,
) {
  surface.customProgramCacheKey = () => 'Spoed reception';
  surface.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { chairPose: chair }, arrivals);
    shader.vertexShader =
      'varying vec3 vLobby;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        #ifdef USE_INSTANCING
          vLobby=(instanceMatrix*vec4(position,1.)).xyz;
        #else
          vLobby=position;
        #endif
      `);
    shader.fragmentShader =
      chairContact +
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
        shade*=chairShade(p.xz)*transferShade(p.xz);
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

// The four transverse beams in spoed.py each carry three strips. Resolve
// the nearest strip in the bay frame, including on the moving glass.
export const bayStrips = { x: [-7.64, -0.25, 2.77], first: -2.26, step: 3.01, y: 3.002 };
const panels = /* glsl */ `
  vec2 nearestStrip(vec2 p) {
    vec3 dx=abs(p.x-vec3(${bayStrips.x.join(',')}));
    float z=p.y-(${bayStrips.first});
    return vec2(min(dx.x,min(dx.y,dx.z)),abs(z+${bayStrips.step}*clamp(floor(.5-z/${bayStrips.step}),0.,3.)));
  }
  float panel(vec2 delta,vec2 size,float blur){
    vec2 spread=clamp(fwidth(delta)+blur,vec2(.01),vec2(.97));
    vec2 mask=1.-smoothstep(size-spread,size+spread,delta);
    return mask.x*mask.y;
  }
`;
const bayVertex = /* glsl */ `
  #include <begin_vertex>
  vBay=position;
  vSight=-(modelViewMatrix*vec4(position,1.)).xyz*mat3(modelViewMatrix);
`;
const varyings = 'varying vec3 vBay, vSight;\n';

export function spoedGlass(surface: MeshStandardMaterial) {
  surface.opacity = 0.091;
  surface.forceSinglePass = true;
  surface.customProgramCacheKey = () => 'Spoed sliding glass';
  surface.onBeforeCompile = (shader) => {
    shader.vertexShader =
      varyings +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        bayVertex +
          `
      vBay.x+=dot(modelMatrix[3].xz-vec2(${spoed.x},${spoed.z}),modelMatrix[0].xz);`,
      );
    shader.fragmentShader =
      varyings +
      panels +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      // The mirror ray heads up only on the part of the pane above the eye.
      vec3 eye=normalize(vSight);
      float height=eye.z>0.?${bayStrips.y}:3.185;
      vec2 hit=vBay.xz+vec2(-eye.x,eye.z)*((height+${spoedPlan.floor}-vBay.y)/max(.035,-eye.y));
      vec2 lobby=hit+vec2(8.076,21.658);
      vec2 stepSize=vec2(3.60,2.403);
      lobby-=stepSize*clamp(floor(lobby/stepSize+.5),vec2(0.),vec2(3.));
      vec2 away=nearestStrip(hit);
      float strip=panel(away,vec2(.867,.136),.10)+.24*exp(-dot(away*away,vec2(1.48,5.)));
      float ceiling=panel(abs(lobby),vec2(.577,.266),.061);
      float sheen=(eye.z>0.?strip:ceiling)*smoothstep(.033,.087,-eye.y);
      float edge=pow(1.-min(1.,abs(eye.z)),4.);
      diffuseColor.a+=.22*sheen+.23*edge;
      outgoingLight+=(eye.z>0.?vec3(.69,.94,1.):vec3(1.,.876,.696))*(1.52*sheen+.35*edge);
      #include <opaque_fragment>`,
      );
  };
}

const contactShadows = /* glsl */ `
      if(abs(vBay.y-${spoedPlan.floor})<.025 && vBay.x>-2.9) {
        float shade=chairShade(vBay.xz)*transferShade(vBay.xz)*vanShade(vBay.xz);
        diffuseColor.rgb*=shade;
        totalEmissiveRadiance*=shade;
      }
      if(abs(vBay.y-${spoedPlan.floor})<.025 && vBay.x<-2.9 && fleetReady>.5) {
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
      }`;

// Carry a thin film in from the street on two wheel paths. Only this
// wet concrete gets a reflected image of the overhead strips.
const warningLights = /* glsl */ `
  uniform vec4 transferLights;
  uniform float fleetReady;
  // Front and rear pairs share the exact blink and wheel heading.
  float signalSpot(vec2 p,float width) {
    vec2 gap=onAxles(p,transferVan)-vec2(.903,2.922);
    return 1.-smoothstep(.0,width,length(gap));
  }
`;

const signalBounce = /* glsl */ `
  if (transferLights.x>.0 && vBay.y<3.6 && vBay.z<.35) {
    float altitude=vBay.y-${spoedPlan.floor};
    float ceiling=smoothstep(2.6,3.,altitude);
    float receiver=max(ceiling,1.-smoothstep(.14,.46,altitude));
    float bounce=receiver*signalSpot(vBay.xz,1.86+ceiling*.88);
    totalEmissiveRadiance+=amber*transferLights.x*bounce*(.09+.18*bayNight);
  }
`;

// Steady marker lenses on the parked van facing into the hall. These
// remain lit when reduced motion disables the arriving vehicle.
const parkedLenses = /* glsl */ `
  vec3 rear=vBay-vec3(${spoedPlan.ambulances[1]},${spoedPlan.floor + 0.975},${spoedPlan.vehicleDepth + 2.886});
  vec3 lens=abs(vec3(abs(rear.x)-.895,rear.yz));
  totalEmissiveRadiance+=amber*bayNight*(1.-smoothstep(.058,.071,max(max(lens.x,lens.y),lens.z)))*1.18;
`;

const tracks = /* glsl */ `
  if(bayWet>.001) {
    // receiveStreetSun supplies the shared noise texture. Keep derivatives
    // outside position-dependent branches, including at the ramp edges.
    vec2 p=vBay.xz;
    float grit=texture2D(uNoise,p*vec2(.79,.26)).r-.5;
    float lane=min(abs(p.x-.15),abs(p.x+4.57));
    float path=abs(lane-.848+.041*sin(p.y*1.6)+.072*grit);
    float damp=(1.-smoothstep(.076,.199,path))*smoothstep(-9.,-.31,p.y+grit*1.2);
    float exposed=1.-smoothstep(.032,.15,vBay.y-${spoedPlan.floor});
    if (p.x<-2.49 && p.x>-6.66 && p.y>-3.2 && p.y<.32) exposed=1.;
    if (p.x>-1.92 && p.x<2.25 && p.y>.49) exposed=1.;
    float film=exposed*bayWet*max(damp,smoothstep(-1.32,1.14,p.y+grit*.54));
    vec3 sight=normalize(vSight);
    vec2 hit=p-sight.xz*((${bayStrips.y + spoedPlan.floor}-vBay.y)/max(.08,sight.y));
    vec2 delta=nearestStrip(hit+vec2(.029,.149)*grit);
    float reflection=panel(delta,vec2(.867,.136),.21)+.16*exp(-dot(delta,delta));
    if(transferLights.x>0. && film>.001) {
      // Intersect the reflected viewing ray with the lamp plane.
      float rise=transferLights.y+${spoedPlan.floor + 0.976}-vBay.y;
      vec2 reflected=p-sight.xz*(rise/max(.075,sight.y));
      float image=signalSpot(reflected+grit*vec2(.081,.21),.34+.42*(1.-sight.y));
      totalEmissiveRadiance+=amber*transferLights.x*film*image*(.34+bayNight*1.72);
    }
    diffuseColor.rgb*=(1.-.44*film)*(1.+.093*grit*film);
    totalEmissiveRadiance+=vec3(.72,.89,1.)*film*reflection*(.11+.42*pow(1.-clamp(sight.y,0.,1.),3.));
  }
`;

export function bayLight(
  surface: MeshStandardMaterial,
  kind: 'Room' | 'Entry' | 'Fleet',
  env: Pick<typeof import('../engine/env.ts').U, 'uWet' | 'uLamps'>,
  chair: { value: Vector4 },
  arrivals: ReturnType<typeof transferContacts>,
) {
  const floor = kind === 'Room';
  const fleet = kind === 'Fleet';
  if (fleet) surface.roughness = 0.46;
  surface.customProgramCacheKey = () => 'Spoed bay ' + kind;
  surface.onBeforeCompile = (shader) => {
    if (floor) Object.assign(shader.uniforms, { chairPose: chair }, arrivals);
    shader.uniforms.bayWet = env.uWet;
    shader.uniforms.bayNight = env.uLamps;
    shader.vertexShader = varyings + shader.vertexShader.replace('#include <begin_vertex>', bayVertex);
    shader.fragmentShader =
      varyings +
      panels +
      (floor ? chairContact + warningLights : '') +
      'uniform float bayWet,bayNight;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      vec3 amber=vec3(1.,.292,.028);
      vec2 dst=nearestStrip(vBay.xz);
      float pool=1./(1.+dot(dst*dst,vec2(.42,.91)));
      float lobbyGlow=(1.-smoothstep(.9,3.8,abs(vBay.x)))*(1.-smoothstep(.3,3.1,abs(vBay.z+12.39)));
      float street=bayNight*smoothstep(-4.19,.88,vBay.z);
      vec3 fill=vec3(.79,.923,1.)*(.102+pool*.54)+vec3(1.,.631,.314)*street*.67+vec3(1.,.865,.67)*lobbyGlow*.43;
      ${floor ? tracks + signalBounce : fleet ? parkedLenses : ''}
      totalEmissiveRadiance+=diffuseColor.rgb*fill*${fleet ? '1.24' : '.84'};
      ${floor ? contactShadows : ''}`,
      );
  };
}
