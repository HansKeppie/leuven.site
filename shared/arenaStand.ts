import type { Fixture } from './game.ts';
import { arena, arenaLocal, arenaPoint } from './roelants.ts';
import type { Sections } from './tileCodec.ts';

// Model axes point towards the club (x) and the track (z).
const rotation = Math.PI - arena.yaw;
const origin = { u: 1.78, v: 55.1, y: 33.05 };
const club = { u: -53.94, v: 56.53, y: 32.98 };
export const grandstand = { name: 'Tribune', ...arenaPoint(origin.u, origin.v), y: origin.y, rotation };
const clubhouse = { name: 'Elfkamper', ...arenaPoint(club.u, club.v), y: club.y, rotation };

// Use one copy of the bucket seat across all fourteen concrete terraces.
// Keep the two pairs of entrances, the judges' box and the stair aisles free.
export function arenaSeats() {
  const sites = [grandstand, clubhouse];
  for (let row = 0; row < 14; row++) {
    const aisles = row >= 5 && row < 10 ? 18.54 : 16;
    const opening = row < 5 ? [-8.5, 9.45] : row < 10 ? [-16, 16] : [];
    for (let i = -62; i <= 62; i++) {
      const x = i * 0.51;
      if (
        Math.abs(x) > Math.min(31.3, 40.69 - row * 0.84 - 0.51) ||
        x < -29.8 ||
        Math.abs(x) < 0.92 ||
        Math.abs(Math.abs(x) - aisles) < 0.96 ||
        opening.some((mid) => Math.abs(x - mid) < 1.9)
      )
        continue;
      sites.push({
        name: 'Kuipstoel',
        ...arenaPoint(origin.u - x, origin.v + 0.67 + row * 0.82),
        y: origin.y + 0.68 + row * 0.415,
        rotation,
      });
    }
  }
  return sites;
}

export function standFixtures() {
  const out: Fixture[] = [];
  function row(u: number, v: number, length: number, top: number) {
    const count = Math.ceil(length / 0.75);
    for (let i = 0; i <= count; i++) {
      const radius = 0.36;
      out.push({ ...arenaPoint(u + (i * length) / count, v), radius, parts: [{ radius, bottom: 0, top }] });
    }
  }
  for (const [a, b] of [
    [-39.8, -10.16],
    [-6.84, 7.79],
    [11.11, 39.8],
  ])
    row(origin.u - b, origin.v - 0.68, b - a, 1);
  row(origin.u - 40.5, origin.v + 0.59, 81, 1.35);
  row(club.u - 11.94, club.v - 0.2, 23.88, 3.8);
  row(club.u - 11.94, club.v + 10.49, 23.88, 3.8);
  return out;
}

// Fit the anonymous brick extrusion under the seating rake. Retain the
// building volume and a sloping silhouette even before the kit arrives.
export function standShell({ p, a }: Sections, cx: number, cz: number) {
  if (!p || !a) return;
  for (let j = 0; j < p.length; j += 4) {
    if (a[j] !== 1 || a[j + 1] !== 231 || a[j + 2] !== 4) continue;
    const { u, v } = arenaLocal(cx + p[j] / 16, cz + p[j + 2] / 16);
    if (u < -41 || u > 44.1 || v < 55.55 || v > 69.3) continue;
    if (p[j + 1] === 598) {
      const height = v < 57 ? 0.06 : 3.6;
      p[j + 1] = Math.round(16 * (origin.y + height));
      p[j + 3] = Math.round(height * 8);
    }
    a[j] = 0;
  }
}
