import { TextureLoader, SRGBColorSpace, type MeshStandardMaterial } from 'three';
import { U } from '../engine/env.ts';
import { comicPlan } from '../../../shared/comics.ts';

export function comicLight(surface: MeshStandardMaterial) {
  const covers = new TextureLoader().load('/game/materials/stripboeken.png');
  covers.flipY = false;
  covers.colorSpace = SRGBColorSpace;
  covers.anisotropy = 4;
  surface.map = covers;
  surface.addEventListener('dispose', () => covers.dispose());
  surface.customProgramCacheKey = () => 'Comic shelves';
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.uDusk = U.uLamps;
    shader.uniforms.uConcrete = U.uNoise;
    shader.vertexShader =
      'varying vec3 vBookshop;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBookshop=position;');
    shader.fragmentShader =
      'varying vec3 vBookshop; uniform float uDusk; uniform sampler2D uConcrete;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        if(vMapUv.x > 0.0) {
          #include <map_fragment>
        }`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `
        #include <emissivemap_fragment>
        vec3 p=vBookshop-vec3(0.,${comicPlan.floor},0.);
        float aisle=abs(p.x);
        float table=min(abs(p.z+${-comicPlan.islands[0]}),abs(p.z+${-comicPlan.islands[1]}));
        vec2 edge=max(vec2(aisle,table)-vec2(${comicPlan.width / 2},${comicPlan.length / 2}),vec2(0.));
        float shelf=abs(mod(p.z+.91+.795,1.59)-.795);
        float glow=1.-smoothstep(.15,1.67,length(vec2(aisle,max(0.,table-.67))));
        glow+=.67*(1.-smoothstep(.12,1.46,length(vec2(aisle-2.27,shelf))));
        glow+=.83*(1.-smoothstep(.33,2.1,distance(p.xz,vec2(-.65,${comicPlan.checkout}))));
        float shadow=1.;
        if(p.y<.012) {
          shadow*=.49+.51*smoothstep(0.,.39,length(edge));
          shadow*=.48+.52*smoothstep(0.,.56,2.33-aisle);
          shadow*=.52+.48*smoothstep(0.,.29,distance(p.xz,vec2(${comicPlan.stool.join(',')}))-.17);
          shadow*=.79+.32*texture2D(uConcrete,p.xz*.78).r;
          diffuseColor.rgb*=shadow;
        }
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.88,.75)*
          (.13+.33*glow+uDusk*(.09+.18*glow));
      `,
        );
  };
}
