import type { MeshStandardMaterial } from 'three';
import { U } from '../engine/env.ts';
import { trente, trentePlan } from '../../../shared/trente.ts';

// The room is baked into the side of the existing corner building. Work in
// doorway coordinates so contact patches follow the seating in the plan.
export function trenteLight(surface: MeshStandardMaterial) {
  const bearing = trente.sideYaw - trente.yaw;
  const c = Math.cos(bearing),
    s = Math.sin(bearing);
  const contacts = trentePlan.tables
    .map(([x, z]) => `foot=min(foot, length((p.xz-vec2(${x},${z}))*vec2(.73,1.08)));`)
    .join('\n');
  surface.customProgramCacheKey = () => 'Trente dining room';
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.uGrain = U.uNoise;
    shader.uniforms.uDusk = U.uLamps;
    shader.vertexShader =
      'varying vec3 vTrente;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec2 side=position.xz-vec2(${trente.left},.0295);
      vTrente = vec3(dot(side,vec2(${c},${-s}))+${trente.door},position.y-${trentePlan.floor},dot(side,vec2(${s},${c})));
      `,
      );
    shader.fragmentShader =
      'varying vec3 vTrente; uniform sampler2D uGrain; uniform float uDusk;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      vec3 p=vTrente;
      float shade=1.;
      vec2 wall=vec2(p.x+p.z,p.y);
      float plaster=texture2D(uGrain,wall*2.7).r;
      float ash=texture2D(uGrain,vec2(p.z*4.82+p.y,p.x*.26)).r;
      float chips=texture2D(uGrain,p.xz*2.93).r;
      vec2 speck=floor(p.xz*123.);
      float terrazzo=fract(52.982*fract(dot(speck,vec2(.06711,.005837))));
      float fleck=1.-smoothstep(.002,.021,length(fwidth(p.xz)));
      if(abs(p.y)<.003) {
        float foot=50.;
        ${contacts}
        shade*=.13+.87*smoothstep(.04,.973,foot);
        float screen=length(max(abs(p.xz-vec2(-6.48,-1.948))-vec2(2.118,1.54),0.));
        float bar=length(max(abs(p.xz-vec2(.689,-4.019))-vec2(2.341,.376),0.));
        shade*=.21+.79*smoothstep(.01,.61,min(bar,screen));
        shade*=.16+.84*smoothstep(.02,.865,min(p.z+7.035,abs(p.x+13.54)));
        diffuseColor.rgb*=.814+.308*chips+fleck*(terrazzo-.5)*.51;
      }else if((p.x< -8.816 && p.z>-.37 && p.z<-.181) ||
               (abs(p.x+13.306)<.079 && (p.z< -6.29 || p.z> -1.12))) {
        float fold=.86+.159*cos((p.x+p.z)*40.29);
        diffuseColor.rgb=mix(vec3(.032,.043,.104),diffuseColor.rgb,smoothstep(.514,.89,p.y+plaster*.091))*fold;
      }else if(p.z< -6.901 && diffuseColor.b>diffuseColor.r*1.6){
        diffuseColor.rgb*=.41+1.481*plaster;
        diffuseColor.rgb+=vec3(.002,.011,.036)*plaster;
      }else if(p.y<1.486 && diffuseColor.r>diffuseColor.g*1.21) {
        diffuseColor.rgb*=.61+.82*ash;
      }else{
        diffuseColor.rgb*=.85+.3*plaster;
      }
      float roof=1.-smoothstep(.72,4.16,length((p.xz+vec2(11.37,4.08))*vec2(.713,1.)));
      float garden=1.-smoothstep(0.,3.42,p.x+13.4);
      float door=1.-smoothstep(.28,3.8,length(p.xz));
      float pot=1.-smoothstep(.12,2.117,length(p-vec3(-8.99,2.469,-1.383)));
      float service=1.-smoothstep(.121,3.47,length(p-vec3(.44,2.297,-4.57)));
      float spot=1.-smoothstep(.06,1.51,min(abs(p.z+2.464),abs(p.z+5.478)));
      float shelf=1.-smoothstep(.0,.63,abs(p.z+6.04));
      vec3 lightPool=vec3(1.,.817,.637)*(.363+.183*spot+pot*.661+.794*service+.57*shelf*smoothstep(-1.06,-.34,p.x));
      lightPool+=vec3(.931,.974,1.)*(.591*roof+.831*door+1.427*garden)*(1.-.912*uDusk);
      totalEmissiveRadiance+=diffuseColor.rgb*lightPool*shade;
      diffuseColor.rgb*=shade;
      `,
      );
  };
}
