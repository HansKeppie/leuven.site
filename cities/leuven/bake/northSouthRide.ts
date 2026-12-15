import type { Point } from '../../../shared/game.ts';

export const northSouthRide = [
  // Vaartkom → Vismarkt via the Vaartstraat bridge
  { x: 94, z: -875.5, name: 'Vaartkom' },
  { x: 85, z: -876.5 },
  { x: 81.3, z: -844.5 },
  { x: 126, z: -834 },
  { x: 126.5, z: -826 },
  { x: 138, z: -821.5 },
  { x: 139.5, z: -805, name: 'Vaartstraat' },
  { x: 101, z: -765.5 },
  { x: 61, z: -725.5 },
  { x: 48.5, z: -703.5 },
  { x: 29, z: -655 },
  { x: 26, z: -572.5 },
  { x: 26, z: -490 },
  { x: 32, z: -444 },
  { x: 34, z: -399 },
  { x: 47.5, z: -316.5 },
  { x: 63, z: -234 },
  { x: 63.5, z: -227 },
  { x: 58, z: -224 },
  { x: -11, z: -205.5 },
  { x: -58, z: -168 },
  { x: -63, z: -168, name: 'Vismarkt' },
  // Vismarkt → Naamsestraat
  { x: -75, z: -130.5 },
  { x: -71, z: -119.5 },
  { x: -33.5, z: -85 },
  { x: -13.5, z: -63 },
  { x: -13, z: -19.5 },
  { x: -17, z: -15.5 },
  { x: -8, z: 18 },
  { x: -10, z: 71 },
  { x: -17, z: 86 },
  { x: -33.5, z: 123.5 },
  { x: -44, z: 138.5 },
  { x: -54, z: 170 },
  { x: -73, z: 210 },
  { x: -77.5, z: 227.5 },
  { x: -85.5, z: 237.5 },
  { x: -94, z: 261 },
  { x: -96.5, z: 274.5 },
  { x: -91, z: 277.5 },
  { x: -8.5, z: 299.5 },
  { x: 1, z: 302.5 },
  { x: 5.5, z: 304 },
  { x: 5.4, z: 321 },
  { x: 3.5, z: 335.5, name: 'Naamsestraat' },
  // Naamsestraat → Heverlee via Naamsepoort
  { x: -1, z: 375.5 },
  { x: -11, z: 458 },
  { x: -17.5, z: 518.5 },
  { x: -34, z: 605.5 },
  { x: -36, z: 627.5 },
  { x: -38.5, z: 631.5 },
  { x: -38.5, z: 638 },
  { x: -40.5, z: 699 },
  { x: -40.5, z: 743 },
  { x: -48.5, z: 743 },
  { x: -50, z: 759 },
  { x: -51.5, z: 773 },
  { x: -46, z: 779 },
  { x: -46, z: 787.5 },
  { x: -50, z: 795 },
  { x: -63, z: 876.5 },
  { x: -64, z: 886 },
  { x: -64.5, z: 910 },
  { x: -72, z: 910.5 },
  { x: -72.5, z: 921 },
  { x: -80.5, z: 996 },
  { x: -83, z: 1007 },
  { x: -84.5, z: 1022 },
  { x: -92.5, z: 1104 },
  { x: -107.5, z: 1178 },
  { x: -127, z: 1216.5 },
  { x: -149.5, z: 1236.5 },
  { x: -173, z: 1278.5, name: 'Naamsepoort' },
  { x: -191, z: 1330.5 },
  { x: -218.5, z: 1385 },
  { x: -267.5, z: 1467.5 },
  { x: -297.5, z: 1513.5 },
  { x: -314.5, z: 1544.5 },
  { x: -318, z: 1567.5 },
  { x: -321.5, z: 1650 },
  { x: -325, z: 1763.5 },
  { x: -325, z: 1846 },
  { x: -327, z: 1894 },
  { x: -331, z: 1920 },
  { x: -331, z: 1952, name: 'Heverlee' },
];

// Playwright calls the same steering function in the street view once per frame.
// It can request only W, S, A, D and Shift. The game decides how far the bike moves.
export function rideControls() {
  return (points: readonly Point[], i: number, x: number, z: number, yaw: number, speed: number) => {
    const goal = points[i], next = points[i + 1], last = points[i - 1];
    const distance = Math.hypot(goal.x - x, goal.z - z);
    const delta = Math.atan2(x - goal.x, z - goal.z) - yaw;
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
    const straight = Math.atan2(last.x - goal.x, last.z - goal.z);
    const bend = next ? Math.acos(Math.cos(Math.atan2(goal.x - next.x, goal.z - next.z) - straight)) : Math.PI;
    const passed = distance < (next ? Math.max(0.45, Math.min(1.7, 0.45 / (bend + 0.06))) : 0.55);
    // Brake before sharp corners. Keep some room for the fork to turn at low speed.
    const target = bend > 0.75 ? 1.55 : bend > 0.35 ? 2.45 : bend > 0.15 ? 4 : 6;
    const cruise = Math.min(9.4, Math.sqrt(target ** 2 + Math.max(0, distance - 2) * 12));
    const desired = Math.abs(turn) > 0.7 ? 0.3 : Math.abs(turn) > 0.35 ? 2 : cruise;
    return {
      passed,
      strafe: Math.abs(turn) < 0.014 ? 0 : -Math.sign(turn),
      sprint: desired > 6.2,
      forward: speed > desired + 0.35 ? -1 : speed < desired - 0.08 ? 1 : 0,
    };
  };
}
