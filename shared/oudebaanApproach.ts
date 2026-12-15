import { accessLawns, accessEdges, accessPaths, screenWalls } from './vengerhofCourt.ts';
import { loopEdges, loopLawns, loopPaths } from './rondelaanLoop.ts';
import rosePlots from './rozenCourt.json' with { type: 'json' };
import { streamWall, bankShrubs, eastLip } from './loosbeek.ts';
import valley from './loosbeek.json' with { type: 'json' };
import { kx, kz, courtEdges, courtLawns, courtPaths } from './korbeekhof.ts';
import { hofX, hofZ, hofEdges, hofLawns, hofPaths } from './vengerhof.ts';
import { vx, vz, vengerEdges, vengerLawns, vengerPaths } from './vengerstraat.ts';
import { bendX, bendZ, bendLawns, bendPaths, bendEdges } from './oudebaanBend.ts';
import { rondX, rondZ, rondPaths, rondLawns, rondEdges } from './rondelaan.ts';
import { rozenHedges, rozenLawns, rozenPaths, rx, rz } from './rozenlaan.ts';
// Distances east of x 4100. GRB WGO gives 6.1 m between kerb lines.
// The front boundary sits 5 m either side of the centre (+/- 30 cm).
// Depth runs from that boundary into the plot.
export const north = -1,
  south = 1;
export function approachPoint(side: number, along: number, depth: number) {
  return { x: 4100 + along, z: 2026.225 - 0.0587 * along + side * (5 + depth) };
}
export function approachPavement(x: number, z: number) {
  // Stay at least 70 cm clear of the fronts that meet the public pavement.
  return x >= 4101 && x <= 4247 && Math.abs(z - 2026.225 + 0.0587 * (x - 4100)) <= 4.16;
}
type Part =
  | 'plumes'
  | 'urn'
  | 'whitePier'
  | 'whiteWall'
  | 'mailPier'
  | 'privet'
  | 'yew'
  | 'wall'
  | 'rail'
  | 'picket'
  | 'pier'
  | 'postbox'
  | 'shrub';
export type FrontPart = { kind: Part; x: number; z: number; w: number; h: number; d: number; angle: number };
export const approachParts: FrontPart[] = [];
export const approachLawns: number[][] = [...rozenLawns];
export const approachPaving: number[][] = [];
export const openDrives: { side: number; along: number; depth: number }[] = [];
type Run = [start: number, end: number];
function streetSide(side: number) {
  function area(a: number, b: number, depth: number, from = 0) {
    return [
      [a, from],
      [b, from],
      [b, depth],
      [a, depth],
    ].flatMap(([s, t]) => {
      const { x, z } = approachPoint(side, s, t);
      return [x, z];
    });
  }
  function line(kind: Part, a: number, b: number, h: number, d: number, from: number, to = from) {
    const p = approachPoint(side, a, from),
      q = approachPoint(side, b, to);
    // Flip the mail slots to face the pavement on the other side.
    const flip = side === south ? Math.PI : 0;
    approachParts.push({
      kind,
      x: (p.x + q.x) / 2,
      z: (p.z + q.z) / 2,
      w: Math.hypot(q.x - p.x, q.z - p.z),
      d,
      h,
      angle: Math.atan2(q.z - p.z, q.x - p.x) + flip,
    });
  }
  function drive([a, b]: Run, depth: number) {
    approachPaving.push(area(a, b, depth, -0.12));
    openDrives.push({ side, along: (a + b) / 2, depth });
  }
  function path(a: number, b: number, depth: number, from = -0.12) {
    approachPaving.push(area(a, b, depth, from));
  }
  function wall(a: number, b: number, h = 0.51) {
    line('wall', a, b, h, 0.26, 0.38);
  }
  function hedge(a: number, b: number, h: number, back = 0.55) {
    line(h > 1 ? 'yew' : 'privet', a, b, h, 0.65, back);
  }
  function divider(a: number, depth: number, h: number) {
    line('privet', a, a, h, 0.58, 0.68, depth);
  }
  function mailbox(a: number, stone = false) {
    const w = stone ? 0.57 : 0.42;
    line(stone ? 'pier' : 'postbox', a - w / 2, a + w / 2, 1.14, stone ? 0.46 : 0.31, 0.41);
  }
  function gate(a: number, b: number) {
    path(a, b, 6.6);
    line('picket', a, b, 1.01, 0.14, 0.4);
  }
  function shrub(a: number, depth: number, r: number, h: number) {
    line('shrub', a - r, a + r, h, 2 * r, depth);
  }
  return { line, area, drive, path, wall, hedge, divider, mailbox, gate, shrub };
}

