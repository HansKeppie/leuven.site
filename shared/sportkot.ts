import type { Fixture } from './game.ts';

// Metres in the Sportcampus Arenberg oval. Local u follows the home straight
// towards the south-east. Two tangent arcs approximate each mapped transition
// and tighter end bend. The lane-one measuring line is 30 cm off the kerb.
export const oval = {
  x: -649.159,
  z: 1289.528,
  yaw: 0.768858,
  halfWidth: 39.142,
  shoulder: 63.676,
  tip: 32.551,
  lane: 1.22,
  lanes: 6,
};
const { x, z, halfWidth, shoulder, tip, lane, lanes } = oval;
const c = Math.cos(oval.yaw),
  s = Math.sin(oval.yaw);
const turn = Math.acos((shoulder - halfWidth) / (shoulder - tip));
const straight = (400 - 2 * Math.PI * 0.3) / 4 - shoulder * turn - tip * (Math.PI / 2 - turn);
const end = straight + (shoulder - tip) * Math.sin(turn);
export const sportkotFrame = { c, s, straight, end, turn };

export function sportkotPoint(u: number, v: number) {
  return { x: x + u * c - v * s, z: z + u * s + v * c };
}

export function onSportkotTrack(px: number, pz: number, includeField = false) {
  if (Math.abs(px - x) > 88 || Math.abs(pz - z) > 88) return false;
  const u = Math.abs((px - x) * c + (pz - z) * s);
  const v = (pz - z) * c - (px - x) * s;
  if (u < 66.5 && v > halfWidth - 0.3 && v < halfWidth + 8.6) return true; // sprint extension
  const edge =
    u < straight
      ? Math.abs(v) - halfWidth
      : u - end < Math.abs(v) * Math.tan(turn)
        ? Math.hypot(u - straight, Math.abs(v) + shoulder - halfWidth) - shoulder
        : Math.hypot(u - end, v) - tip;
  return edge < lane * lanes + 1.5 && (includeField || edge > -0.7);
}

// Remove scattered trees on the oval and infield, preserving the perimeter.
export function sportkotTrees(data: Int16Array, cx: number, cz: number) {
  if (cx !== -500 || cz !== 1500) return data;
  let next = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (onSportkotTrack(cx + data[i] / 16, cz + data[i + 2] / 16, true)) continue;
    if (next !== i) data.copyWithin(next, i, i + 4);
    next += 4;
  }
  return data.subarray(0, next);
}

// Local bounds estimated from the three pitch polygons inside the track.
// The two training pitches run across the main field's long axis.
export const field = { u: 2.2, v: -1.32, length: 102.2, width: 60.6 };
export const training = { centres: [-61.9, 64.1], length: 38.4, width: 17.2 };

export const sportkotGoals = [-1, 1].flatMap((side) => [
  {
    ...sportkotPoint(field.u + (side * field.length) / 2, field.v),
    angle: oval.yaw + (side < 0 ? Math.PI : 0),
    name: 'Voetbaldoel',
    width: 7.32,
    height: 2.44,
    depth: 1.86,
  },
  ...training.centres.map((u) => ({
    ...sportkotPoint(u, (side * training.length) / 2),
    angle: oval.yaw + (side * Math.PI) / 2,
    name: 'Hockeydoel',
    width: 3.66,
    height: 2.14,
    depth: 1.16,
  })),
]);

export function goalPoint(goal: (typeof sportkotGoals)[number], depth: number, across: number) {
  const c = Math.cos(goal.angle),
    s = Math.sin(goal.angle);
  return { x: goal.x + depth * c - across * s, z: goal.z + depth * s + across * c };
}

export function sportkotFixtures() {
  return footballFixtures(sportkotGoals);
}

export function footballFixtures(goals:typeof sportkotGoals) {
  const fixtures: Fixture[] = [];
  for (const g of goals) {
    // The mouth is open. Only the posts, side panels and back net stop a walker.
    function panel(d: number, z: number, radius: number) {
      fixtures.push({ ...goalPoint(g, d, z), radius, parts: [{ radius, bottom: 0, top: g.height }] });
    }
    const cells = Math.ceil(g.width / 0.38);
    for (let i = 0; i <= cells; i++) panel(g.depth, g.width * (i / cells - 0.5), 0.18);
    for (const side of [-1, 1]) {
      const z = (side * g.width) / 2;
      panel(0, z, 0.075);
      for (let d = 0.28; d < g.depth; d += 0.29) panel(d, z, 0.12);
    }
  }
  return fixtures;
}
