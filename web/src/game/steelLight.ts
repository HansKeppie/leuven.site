import { TextureLoader, type MeshStandardMaterial } from 'three';
import { U } from '../engine/env.ts';
import { steelPlan } from '../../../shared/staal.ts';

// Two skylights brighten the back of the room. Keep the low pendant
// light warm against the cool light of the shop window.
export function steelLight(surface: MeshStandardMaterial) {
  const floor = new TextureLoader().load('/game/materials/staal-floor.png');
  surface.addEventListener('dispose', () => floor.dispose());
  surface.customProgramCacheKey = () => 'Dirk Boutslaan coffee';
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.uFloor = { value: floor };
    shader.uniforms.uGrain = U.uNoise;
    shader.uniforms.uDusk = U.uLamps;
    shader.vertexShader =
      'varying vec3 vSteel;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSteel=position;');
    shader.fragmentShader =
      'varying vec3 vSteel; uniform sampler2D uFloor, uGrain; uniform float uDusk;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      vec3 p=vSteel-vec3(0.,${steelPlan.floor},0.);
      float fibre=texture2D(uGrain,p.xz*vec2(.124,3.54)+p.y).r;
      float shade=.74+.26*smoothstep(.04,.77,${steelPlan.halfWidth}-abs(p.x));
      vec2 b=p.xz-vec2(-2.688,${steelPlan.bench[0]});
      b.y+=clamp(floor(.5-b.y/1.925),0.,3.)*1.925;
      float bar=p.z-(${steelPlan.counter});
      if(abs(p.y)<.003) {
        vec2 st=p.xz*vec2(2.31,.622);
        st.y+=mod(floor(st.x),3.)*.333;
        float panel=texture2D(uGrain,floor(st)*.075).r;
        vec2 seam=abs(fract(st)-.5);
        vec2 uv=vec2(.5+p.x/${2 * steelPlan.halfWidth},1.+p.z/${steelPlan.depth});
        float contact=texture2D(uFloor,uv).r;
        shade*=(1.-.94*contact)*(.45+.55*smoothstep(.02,.77,abs(bar)));
        shade*=.64+.36*smoothstep(.11,.87,3.32-abs(p.x));
        diffuseColor.rgb*= (.64+.53*panel+.19*fibre)*(1.-.33*smoothstep(.486,.50,max(seam.x,seam.y)));
      }else if(p.x< -3.659){
        vec2 coord=p.zy*vec2(4.671,13.21);
        coord.x+=.5*mod(floor(coord.y),2.);
        vec2 f=abs(fract(coord)-.5);
        float brick=texture2D(uGrain,floor(coord)*.09).r;
        diffuseColor.rgb*=.78+.22*brick-.128*smoothstep(.416,.496,max(f.x,f.y));
      }else if(diffuseColor.r>diffuseColor.g*1.25) diffuseColor.rgb*=.72+.57*fibre;
      float front=1.-smoothstep(.0,7.77,-p.z);
      float sky=1.-smoothstep(.0,4.46,length(vec2(p.x+.389,abs(p.z+13.405)-1.415)));
      float down=1.-smoothstep(.0,2.127,length(vec3(b,p.y-1.784)));
      float lamp=1.-smoothstep(.0,2.67,length(vec2(bar+.36,p.y-2.23)));
      vec3 daylight=(1.-uDusk)*vec3(.813,.874,1.)*(sky+front*1.16);
      vec3 glow=vec3(1.,.677,.416)*(.24+.43*down+.755*lamp);
      totalEmissiveRadiance+=diffuseColor.rgb*(daylight+glow)*shade;
      diffuseColor.rgb*=shade;
      `,
      );
  };
}
