import { hart, hartLocal, hartPoint } from './heiligHart.ts';
import { courtKit } from './courtKit.ts';
import type { Site } from './livingCity.ts';

// The pedestrian gate is opposite the crossing. The sports hall and
// the four rows of cycle shelters have a different bearing from the wall.
export const hertogGate = { x: 121.05, z: 2482.4, angle: 0.895 };
const { x, z, angle } = hertogGate;
const c = Math.cos(angle),
  s = Math.sin(angle);
// along follows the wall towards the bike parking, depth points into campus.
export function gatePoint(along: number, depth: number) {
  return { x: x + along * c - depth * s, z: z + along * s + depth * c };
}
export function gateLocal(px: number, pz: number) {
  return { along: (px - x) * c + (pz - z) * s, depth: -(px - x) * s + (pz - z) * c };
}
// The public street labels stop short of the school. Follow the bend
// in the wall so the name changes only once the player is through.
export function schoolApproach(px: number, pz: number) {
  if (Math.abs(px - 120) > 47 || Math.abs(pz - 2500) > 52) return;
  const { along, depth } = gateLocal(px, pz);
  if (along < -22.2 || along > 56.15) return;
  const inside = depth - (Math.max(0, along - 38.44) * 2.93) / 17.71;
  if (inside <= 0) return inside > -14.1 ? 'Hertogstraat' : undefined;
  const { u, v } = hartLocal(px, pz);
  if ((u > 92 && v < 68) || (u > 61 && v > 18 && v < 24) || (u > 80 && v >= 38 && v < 68))
    return 'Heilig Hartinstituut';
}

export const schoolWalk = [
  gatePoint(2.1, -13.1),
  gatePoint(2.1, -3.3),
  gatePoint(0, -1.2),
  gatePoint(0, 6.45),
  hartPoint(91, 21.55),
  hartPoint(64, 21.55),
  hartPoint(64, 16.06),
];
const gate = courtKit(gatePoint, -angle);
const park = courtKit(hartPoint, -hart.yaw);
gate.sites.push(gate.site('Hertogpoort', 0, 0));
for (const side of [-1, 1]) {
  const near = side * 1.94;
  gate.line(near, 0, near, 3.54, 0.14, 2.38);
  gate.line(side * 1.14, 2.45, side * 1.14, 3.92, 0.1, 2.05);
}
function wall(a: number, b: number, d: number, e: number) {
  const length = Math.hypot(d - a, e - b),
    count = Math.round(length / 3.5);
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    gate.sites.push(
      gate.site('Kloostermuur', a + (d - a) * t, b + (e - b) * t, Math.atan2(b - e, d - a), length / (3.5 * count)),
    );
  }
  gate.line(a, b, d, e, 0.19, 2.52);
}
// Keep the cycle lane beside the pedestrian passage open on both sides.
gate.line(-5.45, 0, -5.45, 0.95, 0.12, 2.4);
wall(-22.2, 0, -5.45, 0);
wall(1.94, 0, 38.44, 0);
wall(38.44, 0, 56.15, 2.93);

export const shelterRows = [
  { u: 81.9, v: 43.1, bays: 4 },
  { u: 81.9, v: 50.6, bays: 4 },
  { u: 81.9, v: 58.1, bays: 5 },
  { u: 81.9, v: 64.9, bays: 5 },
];
// Pair the stands with a gap between pairs and a wider aisle between rows.
const bay = 4.9;
export const schoolBikes: Site[] = [];
for (const [row, { u, v, bays }] of shelterRows.entries()) {
  for (let j = 0; j < bays; j++) {
    const mid = u + bay * (j + 0.5);
    park.sites.push(park.site('Stalling', mid, v, 0, bay / 4.12));
    park.line(mid, v - 0.06, mid, v + 0.06, 0.096, 2.55);
    for (const side of [-1, 1])
      for (const dir of [-1, 1]) {
        const p = hartPoint(mid + dir * 0.96, v + side * 1.14);
        schoolBikes.push([
          'rack',
          p.x,
          p.z,
          -hart.yaw - (dir * Math.PI) / 2,
          1357 + row * 71 + j * 17 + side * 5 + dir,
        ]);
      }
  }
}
export const hertogSites = [...gate.sites, ...park.sites];
export function hertogFixtures() {
  return [...gate.barriers, ...park.barriers];
}