// Extend the northern yards under the set-back buildings and leave the
// three terraced fronts on the pavement.
{
  const { line, area, drive, path, wall, hedge, divider, mailbox, gate, shrub } = streetSide(north);
  for (const [a, b] of [
    [1, 17.7],
    [17.7, 37.8],
    [37.8, 43],
    [49.6, 61.2],
    [61.2, 73.9],
    [73.9, 90.6],
    [90.6, 107.4],
    [107.4, 124.5],
    [124.5, 127.9],
  ])
    approachLawns.push(area(a, b, 12));
  // 44 and 40. Two separate paths reach the doors past the garden walls.
  drive([8.2, 14.7], 8.3);
  hedge(1.3, 4.76, 0.84);
  hedge(6.34, 7.4, 0.84);
  mailbox(7.7, true);
  path(5, 6.1, 7.3);
  divider(17.6, 10, 1.52);
  shrub(3.2, 2.4, 0.88, 1.14);
  shrub(15.8, 3.8, 0.65, 1.38);
  drive([18, 21.5], 10.7);
  drive([25.7, 28.7], 7.2);
  wall(21.7, 25.1);
  mailbox(25.3, true);
  wall(29, 31.9);
  gate(31.95, 33.2);
  wall(33.25, 37.3);
  hedge(33.3, 36.9, 0.86, 1.06);
  shrub(23, 2.7, 0.78, 0.62);
  // 38 abuts the footway. 36 and 34 share a party wall.
  drive([38.1, 41.8], 10.6);
  divider(37.8, 9.7, 1.34);
  mailbox(42.4);
  drive([50, 54.1], 9.4);
  wall(54.5, 60.9, 0.48);
  hedge(54.6, 60.7, 0.81, 1);
  mailbox(54.57, true);
  path(60.9, 62.2, 6.95);
  mailbox(62.52);
  drive([70.7, 73.8], 10.6);
  wall(62.85, 70.2, 0.39);
  shrub(64.3, 2.3, 0.52, 0.7);
  shrub(69.1, 3.4, 0.88, 1.35);
  // 32, 30 and 28 have broad planted strips and separate parking aprons.
  drive([74.2, 78.5], 9.9);
  mailbox(78.9);
  path(79.4, 80.6, 8.5);
  wall(81, 89.8, 0.46);
  hedge(81, 89.8, 1.03, 1.12);
  for (const a of [82.3, 84.8, 88.18, 89.41]) {
    shrub(a, 3.54, 1.46, 2.1 + 0.49 * Math.sin(a));
    line('plumes', a - 1.11, a + 1.11, 2.63 + 0.38 * Math.cos(a), 1.79, 1.65);
  }
  shrub(87.6, 2.5, 1.11, 1.78);
  shrub(85.7, 2.6, 0.57, 0.79);
  divider(90.5, 10, 1.34);
  drive([92.2, 96.2], 10.55);
  shrub(91.23, 2.9, 0.888, 2.364);
  drive([100.56, 104.46], 10.62);
  wall(96.36, 100.38, 0.214);
  shrub(97.42, 2.02, 0.92, 1.38);
  shrub(98.74, 2.24, 1.076, 1.027);
  shrub(99.73, 3.4, 0.664, 0.87);
  for (const a of [105.41, 106.27]) {
    shrub(a, 1.74, 1.073, 1.915);
    shrub(a, 3.95, 1.026, 2.27);
  }
  line('plumes', 103.92, 106.29, 2.54, 1.94, 1.22);
  divider(107.3, 10, 1.65);
  drive([112.1, 115.5], 11.4);
  drive([117.6, 121.8], 11.1);
  mailbox(111.74);
  hedge(108, 111.29, 0.82);
  shrub(109.7, 4.36, 0.98, 1.81);
  divider(124.4, 11, 1.58);
  drive([124.8, 127.53], 11.5);
  // Return the narrow paths along the wall to the rendered door bays.
  path(5, 8.3, 7.6, 5.94);
  path(22.7, 25.72, 6.75, 4.93);
  path(60.9, 67.86, 6.4, 4.64);
  path(78.4, 80.6, 8, 6.12);
  path(97.78, 102.2, 10.1, 6.3);
  // The bay at number 20 faces the open field. Leave its front path
  // and both drives clear, including the shared boundary with 18A.
  line('whiteWall', 153.72, 156.71, 0.416, 0.23, 0.331);
  line('whiteWall', 159.28, 166.28, 0.416, 0.23, 0.331);
  hedge(153.72, 156.84, 0.74, 0.88);
  mailbox(156.99, true);
  hedge(159.28, 166.28, 0.93, 0.85);
  shrub(161.06, 2.71, 0.94, 1.05);
  shrub(165.31, 2.24, 0.61, 0.83);
}
{
  const { line, drive, path, wall, hedge, divider, mailbox, gate, shrub } = streetSide(south);
  // 47–41 opposite the Rozenlaan turn.
  drive([10.8, 13.89], 9.7);
  mailbox(10.47, true);
  wall(1.47, 5.62);
  gate(5.67, 6.98);
  wall(7.03, 10.22);
  shrub(3.2, 2.55, 0.91, 1.44);
  hedge(7.2, 9.88, 0.94, 1.11);
  drive([25.4, 28.13], 12.2);
  hedge(14.86, 18.3, 0.98);
  path(18.65, 20, 7.24);
  mailbox(20.37);
  hedge(20.9, 24.88, 1.09);
  shrub(23.34, 2.91, 0.73, 1.04);
  shrub(15.99, 2.73, 0.54, 0.79);
  drive([29.02, 31.65], 11.2);
  mailbox(32.17);
  hedge(32.7, 36.42, 0.97);
  path(36.75, 38.2, 8.5);
  hedge(38.57, 39.83, 0.83);
  drive([49.16, 52.07], 11.6);
  wall(40.9, 44.38);
  path(44.39, 46, 9.6);
  wall(46.1, 48.48);
  mailbox(48.76, true);
  shrub(42.6, 2.37, 1.08, 1.21);
  // Paved access to the workshop yard and the long shared lane.
  drive([72.06, 75.16], 13.45);
  drive([84.46, 87.68], 12.4);
  // 33–27. Keep the existing lane at 89 and the meadow entrance clear.
  openDrives.push({ side: south, along: 89.14, depth: 12 });
  divider(91.63, 8.31, 1.93);
  divider(108.08, 9.41, 1.81);
  drive([93.83, 97.9], 8.21);
  line('whiteWall', 92.01, 93.31, 0.53, 0.27, 0.39);
  line('whitePier', 93.25, 93.74, 0.94, 0.46, 0.39);
  line('mailPier', 98.03, 98.54, 1.14, 0.47, 0.39);
  line('whiteWall', 98.51, 107.39, 0.53, 0.27, 0.39);
  line('whitePier', 107.22, 107.71, 0.94, 0.46, 0.39);
  line('urn', 102.17, 103.21, 0.85, 1.04, 3.734);
  hedge(108.73, 111.8, 1.13);
  path(112.18, 113.36, 9);
  mailbox(113.78);
  hedge(114.1, 120.24, 0.81);
  drive([120.74, 124.53], 10.48);
  shrub(116.71, 3.54, 0.9, 1.74);
  drive([125.52, 129.44], 11.4);
  hedge(130.4, 131.26, 0.81);
  mailbox(130.02);
  drive([132.04, 139.21], 10.2);
  path(139.21, 144.12, 10.36);
  path(144.12, 151.8, 10.47);
  line('plumes', 149.78, 151.58, 1.65, 1.41, 2.08);
  line('plumes', 148.74, 150.25, 1.26, 1.41, 3.08);
  path(6.78, 10.91, 6.96, 5.12);
  path(19.8, 23.51, 7.47, 5.84);
  path(32.83, 37, 8.2, 6.19);
  path(43.27, 44.65, 8.5, 6.63);
  path(53.37, 71.9, 1.21);
  path(75.16, 84.44, 1.31);
  path(97.32, 101.52, 7.38, 5.39);
  path(100.22, 101.52, 9.82, 7.36);
  path(113.18, 116.48, 7.42, 5.47);
}

