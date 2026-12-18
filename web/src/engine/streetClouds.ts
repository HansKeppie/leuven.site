import type { Vector3 } from 'three';

const densityScale = 0.00021;

// The wind reading is taken near the ground. Let the higher layer move
// faster. Integrate in texture space so a turn of the wind, a clock wrap
// or a switch to reduced motion leaves the current pattern in place.
export function driftClouds(
  deck: Vector3,
  x: number,
  z: number,
  speed: number,
  dt: number,
  rain: number,
  reduced: boolean,
) {
  deck.z = rain * 0.075;
  if (reduced) return;
  const step = Math.min(24, Math.max(0, speed * 3.2)) * densityScale * dt;
  deck.x -= x * step;
  deck.y -= z * step;
}

// Intersect the view and direct light rays with the same 540 m plane.
// The low-angle fade hides the singularity at the horizon. Only direct
// light is attenuated, so the sky fill and warm shop lights survive.
export const streetClouds = /* glsl */ `
uniform vec3 uCloudDeck;
vec2 cloudUV(vec3 origin, vec3 ray) {
  float reach=max(540.-origin.y,0.)/max(ray.y,.04);
  return (origin.xz+ray.xz*reach)*${densityScale}+uCloudDeck.xy;
}
float cloudMass(vec2 p) {
  return texture2D(uNoise,p).r*.62 + texture2D(uNoise,p*2.7+.3).r*.26
    + texture2D(uNoise,p*7.1+.7).r*.12 + uCloudDeck.z;
}
float cloudCover(float mass,float height) {
  float threshold=.65-.36*uCloud;
  return smoothstep(threshold-.075,threshold+.075,mass)*smoothstep(.04,.17,height)*smoothstep(0.,.10,uCloud);
}
float cloudLight(vec3 world) {
  float mass=cloudMass(cloudUV(world,uSunDir));
  return 1.-.62*cloudCover(mass,uSunDir.y);
}
`;
