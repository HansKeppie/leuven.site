import type { Point } from './game.ts';
import type { publicRoom } from './publicRoom.ts';

// A short flight ending at a shop door. The last rise meets a sloping
// pavement, so use its height at the walker instead of a fixed bottom.
export function doorSteps(
  room: Pick<ReturnType<typeof publicRoom>, 'local' | 'point'>,
  yaw: number,
  first: number,
  run: number,
  rise: number,
  count: number,
) {
  function tread(i: number, ground: number, floor: number) {
    return i >= count ? ground : Math.max(ground, floor - Math.max(0, i) * rise);
  }
  function pace(p: Point, sprint: boolean) {
    const { u, d } = room.local(p);
    if (Math.abs(u) > 0.54 || d < -0.3 || d > 1.8) return 1;
    const t = Math.min(1, (d + 0.3) / 0.56, (1.8 - d) / 0.54, (0.54 - Math.abs(u)) / 0.22);
    const target = run * (sprint ? 5 / 6.8 : 3 / 2.45);
    return 1 + (target - 1) * t * t * (3 - 2 * t);
  }
  return { room, yaw, first, run, rise, count, tread, pace };
}
