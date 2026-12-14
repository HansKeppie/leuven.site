import { courtKit } from './courtKit.ts';
import type { Fixture } from './game.ts';
import type { Sections } from './tileCodec.ts';

// The school track is narrower than either competition oval. u runs
// towards Hertogstraat, v towards the separate indoor sports hall.
export const hart = {
  x: 18.28,
  z: 2509.31,
  yaw: -0.42516,
  straight: 72.7,
  radius: 15.45,
  lane: 1.22,
  lanes: 3,
};
const { x, z, yaw, straight, radius, lane, lanes } = hart;
const c = Math.cos(yaw),
  s = Math.sin(yaw);
export function hartPoint(u: number, v: number) {
  return { x: x + u * c - v * s, z: z + u * s + v * c };
}
export function hartLocal(px: number, pz: number) {
  return { u: (px - x) * c + (pz - z) * s, v: (pz - z) * c - (px - x) * s };
}
export const schoolCourts = [-11.4, 0.4, 12.4].map((v) => ({ u: -111.2, v }));
const court = courtKit(hartPoint, -yaw);
court.padel(schoolCourts);
export const hartPadel = court.sites;
export const shelter = { u: 49.6, v: -0.38 };
export const hartSites = [court.site('Luifel', shelter.u, shelter.v)];
const supports: Fixture[] = [];
for (let i = 0; i <= 9; i++) {
  const u = shelter.u + (i - 4.5) * 5.75;
  hartSites.push(court.site('Spant', u, shelter.v));
  for (const side of [-1, 1]) {
    const v = shelter.v + side * 14.12;
    supports.push({ ...hartPoint(u, v), radius: 0.23, parts: [{ radius: 0.23, bottom: 0, top: 7.8 }] });
  }
}
for (const v of [-6.25, 5.65]) {
  hartSites.push(court.site('Plantvak', 78.8, v));
  court.line(78.8, v - 2.85, 78.8, v + 2.85, 0.56, 1.12);
}
export function hartFixtures() {
  return [...supports, ...court.barriers];
}

export function hartSurface(px: number, pz: number) {
  if (Math.abs(px - 4) > 111 || Math.abs(pz - 2516) > 69) return;
  const { u, v } = hartLocal(px, pz);
  if (u < -97.3) {
    if (schoolCourts.some((q) => Math.abs(u - q.u) < 10.1 && Math.abs(v - q.v) < 5.1)) return 'street';
    return;
  }
  const r = Math.hypot(Math.max(0, Math.abs(u) - straight), v);
  if (r > radius + lanes * lane + 0.44 && !(u < -straight && Math.abs(v) < 19.48)) return;
  return r < radius && u < 6.2 && v < radius - 5 * lane ? 'grass' : 'street';
}

// The roof polygon was extruded as a closed school building. Keep the
// top in all three tile levels, lifting only its skirt to the eaves.
// The metal frame stands just inside it and loads at street distances.
export function hartShell({ p, a }: Sections, cx: number, cz: number) {
  if (!p || !a) return;
  for (let j = 0; j < p.length; j += 4) {
    if (a[j] !== 6 || a[j + 1] !== 1 || a[j + 2] !== 10) continue;
    const { u, v } = hartLocal(cx + p[j] / 16, cz + p[j + 2] / 16);
    if (Math.abs(Math.abs(u - shelter.u) - 26.53) > 0.28 || Math.abs(Math.abs(v - shelter.v) - 15.56) > 0.28) continue;
    if (p[j + 1] < 800) {
      p[j + 1] = 16 * 55;
      p[j + 3] = 62;
    }
  }
}
