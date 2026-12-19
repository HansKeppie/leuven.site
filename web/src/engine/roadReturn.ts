import type { MeshStandardMaterial } from 'three';
import { U } from './env.ts';

// Approximate the narrow return from glass beads at grazing incidence.
// The observer must be close to the source ray. Use the actual beam so
// steering, the upper cut-off and switching the lamp off all agree.
export const roadReturn = /* glsl */ `
float paintReturn(vec3 world,vec3 normal,vec3 eye,float water) {
  vec3 ray=world-uTorch.xyz;
  float d2=dot(ray,ray);
  if(uTorch.w<=0.||d2<.5||d2>2500.) return 0.;
  vec3 dir=ray*inversesqrt(d2);
  float facing=dot(-dir,normal);
  float axis=dot(dir,uTorchDir);
  if(facing<=0.||axis<=0.) return 0.;
  vec3 view=world-eye;
  float alignment=dot(view,dir)*inversesqrt(max(.001,dot(view,view)));
  float back=smoothstep(.988,.99985,alignment);
  float beam=streetBeam(dir,axis);
  float lamp=beam*uTorch.w/(16.+d2);
  float tilt=smoothstep(0.,.042,facing)*(1.-smoothstep(.15,.55,facing));
  return .49*back*tilt*(1.-.52*water)*lamp/(.67+lamp)*(1.-smoothstep(1225.,2500.,d2));
}
`;

// Campus crossings are separate meshes draped over sloping terrain.
// Their pale paint and red raised bed share a draw. Apply this after
// the normal street lighting patch so it sees the same torch uniforms.
export function crossingReturn(material: MeshStandardMaterial) {
  const lighting = material.onBeforeCompile;
  material.customProgramCacheKey = () => 'Reflective crossing paint';
  material.onBeforeCompile = function (shader, renderer) {
    lighting.call(this, shader, renderer);
    shader.uniforms.uPaintWater = U.uWet;
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform float uPaintWater;\n' + roadReturn + 'void main() {')
      .replace(
        '#include <opaque_fragment>',
        `
        if(uTorch.w>0. && diffuseColor.b>.48) {
          vec3 roadN=transformDirectionByInverseViewMatrix(normal,viewMatrix);
          outgoingLight+=diffuseColor.rgb*vec3(1.,.96,.86)*paintReturn(vStreetWorld,roadN,cameraPosition,uPaintWater);
        }
        #include <opaque_fragment>
      `,
      );
  };
}
