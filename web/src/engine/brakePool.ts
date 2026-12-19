import { Vector3, Vector4, type Object3D } from 'three';

// The player can ride one motorcycle at a time. Reuse the same emitter
// across both models and keep the branch out of every non-ground material.
export const brakeUniforms = {
  uBikeStop: { value: new Vector4(0, 0, 0, 0) },
  uBikeRear: { value: new Vector3() },
};

export function brakeLight(lens?: Object3D) {
  const centre = brakeUniforms.uBikeStop.value;
  if (!lens?.visible) {
    centre.w = 0;
    return;
  }
  lens.updateWorldMatrix(true, false);
  centre.setFromMatrixPosition(lens.matrixWorld);
  centre.w = 1;
  brakeUniforms.uBikeRear.value.set(-1, -0.26, 0).transformDirection(lens.matrixWorld);
}

export const brakePool = /* glsl */ `
uniform vec4 uBikeStop;
uniform vec3 uBikeRear;
vec3 brakeIrradiance(vec3 world, vec3 normal){
  vec3 ray=world-uBikeStop.xyz;
  float d2=dot(ray,ray);
  // Exclude the other carriageway even for a steeply banked bike.
  if(d2>=9. || abs(ray.y)>1.65) return vec3(0.);
  vec3 dir=ray*inversesqrt(max(d2,.01));
  float cone=smoothstep(.57,.93,dot(dir,uBikeRear));
  float rear=smoothstep(.08,.38,dot(ray.xz,uBikeRear.xz));
  float range=1.-d2*d2/81.;
  float facing=max(0.,dot(normal,-dir));
  return vec3(1.,.017,.006)*(3.1*rear*cone*facing*range/max(.16,d2));
}
`;
