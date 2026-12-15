import type { Fixture } from './game.ts';

// Same local frame as the roof in stadhuis.py. Here +z is south along
// Naamsestraat. The west end faces -x, towards the far side of the street.
export const hall = { x: 48.2, z: 97.5, y: 29.5, yaw: (-10.1 * Math.PI) / 180 };
const c = Math.cos(hall.yaw),
  s = Math.sin(hall.yaw);
export const hallPoint = (x: number, z: number) => ({ x: hall.x + c * x + s * z, z: hall.z - s * x + c * z });
// Six finials in the same frame and absolute heights as stadhuis.py. The
// sharp tips can pass between successive samples of the packed roof mesh.
const finials = [
  [-16.75, -5.86, 71.8],
  [-16.80, 0.02, 75.5],
  [-16.74, 6.03, 69.1],
  [16.61, -5.85, 68],
  [16.61, -0.10, 71.7],
  [16.71, 5.53, 68.7],
].map(([u, d, y]) => ({ ...hallPoint(u, d), y }));

export function spireApproach(x: number, z: number, dx: number, dz: number) {
  if (Math.abs(x - hall.x) > 54 || Math.abs(z - hall.z) > 45) return -Infinity;
  let height = -Infinity;
  for (const tip of finials) {
    const ahead = (tip.x - x) * dx + (tip.z - z) * dz;
    if (ahead < -1.6 || ahead > 32) continue;
    const side = Math.abs((tip.x - x) * dz - (tip.z - z) * dx);
    if (side > 3) continue;
    // At top speed this slope asks for 8.5 m/s, below the 13 m/s flare.
    // Leave the normal roof profile between the rows and after each tip.
    height = Math.max(height, tip.y + 3.1 - 0.55 * Math.max(0, ahead - 1.6) - 5 * Math.max(0, side - 1));
  }
  return height;
}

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
