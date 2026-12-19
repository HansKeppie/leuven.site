import type { Point } from '../../../shared/game.ts';
import { chalkAt, type Direction } from './chalkRun.ts';

export type PracticeRide = { dir: Direction; along: number; speed: number };

// Speed limit along the original walk. Keep a margin beyond the rider's
// automatic stop boundary so a walker waiting here cannot lock both sides.
export function crossingStep(ride: PracticeRide, walker: Point, heading: number, speed: number) {
  const pos = chalkAt(walker, ride.dir);
  if (pos.along < -1 || pos.along > 15.8 || Math.abs(pos.side) > 4.5) return;
  const step = chalkAt({ x: walker.x + Math.sin(heading), z: walker.z + Math.cos(heading) }, ride.dir);
  const inward = (pos.side - step.side) * Math.sign(pos.side);
  if (Math.abs(inward) < 0.27) return;
  // A pedestrian already crossing has priority. The motorbike brakes
  // until they reach the far edge. Do not sidestep back into its path.
  const across = Math.abs(pos.side);
  const ahead = pos.along - ride.along;
  if (inward < 0 || across < 1.53 || ahead < -1.05 || ride.speed < 0.4) return speed;
  const arrival = Math.max(0, ahead / ride.speed);
  const entry = (across - 1.48) / (speed * inward);
  if (arrival > 3.3 || entry > arrival + 0.85) return speed;

  // At walking speed there is time to cross before a distant rider.
  const relative = ride.speed - speed * (step.along - pos.along);
  const clear = (across + 1.48) / (speed * inward);
  if (ahead > 1.4 && relative * (clear + 0.45) < ahead - 1.2) return speed;
  const remaining = Math.max(0, (across - 1.72) / inward);
  // Brake at 1.55 m/s² as the remaining stride shortens.
  return Math.min(speed, Math.sqrt(3.1 * remaining));
}

export function crossingLook(previous: number, yielding: boolean, toRider: number, dt: number) {
  const angle = Math.atan2(Math.sin(toRider), Math.cos(toRider));
  const target = yielding ? Math.min(0.78, Math.max(-0.78, angle)) : 0;
  return previous + (target - previous) * (1 - Math.exp(-dt * (yielding ? 6 : 4)));
}

// A following cyclist already has a 1.41 m emergency stop in the crowd
// solver. Start braking upstream so the front wheel settles behind a
// waiting pedestrian before that stop engages.
export function followingSpeed(bike: Point, heading: number, waiting: Point) {
  const x = waiting.x - bike.x,
    z = waiting.z - bike.z;
  const dx = Math.sin(heading),
    dz = Math.cos(heading);
  const ahead = x * dx + z * dz;
  if (ahead <= 0 || ahead >= 7 || Math.abs(x * dz - z * dx) >= 0.62) return Infinity;
  return Math.sqrt(5.2 * Math.max(0, ahead - 1.62));
}
