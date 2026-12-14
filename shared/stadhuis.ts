import type { Fixture } from './game.ts';

// Same local frame as the roof in stadhuis.py. Here +z is south along
// Naamsestraat. The west end faces -x, towards the far side of the street.
export const hall = { x: 48.2, z: 97.5, y: 29.5, yaw: (-10.1 * Math.PI) / 180 };
const c = Math.cos(hall.yaw),
  s = Math.sin(hall.yaw);
export const hallPoint = (x: number, z: number) => ({ x: hall.x + c * x + s * z, z: hall.z - s * x + c * z });
export const westEnd = {
  x: -18.38,
  base: 27.35,
  sills: [4.08, 10.74, 17.4],
  centres: [-3.03, 0, 3.03],
  drums: [-5.86, 6.03],
};

export function westFixtures() {
  const obstacles: Fixture[] = [];
  function pier(x: number, z: number, radius: number) {
    obstacles.push({ ...hallPoint(x, z), radius, parts: [{ radius, bottom: 0, top: 25 }] });
  }
  for (const z of westEnd.drums) pier(westEnd.x + 1.304, z, 1.82);
  for (let i = -14; i <= 14; i++) pier(westEnd.x, i * 0.34, 0.269);
  return obstacles;
}