// Continue the hedges around the corner without closing the Rozenlaan entrances.
approachPaving.push(...rozenPaths);
for (const [x, z, u, v, h] of rozenHedges)
  approachParts.push({
    kind: 'yew',
    x: rx + (x + u) / 2,
    z: rz + (z + v) / 2,
    w: Math.hypot(u - x, v - z),
    h,
    d: 0.65,
    angle: Math.atan2(v - z, u - x),
  });

approachLawns.push(
  ...rondLawns,
  ...bendLawns,
  ...vengerLawns,
  ...hofLawns,
  ...courtLawns,
  ...valley.lawns,
  eastLip,
  ...rosePlots.lawns,
  ...loopLawns,
  ...accessLawns,
);
approachPaving.push(
  ...rondPaths,
  ...bendPaths,
  ...vengerPaths,
  ...hofPaths,
  ...courtPaths,
  ...valley.paving,
  ...rosePlots.paving,
  ...loopPaths,
  ...accessPaths,
);
for (const [ox, oz, edges] of [
  [rondX, rondZ, rondEdges],
  [bendX, bendZ, bendEdges],
  [vx, vz, vengerEdges],
  [hofX, hofZ, hofEdges],
  [kx, kz, courtEdges],
] as const)
  for (const [kind, x, z, u, v, h] of edges) {
    approachParts.push({
      kind,
      x: ox + (x + u) / 2,
      z: oz + (z + v) / 2,
      w: Math.hypot(u - x, v - z),
      h,
      d: kind === 'rail' ? 0.14 : 0.57,
      angle: Math.atan2(v - z, u - x),
    });
  }

