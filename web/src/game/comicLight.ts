import { comicRacks } from './readingList.ts';
import { Color, TextureLoader, SRGBColorSpace, type MeshStandardMaterial, type Vector2 } from 'three';
import { U } from '../engine/env.ts';
import { comicPlan } from '../../../shared/comics.ts';

// Only the two rows of spots and the pendants above the islands can
// reflect in the covers. Test the nearest lamp in each row, including a
// soft halo around the reflected disk for the uneven plastic surface.
const gloss = `
  float lampDisk(vec3 toLamp, vec3 ray, float radius) {
    float depth = dot(toLamp,ray);
    if(depth < .01) return 0.;
    float miss = length(toLamp - ray*depth);
    float blur = .088*depth;
    return .39*(1.-smoothstep(.0,radius+2.35*blur,miss))
         + .61*(1.-smoothstep(.4*radius,radius+blur,miss));
  }
  float coverGlint(vec3 p, vec3 ray) {
    if(ray.y<=.01) return 0.;
    float z = p.z + ray.z*(2.546-p.y)/ray.y;
    float lamp = -.91 - 1.59*clamp(floor((-.91-z)/1.59+.5),0.,5.);
    float track = p.x + ray.x*(2.546-p.y)/ray.y < 0. ? -1.82 : 1.82;
    float spot = lampDisk(vec3(track,2.546,lamp)-p,ray,.069);
    z = p.z + ray.z*(2.022-p.y)/ray.y;
    float table = z > ${(comicPlan.islands[0] + comicPlan.islands[1]) / 2} ? ${comicPlan.islands[0]} : ${comicPlan.islands[1]};
    float shade = table + .5*clamp(floor(2.*(z-table)+.5),-1.,1.);
    return max(spot,lampDisk(vec3(0.,2.022,shade)-p,ray,.232));
  }
`;

export function comicLight(surface: MeshStandardMaterial, borrowed: Vector2) {
  const covers = new TextureLoader().load('/game/materials/stripboeken.png');
  covers.flipY = false;
  covers.colorSpace = SRGBColorSpace;
  covers.anisotropy = 4;
  surface.map = covers;
  surface.addEventListener('dispose', () => covers.dispose());
  surface.customProgramCacheKey = () => 'Comic shelves';
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.uBorrowed = { value: borrowed };
    shader.uniforms.uDusk = U.uLamps;
    shader.uniforms.uJacketLamp = { value: new Color(1, 0.84, 0.64) };
    shader.uniforms.uConcrete = U.uNoise;
    shader.vertexShader =
      'varying vec3 vBookshop, vReader, vJacket;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vBookshop = position;
        // The room is rigid. Bring the world camera back into the
        // frame in which the book faces and lights were modelled.
        vReader = (cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix)-position;
        // The two street posters and the large print facing the
        // yellow door share the illustration sheet but use matte stock.
        bool poster = position.z>.43 || (position.x>2.36 && position.z>-.7);
        vJacket = uv.x>0. && !poster ? normal : vec3(0.);
      `,
      );
    shader.fragmentShader =
      'varying vec3 vBookshop, vReader, vJacket; uniform vec2 uBorrowed; uniform float uDusk; uniform vec3 uJacketLamp; uniform sampler2D uConcrete;\n' +
      gloss +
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
        // The narrow retaining rail stays in front of the gap left by
        // the selected comic. Its yellow edge marks both featured rows.
        if (uBorrowed.y!=0. && abs(p.y-1.436)<.163) {
          if (abs(p.x-uBorrowed.x)<.072 && abs(p.z-uBorrowed.y)<.116) discard;
          float centre=p.x<0.? ${comicRacks[0].centre} : ${comicRacks[1].centre};
          if (abs(p.z-centre)<.5 && abs(abs(p.x)-2.568)<.0095 && abs(p.y-1.295)<.015) {
            diffuseColor.rgb=vec3(.99,.52,.021);
            totalEmissiveRadiance+=vec3(.82,.34,.0);
          }
        }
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
        if(dot(vJacket,vReader)>.001) {
          vec3 ray = reflect(-normalize(vReader),vJacket);
          vec2 uv = fract(vMapUv*vec2(8.,4.));
          // Satin title bands keep the lettering legible in the glare.
          float gloss = mix(.13,1.,smoothstep(.15,.23,uv.y));
          gloss *= .76 + .24*smoothstep(.02,.09,uv.x);
          totalEmissiveRadiance += uJacketLamp * coverGlint(p,ray) * gloss * (.31+.18*uDusk);
        }
      `,
        );
  };
}
