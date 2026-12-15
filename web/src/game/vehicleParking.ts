import type { Point } from '../../../shared/game.ts';
import { hallEntrance } from '../../../shared/bibliotheek.ts';
import { galleryPoint } from '../../../shared/kunsten.ts';
import { churchPoint } from '../../../shared/sintMichiel.ts';
import { doorstep, venues } from './venues.ts';

// Reserve a walkable strip out from the actual door, including doors
// offset from the centre of a shop front. Project both vehicle axes.
const doors = [...venues.map((v) => doorstep(v, 0)), hallEntrance, galleryPoint(0, 0), churchPoint(0, 0)].map(
  ({ x, z, yaw }) => ({ x: x + Math.sin(yaw), z: z + Math.cos(yaw), s: Math.sin(yaw), c: Math.cos(yaw), yaw }),
);

export function blocksEntrance(p: Point, yaw: number, length: number, width: number) {
  for (const door of doors) {
    const x = p.x - door.x,
      z = p.z - door.z;
    if (Math.abs(x) > 5 || Math.abs(z) > 5) continue;
    const c = Math.abs(Math.cos(yaw - door.yaw)),
      s = Math.abs(Math.sin(yaw - door.yaw));
    if (
      Math.abs(x * door.c - z * door.s) < 0.81 + length * c + width * s &&
      Math.abs(x * door.s + z * door.c) < 1.34 + width * c + length * s &&
      Math.abs(x * Math.cos(yaw) - z * Math.sin(yaw)) < length + 0.81 * c + 1.34 * s &&
      Math.abs(x * Math.sin(yaw) + z * Math.cos(yaw)) < width + 1.34 * c + 0.81 * s
    )
      return true;
  }
  return false;
}
