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
