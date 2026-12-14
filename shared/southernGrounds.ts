import { courtKit } from './courtKit.ts';

// Local metres. The three artificial clay courts share a fence. The
// natural grass pitch follows the eastern touchline at a different angle.
export const tennis = { x: -848.8, z: 1372.1, yaw: Math.atan2(16.65, 29.82), half: 17.1, end: 25.78 };
export const rugby = { x: -811.37, z: 1441.09, yaw: Math.atan2(19.73, 45.68), length: 90.7, width: 57.3 };
function frame({ x, z, yaw }: typeof tennis | typeof rugby) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  return {
    point: (u: number, v: number) => ({ x: x + c * u - s * v, z: z + s * u + c * v }),
    local: (px: number, pz: number) => ({ u: (px - x) * c + (pz - z) * s, v: (pz - z) * c - (px - x) * s }),
  };
}
export const { point: tennisPoint, local: tennisLocal } = frame(tennis);
export const { point: rugbyPoint, local: rugbyLocal } = frame(rugby);
const { site, sites, line, panels, barriers } = courtKit(tennisPoint, -tennis.yaw);
const { half, end } = tennis;
export const clayRows = [-17.02, 0.37, 17.29];
panels('Gaas', -half, -end, -half, end);
for (const side of [-1, 1]) {
  panels('Gaas', -half, side * end, half, side * end);
  for (const u of [-12.5, 12.5]) sites.push(site('Lichtmast', u, side * end, (side * Math.PI) / 2));
}
let start = -end;
for (const v of clayRows) {
  panels('Gaas', half, start, half, v - 1.11);
  start = v + 1.11;
  sites.push(site('Tennisnet', 0, v, Math.PI / 2));
  line(0, v - 6.25, 0, v + 6.25, 0.078, 1.08);
}
panels('Gaas', half, start, half, end);
for (const u of [-half, half]) {
  for (const v of [-8.22, 8.78]) sites.push(site('Lichtmast', u, v, u < 0 ? 0 : Math.PI));
}
export const southernClay = sites;
export const rugbyGoals = [-rugby.length / 2, rugby.length / 2].map((v) => {
  for (const u of [-2.8, 2.8])
    barriers.push({ ...rugbyPoint(u, v), radius: 0.1, parts: [{ radius: 0.1, bottom: 0, top: 8.52 }] });
  return { name: 'Rugbydoel', ...rugbyPoint(0, v), rotation: -rugby.yaw };
});
export const southernFixtures = () => barriers;
export const tennisRide = [
  [29.62, 36.52],
  [18.66, 16.75],
  [23.29, -26.55],
  [54.3, -22.61],
  [84.04, -17.71],
];
export function southernGround(x: number, z: number) {
  if (Math.abs(x + 825) > 65 || Math.abs(z - 1416) > 86) return;
  const t = tennisLocal(x, z);
  if (Math.abs(t.u) <= half && Math.abs(t.v) <= end) return 'street';
  if (t.u > half && t.u < 20.33 - 0.104 * t.v && clayRows.some((v) => Math.abs(t.v - v) < 1.12)) return 'path';
  const r = rugbyLocal(x, z);
  if (Math.abs(r.u) <= rugby.width / 2 && Math.abs(r.v) <= rugby.length / 2) return 'grass';
}

// Tree lines behind the rugby posts and beyond the far tennis fence.
export const pitchTrees = [
  ...Array.from({ length: 8 }, (_, i) => tennisPoint(-20.9 + Math.sin(3.2 * i), -22 + 6.41 * i)),
  ...Array.from({ length: 12 }, (_, i) => rugbyPoint(33.8 + 1.36 * Math.sin(2 * i), -22 + 6.19 * i)),
  ...Array.from({ length: 11 }, (_, i) => rugbyPoint(-26 + 5.33 * i, 51.25 + 1.83 * Math.sin(1.7 * i))),
].map(({ x, z }, i) => [x, z, 11 + ((i * 11) % 8)]);
