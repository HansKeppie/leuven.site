import type { MeshStandardMaterial } from 'three';

// Installed after receiveStreetSun. A glass bead sends light back towards
// the lamp. The camera gets little return from a lamp across the street
// even when that lamp illuminates the face of the board.
const signReturn = /* glsl */ `
float signSheet(vec3 world, vec3 normal, vec3 eye) {
  if (uTorch.w <= 0.) return 0.;
  vec3 ray = world - uTorch.xyz;
  float d2 = max(.01, dot(ray, ray));
  vec3 dir = ray * inversesqrt(d2);
  float incidence = max(0.,dot(-dir,normal));
  float axis = dot(dir,uTorchDir);
  if (incidence <= 0. || axis <= 0.) return 0.;
  vec3 view = world-eye;
  float alignment = dot(view,dir)*inversesqrt(max(.001,dot(view,view)));
  float returnLobe = smoothstep(.966,.9996,alignment);
  float beam = uDipped>0. ? dippedBeam(dir,uTorchDir,axis)
                             : .32*smoothstep(.72,.955,axis)+smoothstep(.936,.992,axis);
  // A small diffuse tail just above the dipped cut-off catches the lower
  // rail. It affects the sheet only, never the road or the sky.
  if(uDipped>0.) beam += .045*smoothstep(.89,.99,axis);
  float light = uTorch.w*beam*returnLobe*incidence*smoothstep(.55,2.4,d2)/(16.+d2);
  return 1.48*light/(light+.30);
}
`;

export function signSheet(material: MeshStandardMaterial) {
  const lighting = material.onBeforeCompile;
  material.customProgramCacheKey = () => 'Reflective direction signs';
  material.onBeforeCompile = function (shader, renderer) {
    lighting.call(this, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', signReturn + 'void main() {').replace(
      '#include <opaque_fragment>',
      `
        float beads=signSheet(vStreetWorld, transformDirectionByInverseViewMatrix(normal, viewMatrix), cameraPosition);
        outgoingLight+=diffuseColor.rgb*vec3(1.,.964,.86)*beads;
        #include <opaque_fragment>
      `,
    );
  };
}
