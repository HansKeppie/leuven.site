import type { MeshStandardMaterial } from 'three';
import { baraccaPlan } from '../../../shared/baracca.ts';
import { U } from '../engine/env.ts';

// Reuse the spacing in the mesh to light all the bays in one pass.
// A matching noise sample veers across the top and edge of the stone.
export function counterLight(surface: MeshStandardMaterial) {
  surface.customProgramCacheKey = () => 'Baracca counter';
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.uDusk = U.uLamps;
    shader.uniforms.uGrain = U.uNoise;
    shader.vertexShader =
      'varying vec3 vDining;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vDining=position;');
    shader.fragmentShader =
      'varying vec3 vDining; uniform float uDusk; uniform sampler2D uGrain;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      vec3 p=vDining-vec3(0.,${baraccaPlan.floor},0.);
      float end=p.z+13.64;
      float booth=p.z+1.76+2.5*clamp(floor((-p.z-.51)/2.5),0.,4.);
      float shelf=p.z+5.16+2.36*clamp(floor((-p.z-3.98)/2.36),0.,3.);
      float bar=p.z+4.768+.996*clamp(floor((-p.z-4.27)/.996),0.,8.);
      float arm=p.x+3.433-.98*clamp(floor((p.x+3.923)/.98),0.,2.);
      float bulb=min(length(vec3(p.xy-vec2(4.05,1.79),booth)),
                     length(vec3(p.xy-vec2(1.6,1.78),shelf)));
      bulb=min(bulb,min(length(vec3(p.xy-vec2(-1.399,1.922),bar)),
                        length(vec3(arm,p.yz-vec2(1.916,-4.491)))));
      vec2 uv=vec2(p.x+p.y*.12,p.z+p.y);
      float noise=texture2D(uGrain,uv*vec2(1.97,.29)).r;
      float shadow=.47+.53*smoothstep(.03,.61,min(5.1-abs(p.x),end));
      if(abs(p.y)<.005) {
        float seat=p.z+5.23+.931*clamp(floor((-p.z-4.765)/.931),0.,8.);
        float base=length(vec2(p.x+.528,seat));
        base=min(base,length(vec2(p.x-${(baraccaPlan.screen - baraccaPlan.stoolInset).toFixed(3)},abs(shelf)-.364)));
        base=min(base,length(vec2(p.x+3.30-.846*clamp(floor((p.x+3.723)/.846),0.,2.),p.z+3.724)));
        shadow*=.53+.47*smoothstep(.17,.48,base);
        shadow*=.28+.72*smoothstep(.02,.74,length(max(vec2(-1.02-p.x,p.z+4.34),0.)));
        shadow*=.46+.54*smoothstep(.14,1.19,length(vec2(p.x-3.9,booth*.79)));
      }
      bool stone=p.y>.903&&p.y<1.064&&((p.x<-.93&&p.x>-3.83&&p.z< -4.15)||abs(p.x-1.74)<.29);
      if(stone){
        float vein=texture2D(uGrain,uv*.27+noise*.025).r;
        diffuseColor.rgb*=.89+.31*noise-.28*(1.-smoothstep(.0,.032,abs(vein-.42)));
      } else diffuseColor.rgb*=.65+.55*noise;
      diffuseColor.rgb*=shadow;
      if(p.x< -5.04){
        vec2 face=vec2(p.z*3.4,p.y*11.);
        face.x+=.5*mod(floor(face.y),2.);
        vec2 seam=abs(fract(face)-.5);
        float mortar=smoothstep(.4,.49,max(seam.x,seam.y));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.21,.17,.129),mortar);
      }
      float pools=1.-smoothstep(.13,2.1,bulb);
      float day=(1.-uDusk)*(1.-smoothstep(.0,5.1,-p.z));
      float oven=1.-smoothstep(.27,1.28,length(p-vec3(-4.28,1.34,-4.07)));
      totalEmissiveRadiance+=diffuseColor.rgb*(vec3(.94,.69,.43)*(.26+1.36*pools)+vec3(.42,.42,.46)*day)
        +vec3(.8,.19,.026)*oven*.14;`,
      );
  };
}
