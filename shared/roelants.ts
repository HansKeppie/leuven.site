// Gaston Roelants, Kessel-Lo. u increases south along the home straight,
// v increases towards the stand. The survey has one radius per bend.
export const arena = {
  x: 2211.194,
  z: -381.998,
  yaw: 1.616663,
  radius: 39.688,
  lane: 1.22,
  lanes: 8,
  homeLanes: 10,
  homeStart: -76.6,
  homeEnd: 65,
  // Separate running strip between the oval and Sportpleinpad.
  strip: { base: -66.65, start: -64, end: 53.8, lanes: 8 },
};
const { x, z, yaw, radius, lane, lanes, homeLanes, homeStart, homeEnd, strip } = arena;
const c = Math.cos(yaw),
  s = Math.sin(yaw);
// Two straights and a full circle measured 30 cm out from the inner kerb.
const straight = (400 - 2 * Math.PI * (radius + 0.3)) / 4;
export const arenaFrame = { c, s, straight };
// The start angle removes the extra distance around both turns. The
// measuring line moves from 30 cm off the kerb to 20 cm off a lane stripe.
export const arenaStarts = Array.from({ length: lanes }, (_, i) => {
  const offset = i * lane + (i === 0 ? 0.3 : 0.2);
  const angle = (2 * Math.PI * (offset - 0.3)) / (radius + offset);
  return { offset, angle };
});

export function arenaPoint(u: number, v: number) {
  return { x: x + u * c - v * s, z: z + u * s + v * c };
}
export function arenaLocal(px: number, pz: number) {
  return { u: (px - x) * c + (pz - z) * s, v: (pz - z) * c - (px - x) * s };
}
export function onArenaTrack(px: number, pz: number) {
  if (Math.abs(px - x) > 76 || Math.abs(pz - z) > 91) return false;
  const { u, v } = arenaLocal(px, pz);
  if (u > strip.start && u < strip.end && v >= strip.base - 0.2 && v <= strip.base + strip.lanes * lane + 0.2)
    return true;
  if (u > homeStart && u < homeEnd && v >= radius - 0.2 && v <= radius + homeLanes * lane + 0.2) return true;
  const d = Math.hypot(Math.max(0, Math.abs(u) - straight), v) - radius;
  return d >= -0.2 && d <= lanes * lane + 0.2;
}
