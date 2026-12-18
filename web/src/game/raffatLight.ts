import { TextureLoader, type MeshStandardMaterial } from 'three';
import { raffatPlan } from '../../../shared/raffat.ts';
import { U } from '../engine/env.ts';

// Resolve texture and contact in the same skewed frame as the timber floor.
export function raffatLight(surface: MeshStandardMaterial) {
  const daylight = new TextureLoader().load('/game/materials/raffat-stairs.png');
  surface.addEventListener('dispose', () => daylight.dispose());
  surface.customProgramCacheKey = () => 'Raffat dining room';
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.uDusk = U.uLamps;
    shader.uniforms.uGallerySun = { value: daylight };
    shader.uniforms.uRainfall = U.uShower;
    shader.uniforms.uGrain = U.uNoise;
    shader.vertexShader =
      'varying vec3 vDining;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vDining=position;');
    shader.fragmentShader =
      'varying vec3 vDining; uniform float uDusk; uniform sampler2D uGrain, uGallerySun; uniform float uRainfall;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      vec3 p=vDining;
      p.x+=min(p.z,0.)*${raffatPlan.skew};
      float noise=texture2D(uGrain,vec2(p.x+p.z,p.y+p.x*.15)*1.75).r;
      float shade=.57+.43*smoothstep(.02,.4,min(2.46-abs(p.x),p.z+14.52));
      vec3 t=p-vec3(1.562,.798,-5.036);
      t.z+=clamp(floor(.5-t.z/2.39),0.,2.)*2.39;
      if(p.y>3.74)t=p-vec3(.59,3.786,-5.179);
      if(abs(abs(p.x)-2.479)<.05){
        vec2 face=vec2(p.z*3.94,p.y*11.7);
        face.x+=mod(floor(face.y),2.)*.5;
        float brick=texture2D(uGrain,floor(face)*.041).r;
        vec2 uv=abs(fract(face)-.5);
        float mortar=smoothstep(.43,.5,max(uv.x,uv.y)+noise*.031);
        diffuseColor.rgb=mix(diffuseColor.rgb*(.54+brick),vec3(.31,.201,.16),mortar)*(.4+noise);
      }else if(abs(t.y)<.003 || abs(p.y-.294)<.003) {
        float plank=floor(p.x*5.);
        float grain=texture2D(uGrain,p.xz*vec2(2.8,.24)).r;
        vec2 uv=abs(fract(vec2(p.x*5.,p.z*.37+plank*.6))-.5);
        float joint=max(smoothstep(.465,.5,uv.x),smoothstep(.495,.5,uv.y));
        diffuseColor.rgb=vec3(.318,.159,.079)*(.43+.95*grain+.21*sin(plank*7.))*(1.-joint*.77);
        float leg=length(abs(vec2(abs(t.x)-.27,abs(t.z)-.567))-vec2(.19,.178));
        shade*=(.34+.66*smoothstep(.017,.132,leg))*(.36+.64*smoothstep(.09,1.28,length(t.xz)));
      }else diffuseColor.rgb*=.72+.54*noise;
      float wallFoot=smoothstep(.72,1.08,p.y);
      shade*=mix(.53+.47*smoothstep(.025,.43,2.44-abs(p.x)),1.,wallFoot);
      diffuseColor.rgb*=shade*vec3(.76,.868,.91);
      float daylight=(1.-uDusk)*(1.-smoothstep(.02,5.,-p.z));
      // Only the inside face of the stair wall receives light from
      // the high windows. Its front projects 35 mm onto the pavement
      // beyond the skewed floor, shifting the plane by up to 4.7 mm.
      if(abs(p.x+${(raffatPlan.halfWidth - .0115).toFixed(4)}) < .006 && p.z < 0.) {
        vec2 uv=vec2(-p.z/${raffatPlan.depth},p.y/6.634);
        float beam=texture2D(uGallerySun,uv).r;
        beam*=(1.-smoothstep(.0,.82,uDusk))*(1.-.84*uRainfall);
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.86,.63)*beam*2.35;
      }
      float lamps=1.-smoothstep(.0,2.77,length(t-vec3(.15,1.97,0.)));
      float under=1.-smoothstep(.15,2.65,length(p-vec3(.41,2.8,-5.34)));
      float door=1.-smoothstep(.05,3.32,length(p-vec3(.094,4.629,-2.163)));
      float back=1.-smoothstep(.02,3.036,length(p-vec3(-.2,2.83,-13.7)));
      float pool=max(max(under,door),max(lamps,back));
      totalEmissiveRadiance+=diffuseColor.rgb*(vec3(.212,.161,.132)+vec3(.94,.656,.408)*1.42*pool
        +vec3(.46,.51,.63)*daylight);
      `,
      );
  };
}
