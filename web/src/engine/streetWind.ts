import { Vector4 } from 'three';
import { U } from './env.ts';

// World direction, absolute seconds and strength. A background tab and
// an invisible garden both skip frames. Neither should delay the gust.
// All rates below and in the garden are integer multiples of 0.01 rad/s
// so folding the clock here preserves the pose and its derivative.
export const windPeriod = 200 * Math.PI;
export const streetWind = { value: new Vector4(0, 0, 0, 0) };
export function sampleStreetWind(now: number, reduced: boolean) {
  const { x, y } = U.uWind.value;
  const speed = reduced ? 0 : Math.min(1, Math.sqrt(Math.max(0, U.uWave.value) * 1.8));
  streetWind.value.set(x, y, (now / 1000) % windPeriod, speed);
}

// A broad front travels downwind at about ten metres per second.
// Each object applies its own flex and lag at the same world location.
export const STREET_GUST = /* glsl */ `
  float streetGust(vec2 root,vec2 direction,float t){
    float d=dot(root,direction);
    return .43+.47*sin(2.15*t-.22*d)+.28*sin(3.74*t-.38*d+.9)+.12*sin(5.17*t-.47*d);
  }
`;
