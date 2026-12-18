import type { MeshStandardMaterial } from 'three';
import { U } from '../engine/env.ts';
import { stanPlan } from '../../../shared/stan.ts';

// Table lamps cast a warm pool across the laminate. Bound the floor
// contact to each pair of chairs and keep it aligned with the two bays.
export function stanLight(surface: MeshStandardMaterial) {
  surface.customProgramCacheKey = () => 'Stan corner lamps';
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.uGrain = U.uNoise;
    shader.uniforms.uDusk = U.uLamps;
    shader.vertexShader =
      'varying vec3 vCafe;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCafe=position;');
    shader.fragmentShader =
      'varying vec3 vCafe; uniform sampler2D uGrain; uniform float uDusk;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      vec3 p=vCafe-vec3(0.,${stanPlan.floor},0.);
      float counter=p.z+${-stanPlan.counter};
      float shade=.59+.41*smoothstep(-.05,.69,p.z+7.86);
      float noiseMap=texture2D(uGrain,vec2(p.x+p.z,p.y+.043*p.z)*vec2(.31,4.2)).r;
      float lamp=0.;
      ${stanPlan.tables
        .map(
          ([x, z, yaw]) => `
      {
        vec2 t=p.xz-vec2(${x},${z});
        vec2 q=abs(mat2(${Math.cos(yaw)},${Math.sin(yaw)},${-Math.sin(yaw)},${Math.cos(yaw)})*t);
        lamp+=1.-smoothstep(.0,2.52,length(vec3(t,(p.y-1.904)*.721)));
        if(p.y<.003){
          float edge=length(max(q-vec2(.49,.156),0.));
          float leg=length(vec2(abs(q.x-.65)-.18,q.y-.217));
          shade*=.39+.61*smoothstep(.04,.58,edge);
          shade*=.31+.69*smoothstep(.013,.109,leg);
        }
        if(abs(p.y-.762)<.002 && q.x<.46 && q.y<.351)
          shade*=.32+.68*smoothstep(.01,.142,length(q-vec2(.226,.036)));
      }`,
        )
        .join('')}
      if(p.y<.002) {
        shade*=.46+.54*smoothstep(.0,.48,min(counter,length(max(abs(p.xz-vec2(.37,-4.55))-vec2(.55,.93),0.))));
        shade*=.875+.25*texture2D(uGrain,p.xz*.147).r;
      } else if(p.z < -7.846 || p.x>6.48+.43*(p.z+2.33)-.021){
        vec2 tile=vec2((p.x-p.z)*4.45,p.y*13.);
        tile.x+=mod(floor(tile.y),2.)*.5;
        vec2 edge=min(fract(tile),1.-fract(tile));
        vec2 mortar=smoothstep(vec2(.003,.018),vec2(.032,.068)+fwidth(tile)*.35,edge);
        diffuseColor.rgb=mix(vec3(.374,.237,.17),diffuseColor.rgb*(.81+.38*noiseMap),mortar.x*mortar.y);
      } else if(p.z< -3.48 && p.y<1.09){
        shade*=.8+.41*noiseMap;
      }
      float wall=1.-smoothstep(.0,3.54,length(vec3(max(abs(p.x-1.98)-.93,0.),p.y-2.067,counter+.29)));
      float day=(1.-uDusk)*(1.-smoothstep(.0,8.2,-p.z-.392*abs(p.x)));
      vec3 light=vec3(.69,.78,.92)*day+vec3(1.,.639,.324)*(.272+1.24*lamp+1.54*wall);
      diffuseColor.rgb*=shade;
      totalEmissiveRadiance+=diffuseColor.rgb*light;
      `,
      );
  };
}
