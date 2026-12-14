import * as T from 'three';
import { U } from '../engine/env.ts';

// Reflections follow the camera, with a warmer glow on occupied floors.
export function marketWindows() {
  const windows = new T.MeshStandardMaterial({ roughness: 0.17, side: T.DoubleSide, vertexColors: true });
  windows.customProgramCacheKey = () => 'market-windows';
  windows.onBeforeCompile = (shader) => {
    shader.uniforms.uLitWindows = U.uLamps;
    shader.fragmentShader =
      'uniform float uLitWindows;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
     vec3 bounce=transformDirectionByInverseViewMatrix(reflect(-normalize(vViewPosition),normal),viewMatrix);
     float skyline=smoothstep(.15,.26,bounce.y+.079*sin(bounce.z*26.)+.042*sin(bounce.x*56.));
     float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
     outgoingLight+=mix(.26*uGndCol,uSkyCol,skyline)*(.195+.42*edge);
     float floorIndex=floor((vStreetWorld.y-21.)/3.);
     if(floorIndex>0. && mod(floorIndex,3.)<1.5){
       outgoingLight+=uLitWindows*diffuseColor.rgb*vec3(3.71,1.69,.67);
     }
     #include <opaque_fragment>
   `,
      );
  };
  return windows;
}
