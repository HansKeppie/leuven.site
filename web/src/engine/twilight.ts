import { Vector3 } from 'three';

export const twilightUniforms = {
  uSunDisc: { value: new Vector3(0, 1, 0) },
  uTwilightMix: { value: 0 },
  uLowAir: { value: new Vector3() },
  uAfterglow: { value: new Vector3() },
  uRose: { value: new Vector3() },
};

// A compact, art-directed approximation in linear light. Interpolate the
// shaded horizon, forward glow and the higher pink band separately as the
// sun sets. No new texture unit on the already full ground material.
const samples = [
  // altitude, horizon away from sun, added light towards sun, rose band
  [-12, 0.024, 0.036, 0.083, 0.015, 0.008, 0.004, 0.008, 0.004, 0.012],
  [-8, 0.049, 0.081, 0.166, 0.21, 0.049, 0.008, 0.041, 0.012, 0.033],
  [-5, 0.082, 0.135, 0.255, 0.54, 0.127, 0.013, 0.13, 0.046, 0.078],
  [-2, 0.126, 0.191, 0.312, 0.95, 0.238, 0.024, 0.29, 0.083, 0.086],
  [0, 0.175, 0.249, 0.373, 1.31, 0.375, 0.014, 0.41, 0.129, 0.072],
  [3, 0.246, 0.338, 0.474, 1.37, 0.523, 0.054, 0.39, 0.143, 0.093],
  [7, 0.409, 0.523, 0.661, 0.86, 0.31, 0.043, 0.225, 0.085, 0.043],
  [15, 0.604, 0.741, 0.881, 0.37, 0.114, 0.036, 0.062, 0.026, 0.008],
];
function ease(t: number) {
  t = Math.min(1, Math.max(0, t));
  return t * t * (3 - 2 * t);
}
export function updateTwilight(altitude: number, overcast: number) {
  const { uTwilightMix, uLowAir, uAfterglow, uRose } = twilightUniforms;
  uTwilightMix.value = ease((altitude + 12) / 4) * ease((15 - altitude) / 8) * (1 - ease(overcast));
  let i = 0;
  while (i < samples.length - 2 && altitude > samples[i + 1][0]) i++;
  const a = samples[i],
    b = samples[i + 1];
  const t = Math.max(0, Math.min(1, (altitude - a[0]) / (b[0] - a[0])));
  const value = (j: number) => a[j] + (b[j] - a[j]) * t;
  uLowAir.value.set(value(1), value(2), value(3));
  uAfterglow.value.set(value(4), value(5), value(6));
  uRose.value.set(value(7), value(8), value(9));
}

export const twilightAir = /* glsl */ `
uniform vec3 uSunDisc,uLowAir,uAfterglow,uRose;
uniform float uTwilightMix;
vec3 lowAir(vec3 ray) {
  float facing=max(0.,dot(ray,uSunDisc));
  float lobe=facing*facing;
  return uLowAir + uAfterglow*(.08+.31*lobe+.61*lobe*lobe*lobe);
}
vec3 hazeColour(vec3 ray) {
  if(uTwilightMix<=0.)return uFogCol;
  vec3 dir=ray*inversesqrt(max(.0001,dot(ray,ray)));
  return mix(uFogCol,lowAir(dir),uTwilightMix*.86);
}
`;
export const twilightSky = /* glsl */ `
vec3 skyGradient(vec3 d,vec3 base) {
  if(uTwilightMix<=0.)return base;
  float h=max(d.y,0.);
  float belt=smoothstep(.005,.112,h)*(1.-smoothstep(.112,.39,h));
  vec3 zenith=uZenith*vec3(.62,.85,1.12);
  vec3 sky=mix(lowAir(d),zenith,1.-exp(-h*6.2));
  sky+=uRose*belt;
  return mix(base,sky,uTwilightMix);
}
float discVisibility(vec3 d) {
  return smoothstep(-.008,.006,d.y)*smoothstep(-.036,.0,uSunDisc.y);
}
`;
