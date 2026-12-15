import { clearPath, type Point, type RoamDrop, type WalkGrid } from '../../../shared/game.ts';

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const steps = Array.from({ length: 8 }, (_, i) => ({
  x: Math.cos((i * Math.PI) / 4) * 0.85,
  z: Math.sin((i * Math.PI) / 4) * 0.85,
}));

// Require space for a step in every direction. A centre point alone can
// be legal while the player is wedged between a chair and a railing.
export function clearPavement(nav: WalkGrid, p: Point, available: (p: Point) => boolean) {
  if (!nav.positionOpen(p) || !available(p)) return false;
  return steps.every(({ x, z }) => {
    const to = { x: p.x + x, z: p.z + z };
    return available(to) && clearPath(nav, p, to);
  });
}

export function pavementTrail(available: (p: Point) => boolean) {
  const trail: RoamDrop[] = [];
  let probe: Point | undefined;
  let retry = 0;
  return {
    record(nav: WalkGrid, { x, z, yaw }: RoamDrop, dt: number) {
      // Retry a stationary player after streaming, including a direct link.
      retry -= dt;
      if (probe && distance(probe, { x, z }) < 0.45 && retry > 0) return;
      probe = { x, z };
      retry = 0.5;
      if (!clearPavement(nav, probe, available)) return;
      if (trail.length && distance(trail[0], probe) < 0.45) trail[0].yaw = yaw;
      else trail.unshift({ x, z, yaw });
      if (trail.length > 32) trail.pop();
    },
    previous(nav: WalkGrid, here: Point) {
      // A bus or seasonal stand may now occupy a previously clear spot.
      return trail.find((p) => distance(p, here) >= 1.6 && clearPavement(nav, p, available));
    },
    rewind(p: RoamDrop) {
      const index = trail.indexOf(p);
      if (index >= 0) trail.splice(0, index);
      probe = undefined;
    },
  };
}
