import type { Fixture } from './game.ts';

// Work in the same frame as the window survey. Facing a front, u goes
// right along the wall and d goes out onto the pavement, both in metres.
export const brasserie = {
  file: 'GrandCafe500',
  x: -358.7,
  z: 3631.91,
  yaw: 1.7275,
  left: -7.75,
  right: 9.15,
};
export const fittedFronts = [brasserie];
type Front = (typeof fittedFronts)[number];

export function frontPoint(site: Front, u: number, d: number) {
  const c = Math.cos(site.yaw),
    s = Math.sin(site.yaw);
  return { x: site.x + c * u + s * d, z: site.z - s * u + c * d };
}

export function fittedFrontFixtures() {
  const obstacles: Fixture[] = [];
  function post(site: Front, u: number, d: number, radius: number, top: number) {
    obstacles.push({ ...frontPoint(site, u, d), radius, parts: [{ radius, top, bottom: 0 }] });
  }
  // The screens end to the left of the door. Include the four tubs.
  for (let i = 0; i <= 24; i++) post(brasserie, -7.51 + i * 0.345, 1.56, 0.082, 1.52);
  for (const u of [-7.14, -4.72, -2.36, -0.04]) post(brasserie, u, 1.97, 0.336, 1.54);
  return obstacles;
}
