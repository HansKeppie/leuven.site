import type { Vector3 } from 'three';
import type { Point } from '../../../shared/game.ts';
import { entranceHall } from '../../../shared/groteMarkt.ts';
import { emergencyRoom } from '../../../shared/spoed.ts';
import { glassRoom } from '../../../shared/zarza.ts';
import { peacockRoom } from '../../../shared/raffat.ts';

// These closed rooms open onto the road through one front wall. Street
// markings in the half-plane behind it can bleed through the distant
// skirting at grazing angles. Keep the full overlay outside and in flight.
const doors = new Map<object, { inside: (p: Point) => boolean; s: number; c: number; limit: number }>();
for (const room of [emergencyRoom, entranceHall, glassRoom, peacockRoom]) {
  const { x, z, yaw } = room.point(0, 0);
  const s = Math.sin(yaw),
    c = Math.cos(yaw);
  doors.set(room, { inside: (p) => !!room.visit(p)?.inside, s, c, limit: x * s + z * c + 0.03 });
}

export function pavingDoor(out: Vector3, eye: Point & { y: number }, indoors?: { room: object; height: number }) {
  const door = indoors && eye.y < indoors.height + 3.2 ? doors.get(indoors.room) : undefined;
  if (door?.inside(eye)) out.set(door.s, door.c, door.limit);
  else out.set(0, 0, 0);
}
