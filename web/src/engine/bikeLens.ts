import { MathUtils, Matrix4, PerspectiveCamera, Vector3 } from 'three';

// A short exposure at the edges during a motorcycle ride. Keep only the
// last transform. No previous colour survives an occlusion or a cut.
export function bikeLens() {
  const previous = new Matrix4(),
    origin = new Vector3(),
    forward = new Vector3(),
    axis = new Vector3();
  const sample = { earlier: new Matrix4(), shutter: 0 };
  let last = -Infinity,
    aspect = 0;
  return (camera: PerspectiveCamera, now: number, speed: number, enabled: boolean) => {
    const dt = now - last;
    if (!enabled || speed < 7) {
      last = -Infinity;
      return;
    }
    camera.getWorldDirection(axis);
    const keep =
      dt > 0 &&
      dt <= 0.085 &&
      aspect === camera.aspect &&
      axis.dot(forward) > 0.96 &&
      camera.position.distanceToSquared(origin) < (speed * dt + 0.45) ** 2;
    if (keep) {
      sample.earlier.copy(previous);
      sample.shutter = Math.min(1, 0.012 / dt) * MathUtils.smoothstep(speed, 7, 20);
    }
    previous.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    origin.copy(camera.position);
    aspect = camera.aspect;
    forward.copy(axis);
    last = now;
    return keep ? sample : undefined;
  };
}
export type BikeExposure = NonNullable<ReturnType<ReturnType<typeof bikeLens>>>;

export const rush = /* glsl */ `
 uniform mat4 bikeFromClip;
 uniform float shutter;
 vec3 bikeEdges(vec3 base,float depth,float z){
   float edge=smoothstep(.22,.48,abs(vUv.x-.5));
   if(edge<=0.||z<2.6||z>38.)return base;
   vec4 prior=bikeFromClip*vec4(vUv*2.-1.,depth*2.-1.,1.);
   if(prior.w<.01)return base;
   vec2 px=vec2(textureSize(t,0));
   vec2 motion=((prior.xy/prior.w*.5+.5)-vUv)*px*shutter;
   float len=length(motion);
   if(len<.6)return base;
   vec2 delta=motion*(min(.43,3.8/len)*edge)/px;
   float a=lz(textureLod(d,vUv-delta,0.).r),b=lz(textureLod(d,vUv+delta,0.).r);
   // Preserve the sides of vehicles and people crossing the frame.
   if(max(abs(z-a),abs(z-b))>.032*z)return base;
   vec3 earlier=textureLod(t,vUv+delta,0.).rgb;
   vec3 later=textureLod(t,vUv-delta,0.).rgb;
   vec3 diff=max(abs(earlier-base),abs(later-base));
   float contrast=max(max(diff.x,diff.y),diff.z)/(.05+max(base.r,max(base.g,base.b)));
   return mix(base,(earlier+later)*.5,.57*edge*(1.-smoothstep(.59,1.1,contrast)));
 }
`;
