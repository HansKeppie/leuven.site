import { MathUtils } from 'three';
import { domusPlan, taproom } from '../../../shared/domus.ts';
import type { Point } from '../../../shared/game.ts';
import { cafeSteps } from '../../../shared/werf.ts';
import { stairMotion, treadFoot } from './churchStairs.ts';

const { smoothstep } = MathUtils;

// Keep the front of a 37 cm shoe behind the next riser on these short
// treads. The heel can overhang the outer lip.
export function cafeFoot(d: number, side: number, ground: number, stopped: number, landing: number, steps = cafeSteps) {
  const { first, run, tread } = steps;
  return treadFoot(d, side, stopped, first + 0.05, run, (i) => tread(i, ground, landing));
}

export function cafeMotion(terrain?: (x: number, z: number) => number, steps = cafeSteps) {
  return stairMotion(terrain, {
    yaw: steps.yaw,
    local: steps.room.local,
    point: steps.room.point,
    weight: (u, d) =>
      smoothstep(d, -0.32, 0.21) * (1 - smoothstep(d, 1.28, 1.72)) * (1 - smoothstep(Math.abs(u), 0.31, 0.55)),
    foot: (d, side, ground, stopped, landing) => cafeFoot(d, side, ground, stopped, landing, steps),
  });
}

// The body follows the line between treads. The camera can lag behind
// independently while each shoe still lands on a flat cap.
export function cafeLevel(d: number, ground: number, landing: number, steps = cafeSteps) {
  const { first, run, tread } = steps;
  if (d <= first) return landing;
  const position = (d - first) / run;
  const i = Math.floor(position);
  return MathUtils.lerp(tread(i, ground, landing), tread(i + 1, ground, landing), position - i);
}

export function cafeCamera({ u, d }: { u: number; d: number }, full = 1.65) {
  if (d >= full || Math.abs(u) >= 1.8) return;
  // Reach first person at the threshold. Taper sideways too, so a walk
  // past the door never snaps the lens towards the player.
  return {
    length: Math.max(smoothstep(d, 0.46, full), smoothstep(Math.abs(u), 0.31, 1.8)),
    open: () => undefined,
  };
}

// Two low, uncovered tables flank the entrance. The walk grid blocks
// their entire columns, including empty air above the tabletops.
export function taproomCamera(person: Point, base: number | undefined) {
  if (base === undefined) return;
  const { u, d } = taproom.local(person);
  if (d > 8 || Math.abs(u) > 7 || d <= -domusPlan.depth) return;
  if (d < 0.46 && Math.abs(u + domusPlan.door) >= domusPlan.halfWidth) return;
  return {
    length: cafeCamera({ u: d < 0.46 ? 0 : u, d }, 1.32)?.length ?? 1,
    open(p: Point & { y: number }) {
      if (p.y < base + 1.35) return;
      const { u, d } = taproom.local(p);
      const x = u + domusPlan.door;
      if ((x - (x < 0 ? -1.28 : 1.24)) ** 2 + (d - 2.5) ** 2 < 0.83 ** 2) return true;
    },
  };
}
