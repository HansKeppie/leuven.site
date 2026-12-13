import type { Fixture } from './game.ts';
import layout from './begijnhof.json' with { type: 'json' };

// The water mask alone is too coarse to keep the player on the narrow iron bridges.
// Blender reads these same surveyed lines. Each bridge entry is one sloping handrail.
export function begijnhofFixtures() {
  const fittings: Fixture[] = [];
  function line(x: number, z: number, u: number, v: number, radius: number, top: number) {
    const n = Math.ceil(Math.hypot(u - x, v - z) / 0.28);
    const parts = [{ radius, bottom: 0, top }];
    for (let i = 0; i <= n; i++) fittings.push({ x: x + ((u - x) * i) / n, z: z + ((v - z) * i) / n, radius, parts });
  }
  for (const [x, z, , u, v] of layout.bridges) line(x, z, u, v, 0.06, 1.04);
  for (const [x, z, u, v] of layout.walls) line(x, z, u, v, 0.18, 2.1);
  // The garden entrance is open between its two stone piers.
  line(-210.15, 906.93, -208.72, 907.03, 0.34, 3.54);
  line(-205.82, 907.23, -204.38, 907.33, 0.34, 3.54);
  for (const [x, z, , size] of layout.trees) {
    const radius = 0.22 * size;
    fittings.push({ x, z, radius, parts: [{ radius, bottom: 0, top: 2.9 }] });
  }
  return fittings;
}
