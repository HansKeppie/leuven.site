import type { Point, RoamDrop } from '../../../shared/game.ts';

// A passing rider can be in reach behind the player. Keep E on the
// entrance while looking at it, then release it on a turn back to the
// street. Leave a small margin between acquiring and losing focus so
// slight aim corrections on a touch screen don't alternate the prompt.
export function entranceFocus() {
  let held: Point | undefined;
  return (visitor: RoamDrop, door?: Point) => {
    if (!door) {
      held = undefined;
      return false;
    }
    const dx = visitor.x - door.x,
      dz = visitor.z - door.z;
    const ahead = dx * Math.sin(visitor.yaw) + dz * Math.cos(visitor.yaw);
    const facing = ahead >= (held === door ? 0.57 : 0.7) * Math.hypot(dx, dz);
    held = facing ? door : undefined;
    return facing;
  };
}
