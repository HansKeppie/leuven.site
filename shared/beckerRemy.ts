import type { Site } from './livingCity.ts';
import type { Fixture } from './game.ts';

// This square extends across the edge of the old fine street survey. The
// runtime world grid and the scene use the same positions on both sides.
export const squareLights = [
  [1284, -602],
  [1295, -627],
  [1311, -612],
  [1301, -587],
  [1326, -597],
  [1335, -620],
] as const;
export const lightPosts: Fixture[] = squareLights.map(([x, z]) => ({
  x,
  z,
  radius: 0.12,
  parts: [{ radius: 0.12, bottom: 0, top: 7.8 }],
}));
export const squarePlantings: Site[] = [];
for (const [x, z] of [
  [1293, -578],
  [1314, -587],
  [1327, -639],
  [1303, -631],
]) {
  for (let i = -3; i <= 3; i++) squarePlantings.push(['hedge', x + i * 1.5, z - i * 0.62, 0.391, 351 + i]);
  squarePlantings.push(['seat', x - 0.61, z - 1.6, 0.391 + Math.PI, 514]);
}
