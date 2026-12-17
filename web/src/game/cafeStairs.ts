import { MathUtils } from 'three';
import { werf } from '../../../shared/fittedFronts.ts';
import { cafeSteps, cafeTread, deWerf } from '../../../shared/werf.ts';
import { stairMotion, treadFoot } from './churchStairs.ts';

const { first, run } = cafeSteps;
const { smoothstep } = MathUtils;

// Keep the front of a 37 cm shoe behind the next riser on these short
// treads. The heel can overhang the outer lip.
export function cafeFoot(d: number, side: number, ground: number, stopped: number, landing: number) {
  return treadFoot(d, side, stopped, first + 0.05, run, (i) => cafeTread(i, ground, landing));
}

export function cafeMotion(terrain?: (x: number, z: number) => number) {
  return stairMotion(terrain, {
    yaw: werf.yaw,
    local: deWerf.local,
    point: deWerf.point,
    weight: (u, d) =>
      smoothstep(d, -0.32, 0.21) * (1 - smoothstep(d, 1.28, 1.72)) * (1 - smoothstep(Math.abs(u), 0.31, 0.55)),
    foot: cafeFoot,
  });
}

// The body follows the line between treads. The camera can lag behind
// independently while each shoe still lands on a flat cap.
export function cafeLevel(d: number, ground: number, landing: number) {
  if (d <= first) return landing;
  const position = (d - first) / run;
  const i = Math.floor(position);
  return MathUtils.lerp(cafeTread(i, ground, landing), cafeTread(i + 1, ground, landing), position - i);
}

export function cafeCamera({ u, d }: { u: number; d: number }) {
  if (d >= 1.65 || Math.abs(u) >= 1.8) return;
  // Reach first person at the threshold. Taper sideways too, so a walk
  // past the door never snaps the lens towards the player.
  return {
    length: Math.max(smoothstep(d, 0.46, 1.65), smoothstep(Math.abs(u), 0.31, 1.8)),
    open: () => undefined,
  };
}
