import { TextureLoader, type Texture, type MeshStandardMaterial } from 'three';
import { U } from '../engine/env.ts';

// Soft pools from the low pendants, reading lamps and bar. Apply to the
// existing vertex colours so the books, cups and faces of the shelves
// receive the same light without adding light sources to the street.
export function readingLight(surface: MeshStandardMaterial) {
  let floor: Texture | undefined;
  surface.addEventListener('dispose', () => floor?.dispose());
  surface.customProgramCacheKey = () => 'Barboek reading room';
  surface.onBeforeCompile = (shader) => {
    floor ??= new TextureLoader().load('/game/materials/barboek-floor.png');
    shader.uniforms.uBooksFloor = { value: floor };
    shader.uniforms.uDusk = U.uLamps;
    shader.uniforms.uBookGrain = U.uNoise;
    shader.vertexShader =
      'varying vec3 vReading;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vReading=position;');
    shader.fragmentShader =
      'varying vec3 vReading; uniform float uDusk; uniform sampler2D uBooksFloor, uBookGrain;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      vec3 point=vReading;
      if(point.y<.046){
        vec2 uv=vec2((point.x+4.4)/13.51,1.+point.z/12.22);
        float grain=texture2D(uBookGrain,point.xz*vec2(.064,.84)).r;
        diffuseColor.rgb*=(.87+.22*grain)*(1.-.91*texture2D(uBooksFloor,uv).r);
      }
      float lamp=length(point-vec3(2.84,1.52,-1.08));
      lamp=min(lamp,length(point-vec3(8.42,1.68,-1.18)));
      float pendants=length((point-vec3(4.92,2.13,-2.14))*vec3(.69,1.,1.));
      float desk=length((point-vec3(2.71,2.08,-10.51))*vec3(.33,1.,1.));
      float chandelier=length(point-vec3(2.67,2.3,-7.41));
      float window=(1.-smoothstep(.2,4.7,-point.z))*(1.-uDusk);
      float warm=.23+.37*(1.-smoothstep(.6,2.66,min(desk,min(pendants,chandelier))));
      warm+=.83*(1.-smoothstep(.18,1.61,lamp));
      float edge=min(min(point.x+4.4,9.1-point.x),point.z+12.22);
      vec3 tint=vec3(1.,.75,.48)*warm+vec3(.36,.39,.45)*window;
      totalEmissiveRadiance+=diffuseColor.rgb*tint*(.62+.38*smoothstep(.03,.46,edge));`,
      );
  };
}
