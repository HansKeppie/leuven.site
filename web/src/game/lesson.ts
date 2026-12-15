import { MathUtils } from 'three';
import type { Explorer, Point } from '../../../shared/game.ts';
import { canalAngle, north, quay, waterline } from '../../../shared/vaartkom.ts';
import type { Cruise } from './boating.ts';
import type { Vessel } from './mooring.ts';

const bank = north(114);
export const school: Vessel = {
  name: 'Vaarles',
  berth: { u: 114, d: bank + 2.95, heading: 0 },
  approach: { u: 114, d: 11.62, heading: 0, ...quay(114, 11.62) },
  step: { ...quay(114, bank - 1.42), yaw: -Math.PI - canalAngle, height: waterline + 1.38 },
};
export const waiting = { ...quay(115.53, bank - 1.61), yaw: school.step.yaw - 0.27, height: school.step.height };
export const atLesson = (p: Point) => Math.hypot(p.x - school.step.x, p.z - school.step.z) < 1.17;
export const boarding = 3.35;
export const handover = 3.06;
export const ashore = 7.95;
export function lesson(solo = false) {
  return { solo, elapsed: solo ? handover : 0, direction: 0, drift: 0 };
}

export function lessonAction(b: Cruise) {
  const turn = b.lesson;
  if (!turn || turn.elapsed >= handover || (b.transfer && b.transfer.time < boarding + 0.22)) return;
  if (turn.direction === 0) return 'Take helm (E)';
  if (turn.direction === 1 && turn.elapsed < 2.1) return 'Cancel (E)';
}
export function changeHands(b: Cruise) {
  if (!lessonAction(b)) return;
  const turn = b.lesson!;
  turn.direction = turn.direction === 0 ? 1 : -1;
}

export function advanceLesson(b: Cruise, p: Explorer, dt: number) {
  const turn = b.lesson;
  if (!turn || turn.elapsed === handover) return false;
  turn.elapsed = MathUtils.clamp(turn.elapsed + turn.direction * dt, 0, handover);
  if (turn.elapsed === 0) turn.direction = 0;
  if (!b.transfer) {
    // When the player waits or interrupts, the skipper keeps the training
    // boat on a short, slow shuttle in the clear middle of the basin.
    turn.drift += dt * 0.51;
    b.u = school.approach.u + 1.45 * Math.sin(turn.drift);
    b.speed = 0.7395 * Math.cos(turn.drift);
    Object.assign(p, quay(b.u, b.d));
  }
  return true;
}
