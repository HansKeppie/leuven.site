import { expect, it } from 'vitest';
import type { Pose } from '../../../shared/presence.ts';
import { aislePoint, cafeArrival, windowSeats } from '../../../shared/werfSeats.ts';
import { chairMotion } from '../../../web/src/game/chairMotion.ts';
import { remoteMotion } from '../../../web/src/game/remoteMotion.ts';

const centre = { y: 34.82, speed: 0, jacket: 0 };
const gap = (a: Pick<Pose, 'x' | 'z'>, b: Pick<Pose, 'x' | 'z'>) => Math.hypot(a.x - b.x, a.z - b.z);
const seat: Pose = { ...windowSeats[5], ...centre, mode: 'seated' };
const start: Pose = { ...cafeArrival(seat)!, ...centre, mode: 'walk' };

it.each([30, 60, 120])('uses the same foot plants at all eight chairs at %i fps', (fps) => {
  for (const target of windowSeats) {
    const next: Pose = { ...seat, ...target, tick: 350 };
    const from: Pose = { ...start, ...cafeArrival(target)!, tick: 0 };
    const transfer = chairMotion(from),
      advance = remoteMotion(from);
    const clear: Pose = { ...from, ...aislePoint(from, new Map([[4, from]]))!, tick: 2410 };
    expect(gap(clear, from)).toBeGreaterThan(0.53);
    let largest = 0,
      slip = 0,
      last;
    for (const p of [next, clear]) {
      for (let i = 0; i < fps * 1.6; i++) {
        const { pose, warped } = advance(p, 1 / fps);
        const frame = transfer(p, pose, 1 / fps, warped);
        if (frame && last) {
          largest = Math.max(largest, gap(frame.root, last.root));
          slip = Math.max(slip, Math.min(gap(frame.feet[0], last.feet[0]), gap(frame.feet[1], last.feet[1])));
        }
        last = frame;
      }
      if (p === next) {
        expect(last?.sink).toBe(1);
        expect(gap(last!.root, target)).toBeLessThan(1e-6);
      } else expect(last).toBeUndefined();
    }
    expect(largest).toBeLessThan(4 / fps);
    expect(slip).toBeLessThan(0.001);
  }
});
it('reverses a short visit, starts a new observer seated and clears on a warp', () => {
  const move = chairMotion(start);
  for (let i = 0; i < 38; i++) move(seat, seat, 1 / 60, false);
  const a = move(seat, seat, 1 / 60, false)!;
  const b = move(start, start, 1 / 60, false)!;
  expect(gap(a.root, b.root)).toBeLessThan(0.04);
  const join = chairMotion(seat);
  expect(join(seat, seat, 0.016, false)?.sink).toBe(1);
  const other = { ...seat, ...windowSeats[4] };
  expect(gap(join(other, other, 0.016, false)!.root, other)).toBeLessThan(0.001);
  expect(join(start, start, 0.016, true)).toBeUndefined();
  const bench: Pose = { ...seat, z: 0 };
  expect(move(bench, bench, 0.01, true)).toBeUndefined();
});