for (const [k, x, z, u, v] of [...valley.edges, ...rosePlots.edges, ...loopEdges, ...accessEdges]) {
  approachParts.push({
    kind: k === 2 ? 'picket' : k === 1 ? 'yew' : 'privet',
    x: (x + u) / 2,
    z: (z + v) / 2,
    w: Math.hypot(u - x, v - z),
    h: k === 2 ? 1.18 : k === 3 ? 0.78 : 1.55,
    d: k === 2 ? 0.117 : 0.68,
    angle: Math.atan2(v - z, u - x),
  });
}
const [wx, wz, ex, ez] = streamWall;
approachParts.push({
  kind: 'wall',
  x: (wx + ex) / 2,
  z: (wz + ez) / 2,
  w: Math.hypot(ex - wx, ez - wz),
  h: 0.61,
  d: 0.38,
  angle: Math.atan2(ez - wz, ex - wx),
});

for (const [x, z, h] of bankShrubs)
  approachParts.push({ kind: 'shrub', x, z, h, w: h * 1.52, d: h * 1.23, angle: x + z });

for (const [x, z, u, v] of screenWalls) {
  const w = Math.hypot(u - x, v - z);
  approachParts.push({
    kind: 'wall',
    x: (x + u) / 2,
    z: (z + v) / 2,
    w,
    h: 1.75,
    d: 0.31,
    angle: Math.atan2(v - z, u - x),
  });
  const n = Math.ceil(w / 5.3);
  for (let i = 0; i < n; i++)
    approachParts.push({
      kind: 'pier',
      x: x + ((u - x) * i) / n,
      z: z + ((v - z) * i) / n,
      w: 0.395,
      h: 1.84,
      d: 0.395,
      angle: Math.atan2(v - z, u - x),
    });
}
