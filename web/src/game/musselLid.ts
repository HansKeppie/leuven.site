import { MathUtils } from 'three';
const { smoothstep } = MathUtils;

export const musselLayer = 9;
export const openingSeconds = 2.8;
export function lidPose(time: number) {
  const lift = smoothstep(time, 0.12, 0.76);
  const tilt = smoothstep(time, 0.34, 1.66);
  const slide = smoothstep(time, 0.49, 1.61);
  const lower = smoothstep(time, 1.43, 2.1);
  // Release the seal before turning. The shallow handle lands in the empty
  // side plate. Keep the wide rim above the pot while the lid passes vertical.
  const roll = Math.PI * tilt;
  return {
    x: -0.326 * slide,
    y: 0.152 + 0.152 * lift + 0.06 * Math.sin(roll) - 0.178 * lower,
    roll,
    fog: smoothstep(time, 0.06, 0.47) * (1 - 0.83 * smoothstep(time, 1.03, openingSeconds)),
    plume: smoothstep(time, 0.16, 0.47) * (1 - smoothstep(time, 0.8, openingSeconds)),
    ceiling: 0.152 + 0.152 * lift + 0.39 * slide,
  };
}
