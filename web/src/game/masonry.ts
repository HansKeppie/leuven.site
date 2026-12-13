import * as T from 'three';
import { U } from '../engine/env.ts';

export function wallFinish() {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  mat.customProgramCacheKey = () => 'plein masonry';
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute float finishKind; varying vec3 vWall; varying float vKind;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\n vWall=position; vKind=finishKind;',
      );
    shader.fragmentShader =
      'varying vec3 vWall; varying float vKind;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        vec2 face = vec2(vWall.x+vWall.z,vWall.y);
        float grain=fract(sin(dot(floor(face*36.),vec2(4.151,8.334)))*4223.);
        vec2 row=face/vec2(.243,.087);
        row.x+=.5*mod(floor(row.y),2.);
        vec2 aa=fwidth(row);
        if(vKind>.5 && vKind<1.5){
          vec2 seam=abs(fract(row)-.5);
          vec2 joint=smoothstep(vec2(.478,.441)-aa*.5,vec2(.478,.441)+aa*.5+.002,seam);
          float detail=1.-smoothstep(.46,2.,aa.y);
          float brick=fract(sin(dot(floor(row),vec2(21.3,96.2)))*3899.);
          diffuseColor.rgb*=1.+detail*(brick*.38-.19);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.51,.42),.095+.52*detail*(max(joint.x,joint.y)-.19));
        }
        diffuseColor.rgb*=.963+grain*.074;
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
        if(vKind>1.5) outgoingLight+=diffuseColor.rgb*1.94;
        #include <opaque_fragment>`,
        );
  };
  return mat;
}

export function carvedFinish() {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.61 });
  mat.customProgramCacheKey = () => 'plein carved windows';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTwilight = U.uNight;
    shader.fragmentShader =
      'uniform float uTwilight;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      // The blue glass in the Blender bays reflects the sky. Individual
      // rooms light up after dusk, in the same pattern on each visit.
      if(vColor.b > vColor.r+.047 && vColor.g > vColor.r+.025){
        vec3 wc=vStreetWorld;
        vec2 cell=floor(vec2(wc.x+wc.z,wc.y)/vec2(2.7,3.8));
        float lit=step(.49,fract(sin(dot(cell,vec2(24.79,4.17)))*4123.));
        float blind=smoothstep(.86,.95,fract(wc.y*6.));
        outgoingLight+=vec3(.064,.112,.146)*(.51+.42*fract(wc.y*.26))*(1.-uTwilight);
        outgoingLight+=vec3(.685,.399,.17)*uTwilight*lit*(1.-.18*blind);
      }
      #include <opaque_fragment>`,
      );
  };
  return mat;
}
