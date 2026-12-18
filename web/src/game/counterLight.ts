import type { Material, MeshStandardMaterial } from 'three';
import { baraccaPlan } from '../../../shared/baracca.ts';
import { U } from '../engine/env.ts';

// One phase for the real flame geometry and its light on the hearth.
// Each harmonic completes a whole number of turns before the wrap.
export function ovenFire() {
  const phase = { value: 0 };
  const heat = { value: 1 };
  return {
    phase,
    heat,
    advance(dt: number) {
      if (dt <= 0) return;
      const t = (phase.value + (dt * Math.PI) / 8) % (2 * Math.PI);
      phase.value = t;
      heat.value = 1 + 0.16 * Math.sin(t * 13) + 0.09 * Math.sin(t * 27) + 0.05 * Math.sin(t * 41);
    },
  };
}

type Fire = ReturnType<typeof ovenFire>;

// The oven shares a mesh with the pendants. All flame vertices are
// behind the mouth of the arch, to the left of the first bulb.
export function ovenFlames(surface: Material, fire: Fire) {
  surface.customProgramCacheKey = () => 'Baracca oven';
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.uFlicker = fire.phase;
    shader.uniforms.uHeat = fire.heat;
    shader.vertexShader =
      'uniform float uFlicker, uHeat; varying vec2 vFlame;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vFlame = vec2(0.);
      if(position.x < -3.8) {
        float h = max(0.,position.y-${(1.305 + baraccaPlan.floor).toFixed(3)});
        float x = position.x + 4.284;
        float draft = sin(17.*uFlicker+8.*x-24.*h);
        float curl = sin(31.*uFlicker-23.*x+2.*h);
        float rise = .95+.22*curl+.09*draft+.41*(uHeat-1.);
        transformed.x += h*(.17*draft+.057*curl+.11*sin(9.*uFlicker));
        transformed.y += h*(rise-1.);
        transformed.z += h*.067*draft;
        vFlame = vec2(1.,h*rise);
      }`,
      );
    shader.fragmentShader =
      'uniform float uHeat; varying vec2 vFlame;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      if(vFlame.x>.5){
        float core = smoothstep(.16,.54,diffuseColor.g);
        float tip = smoothstep(.01,.33,vFlame.y);
        vec3 base = mix(vec3(2.4,.51,.044),vec3(3.12,1.66,.35),core);
        outgoingLight = mix(base,vec3(1.62,.091,.012),tip)*uHeat;
      }
      #include <opaque_fragment>`,
      );
  };
}

// Reuse the spacing in the mesh to light all the bays in one pass.
// A matching noise sample veers across the top and edge of the stone.
export function counterLight(surface: MeshStandardMaterial, fire: Fire) {
  surface.customProgramCacheKey = () => 'Baracca counter';
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.uHeat = fire.heat;
    shader.uniforms.uDusk = U.uLamps;
    shader.uniforms.uGrain = U.uNoise;
    shader.vertexShader =
      'varying vec3 vDining;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vDining=position;');
    shader.fragmentShader =
      'varying vec3 vDining; uniform float uDusk, uHeat; uniform sampler2D uGrain;\n' +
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
      totalEmissiveRadiance+=diffuseColor.rgb*(vec3(.94,.69,.43)*(.26+1.36*pools)+vec3(.42,.42,.46)*day);
      if (p.x < -3.04 && p.z > -5.69 && p.z < -3.15) {
        vec3 fire=p-vec3(-4.284,1.44,-4.46);
        float oven=1.-smoothstep(.21,1.24,length(fire));
        float spill=oven*smoothstep(-.49,-.14,fire.y);
        float embers=1.-smoothstep(.0,.13,length(vec2(max(0.,abs(fire.x)-.35),fire.y+.134)));
        embers*=1.-smoothstep(.18,.29,abs(fire.z));
        float ash=texture2D(uGrain,fire.xy*vec2(2.4,11.)).r;
        totalEmissiveRadiance+=vec3(1.,.232,.026)*uHeat*
          (spill*(.131+diffuseColor.r*.77)+embers*(.086+1.29*smoothstep(.55,.74,ash)));
      }`,
      );
  };
}
