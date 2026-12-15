import { localRail, railPoint, railProfile, stops } from './spoorlijn.ts';
import type { Fixture, Point } from './game.ts';

export const rampTop = -40;
export const rampFoot = -53.7;
export const rampMiddle = -4.331;
export const halfRamp = 1.7;
export const heightOnPlatform = stops[1].y + 0.742;
export const atRamp = (u: number, d = rampMiddle) => railPoint(1, u, d);
export const nearCrossing = (x: number, z: number) => x > -347 && x < -311 && z > 1899 && z < 1958;

// The crossing draws a raised mesh over the original road paint.
export const crossingMesh = { x: -339, z: 1899, width: 25.65, depth: 58, nx: 52, nz: 116, lift: 0.006 };

export function crossingTyreHeight(floor: (x: number, z: number) => number, x: number, z: number) {
  if (!nearCrossing(x, z)) return;
  const m = crossingMesh;
  const u = (x - m.x) * m.nx / m.width, v = (z - m.z) * m.nz / m.depth;
  const i = Math.floor(u), j = Math.floor(v);
  // Keep the original floor on the perimeter and where the ramp replaces the road.
  if (i < 1 || j < 1 || i >= m.nx - 1 || j >= m.nz - 1) return;
  const local = localRail(1, { x, z });
  if (local.u > rampFoot - 1 && Math.abs(local.d - rampMiddle) < halfRamp + 1) return;
  const x0 = m.x + i * m.width / m.nx, x1 = x0 + m.width / m.nx;
  const z0 = m.z + j * m.depth / m.nz, z1 = z0 + m.depth / m.nz;
  // Each rectangle splits from (x0, z0) to (x1, z1). Interpolate inside the
  // same triangle as the tyre instead of sampling the smooth grade beneath it.
  const a = u - i, b = v - j;
  const side = a > b ? floor(x1, z0) : floor(x0, z1);
  return m.lift + (1 - Math.max(a, b)) * floor(x0, z0) + Math.abs(a - b) * side + Math.min(a, b) * floor(x1, z1);
}

// Use the actual graded rail chords. All four rail heads lie in the same
// transverse plane. Outside the track bed the road eases back to its tile.
export function heverleeGrade(terrain: (x: number, z: number) => number) {
  let profile: { u: number; y: number }[] | undefined;
  function rail(u: number) {
    profile ??= railProfile(terrain)
      .path.filter((p) => p.x > -352 && p.x < -300 && p.z > 1910)
      .map((p) => ({ u: localRail(1, p).u, y: p.y }));
    let i = 1;
    while (i + 1 < profile.length && profile[i].u < u) i++;
    const a = profile[i - 1],
      b = profile[i];
    return a.y + ((b.y - a.y) * (u - a.u)) / (b.u - a.u);
  }
  function road(x: number, z: number, u: number, d: number) {
    const t = Math.max(0, Math.min(1, (x + 339) / 5.5, (-313.35 - x) / 2.45, (21 - d) / 15, (20.5 + d) / 15));
    // Let the new markings clear the old road paint and taper into the adjoining streets.
    const kerb =
      0.042 * Math.max(0, Math.min(1, (x + 339) / 1.5, (-313.35 - x) / 1.35, (z - 1899) / 2, (1957 - z) / 2));
    const base = terrain(x, z) + kerb;
    if (!t) return base;
    return base + t * (rail(u) - 0.011 - base);
  }
  function pavement(x: number, z: number) {
    const { u, d } = localRail(1, { x, z });
    return road(x, z, u, d);
  }
  function ramp(u: number, d: number) {
    const end = atRamp(rampFoot, d);
    return heightOnPlatform + (pavement(end.x, end.z) - heightOnPlatform) * ((u - rampTop) / (rampFoot - rampTop));
  }
  function height(x: number, z: number) {
    if (!nearCrossing(x, z)) return;
    const { u, d } = localRail(1, { x, z });
    if (u >= rampFoot && u <= rampTop && Math.abs(d - rampMiddle) <= halfRamp) return ramp(u, d);
    if (x > -339 && x < -313.35 && z < 1957) return road(x, z, u, d);
  }
  return { pavement, ramp, height };
}

// A coarse station-building cell overlaps one corner of the ramp.
// Keep the fine wall mask and both handrail collisions in force.
export function rampPath(p: Point) {
  if (p.x < -346 || p.x > -331 || Math.abs(p.z - 1942) > 4) return false;
  const { u, d } = localRail(1, p);
  return u < rampTop && u > rampFoot && Math.abs(d - rampMiddle) < halfRamp;
}

export const crossingPosts = [
  { x: -329.08, z: 1926.51, side: -1 },
  { x: -317.95, z: 1940.31, side: 1 },
];

export function approachFixtures() {
  const fixtures: Fixture[] = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 26; i++) {
      const u = rampTop + ((rampFoot - rampTop) * i) / 26;
      const p = atRamp(u, rampMiddle + s * (halfRamp - 0.085));
      fixtures.push({ ...p, radius: 0.132, parts: [{ radius: 0.132, bottom: 0, top: 1.04 }] });
    }
  }
  for (const { x, z } of crossingPosts)
    fixtures.push({ x, z, radius: 0.19, parts: [{ radius: 0.19, bottom: 0, top: 3.85 }] });
  return fixtures;
}
