import type { Fixture } from './game.ts';
import { arena, arenaFrame, arenaLocal, arenaPoint } from './roelants.ts';
import type { Sections } from './tileCodec.ts';

// Run-up axes in the coordinate system of the home straight. The long
// jump has a pit at each end. The vault runway serves a shared landing.
export const jump = { v: -34.42, start: -35.2, end: 30.8, length: 9.2, width: 4.42 };
export const vault = { u: 0, v: 31.17, half: 47.94 };
export const shotRings = [
  { u: -64.73, v: 11.2, dir: 0.351 },
  { u: -62.88, v: -13.24, dir: -0.534 },
];

function site(name: string, u: number, v: number, heading: number) {
  return { name, u, v, ...arenaPoint(u, v), rotation: Math.PI / 2 - arena.yaw - heading };
}
// Local z points towards the open side of the cage or the approach to a mat.
export const southMat = site('Hoogspringen', 44.54, 16.84, 0);
export const mats = [southMat, site('Hoogspringen', 44.54, -14.5, 0), site('Polsstok', vault.u, vault.v, Math.PI)];
export const cages = [site('Werpkooi', -57.2, 2.4, 0.01), site('Werpkooi', 33.7, -24.4, Math.PI - 0.31)];
export const fieldSites = [...mats, ...cages];
export function fieldPoint(p: typeof southMat, x: number, z: number) {
  const c = Math.cos(p.rotation),
    s = Math.sin(p.rotation);
  return { x: p.x + x * c + z * s, z: p.z - x * s + z * c };
}

export function fieldFixtures() {
  const obstacles: Fixture[] = [];
  function post(site: typeof southMat, x: number, z: number, radius: number, top: number) {
    obstacles.push({ ...fieldPoint(site, x, z), radius, parts: [{ radius, bottom: 0, top }] });
  }
  for (const p of mats) {
    const pole = p.name === 'Polsstok';
    const wide = pole ? 2.45 : 3.64,
      deep = pole ? 4.7 : 2.38;
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 7; j++) {
        const x = (i / 2 - 1) * (wide - 0.69),
          z = (j / 3 - 1) * (deep - 0.69);
        post(p, x, z, 0.79, 0.92);
      }
    }
    for (const side of [-1, 1]) post(p, side * (pole ? 2.67 : 2.31), deep + 0.28, 0.08, pole ? 5.4 : 2.25);
  }
  // The net hangs inside the posts. Trace the flat panels, including
  // the four chords around the back, rather than a circular barrier.
  const posts = [
    [-3.54, 4.62],
    [-3.54, 2.31],
  ];
  for (let i = 0; i <= 4; i++) posts.push([-3.54 * Math.cos((Math.PI * i) / 4), -3.54 * Math.sin((Math.PI * i) / 4)]);
  posts.push([3.54, 2.31], [3.54, 4.62]);
  for (const p of cages) {
    for (const [j, [x, z]] of posts.entries()) {
      post(p, x, z, 0.082, 7);
      if (!j) continue;
      const [a, b] = posts[j - 1];
      const steps = Math.ceil(Math.hypot(x - a, z - b) / 0.32);
      for (let k = 0; k <= steps; k++) {
        const t = k / steps;
        post(p, 0.928 * (a + (x - a) * t), 0.928 * (b + (z - b) * t), 0.084, 7);
      }
    }
  }
  return obstacles;
}

// The building tile misclassifies one covered high-jump mat as a house.
// Sink just that extrusion. The Blender landing shares its footprint.
export function lowerMatShell({ p, a }: Sections) {
  if (!p || !a) return;
  for (let j = 0; j < p.length; j += 4) {
    if (a[j] !== 0 || a[j + 1] !== 61 || a[j + 2] !== 3) continue;
    const { u, v } = arenaLocal(2500 + p[j] / 16, -500 + p[j + 2] / 16);
    if (Math.abs(u - southMat.u) > 2.5 || Math.abs(v - southMat.v) > 3.8) continue;
    p[j + 1] = Math.min(p[j + 1], 32 * 16);
  }
}

export function fieldSurface(x: number, z: number) {
  if (Math.abs(x - arena.x) > 46 || Math.abs(z - arena.z) > 81) return;
  const { u, v } = arenaLocal(x, z);
  const edge = Math.hypot(Math.max(0, Math.abs(u) - arenaFrame.straight), v) - arena.radius;
  if (edge >= -0.2) return;
  if (
    Math.abs(v - jump.v) < jump.width / 2 &&
    Math.min(Math.abs(u - jump.start), Math.abs(u - jump.end)) < jump.length / 2
  )
    return 'sand';
  if (
    (Math.abs(v - jump.v) < 1.53 && u > jump.start && u < jump.end) ||
    (Math.abs(v - vault.v) < 0.92 && Math.abs(u) < vault.half) ||
    u > 41.65 ||
    (u < -arenaFrame.straight && edge > -4.13) ||
    (u < -55.8 && v > -6.8 && v < -2.2)
  )
    return 'street';
  for (const ring of shotRings) {
    const x = u - ring.u,
      z = v - ring.v;
    const r = Math.hypot(x, z);
    if (r < 1.6) return 'street';
    if (r < 26.2 && x * Math.cos(ring.dir) + z * Math.sin(ring.dir) > r * 0.9538) return 'sand';
  }
  for (const p of cages) if (Math.hypot(u - p.u, v - p.v) < 1.46) return 'street';
  return 'grass';
}
