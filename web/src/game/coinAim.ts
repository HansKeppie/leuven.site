import { guitarist } from '../../../shared/groteMarkt.ts';
import type { Point } from '../../../shared/game.ts';

// Keep the throw on the audience side, clear of the stool and the easel.
// The narrowest portrait arrival is about 3.6 m from the case.
export function coinAim(player: Point & { yaw: number; pitch: number }, target: Point) {
  const dx = player.x - target.x, dz = player.z - target.z;
  const distance = Math.hypot(dx, dz);
  if (distance < 0.25 || distance > 3.65 || player.pitch > 0.48) return;
  if (dx * Math.sin(guitarist.yaw) + dz * Math.cos(guitarist.yaw) < -0.07) return;
  const yaw = Math.atan2(dx, dz);
  if (Math.cos(player.yaw - yaw) < 0.64) return;
  return { yaw, pitch: -Math.min(0.95, Math.atan2(0.95, distance)) };
}
