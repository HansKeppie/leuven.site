import type { Fixture, Point } from './game.ts';
import type { Site, Furniture } from './livingCity.ts';

// Survey origin at Vismarkt 2. Positive u runs towards Mechelsestraat,
// positive d across the parking lanes towards the west façades.
export const bakery = { x: -56.41, z: -157.1, yaw: -2.426 };
const c = Math.cos(bakery.yaw),
  s = Math.sin(bakery.yaw);
export function marketSpot(u: number, d: number, turn = 0) {
  return { x: bakery.x + u * c + d * s, z: bakery.z - u * s + d * c, yaw: bakery.yaw + turn };
}
export function vismarktLocal({ x, z }: Point) {
  x -= bakery.x;
  z -= bakery.z;
  return { u: c * x - s * z, d: s * x + c * z };
}
// GRB GBG.2201901. Origin at the right jamb of the recess, +x along the
// 24.25 m office front towards Vissersstraat, +z onto the pavement.
export function officeSpot(x: number, z: number) {
  const yaw = Math.atan2(15.49, 18.66),
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  return { x: -43.78 + x * c + z * s, z: -218.27 - x * s + z * c, yaw };
}
export const vismarktView = marketSpot(-2.2, 12.36, -0.093);
export const pickup = marketSpot(0.68, 4.145, Math.PI / 2);
export const departure = marketSpot(0.68, 6.434, Math.PI / 2);
export const terraceView = marketSpot(-37.1, 9.21);
export const passage = marketSpot(-10.77, 3.8);

// Wall ends on b/-1_0 in the same order as the Vismarkt.glb elevations.
// The display reservations and the collision grid both follow these joins.
export const marketFronts = new Map(
  ([
    ['Mirte', -9.17, 0.68, -2.72, 0.4],
    ['Zuut', -2.72, 0.4, 2.77, -0.38],
    ['Tiffany', 2.77, -0.38, 8.53, -0.91],
    ['Sofie Vanoosthuyse', -30.73, 0.9, -26.43, 0.82],
    ['De Optimist', -43.61, 1.05, -30.73, 0.9],
    ['Atelier der levende kunsten', -59.24, 2.45, -52.81, 1.16],
  ] as [string, number, number, number, number][]).map(([name, u, d, end, back]) => [
    name,
    {
      ...marketSpot((u + end) / 2, (d + back) / 2, Math.atan2(d - back, end - u)),
      width: Math.hypot(end - u, d - back),
    },
  ]),
);

export function squareTraffic(sites: Site[]) {
  const parked = sites.filter(([, x, z]) => {
    const { u, d } = vismarktLocal({ x, z });
    return u < -74 || u > 11 || d < 2.1 || d > 32;
  });
  function add(kind: Furniture, u: number, d: number, turn = 0) {
    const { x, z, yaw } = marketSpot(u, d, turn);
    parked.push([kind, x, z, yaw, (parked.length * 131) % 65536]);
  }
  // The two raised rows of trees split the bays from the side streets.
  for (const [row, gaps] of [
    [13.84, [1, 5, 11]],
    [23.97, [0, 3, 7, 9, 15]],
  ] as const) {
    for (let j = 0; j < 17; j++) {
      if (gaps.some((k) => k === j)) continue;
      // Turn the two beside the tree islands towards the open aisle.
      const west = (j % 3 === 0) !== (row === 13.84 && (j === 6 || j === 7));
      add(
        j === 6 ? 'van' : 'car',
        -63.7 + j * 2.85,
        row + 0.58 * Math.sin(j * 19.74),
        Math.PI * (west ? -0.5 : 0.5) + 0.055 * Math.cos(j * 46),
      );
    }
  }
  for (const [u, d, n] of [
    [-15, 11.43, 4],
    [-14.64, 25.9, 4],
    [-66.39, 10.112, 2],
  ]) {
    for (let j = 0; j < n; j++) add('rack', u + j * 2.31, d, d > 20 || u < -60 ? 0 : Math.PI);
  }
  add('meter', -18.041, 11.341);
  add('meter', -16.302, 26.438, Math.PI);
  add('menu', -43.495, 3.21, 0.27);
  add('litterBin', -5.193, 28.831);
  add('bike', -45.837, 2.807, Math.PI);
  add('bike', -48.107, 2.844, Math.PI);
  return parked;
}
export function cafeChairs() {
  // Four visitors approach their chairs from the pavement. Keep five
  // diners seated regardless of how many other terraces load before us.
  const regulars = new Map([2, 4, 7, 10].map((chair, guest) => [chair, guest]));
  const free = new Set([3, 8, 11]);
  return Array.from({ length: 6 }, (_, i) =>
    [-1, 1].map((side, j) => ({
      ...marketSpot(-41.72 + i * 1.817 + side * 0.637, 3.269, (-side * Math.PI) / 2),
      occupied: !free.has(i * 2 + j),
      optimistGuest: regulars.get(i * 2 + j),
      reserved: free.has(i * 2 + j),
    })),
  ).flat();
}
export const planeTrees = [
  [-46.75, 26.39],
  [-65.98, 25.74],
  [-36.2, 11.3],
  [-59.88, 11],
  [-37.16, 26.69],
  [-44.05, 11.18],
  [-20.37, 11.47],
  [-27.57, 27],
  [-17.93, 27.34],
  [-56.39, 26.04],
  [-28.31, 11.36],
  [-51.99, 11.07],
];
export function vismarktFixtures() {
  const items: Fixture[] = [];
  function fixed(u: number, d: number, radius: number, top: number) {
    const { x, z } = marketSpot(u, d);
    items.push({ x, z, radius, parts: [{ radius, bottom: 0, top }] });
  }
  // The simplified tile ends two metres short of the office corner.
  // Cover the new return, keeping the pavement and the loading lane free.
  for (let i = 0; i < 16; i++) {
    const { x, z } = officeSpot(23.53, -0.69 - 0.62 * i);
    items.push({ x, z, radius: 0.74, parts: [{ radius: 0.74, bottom: 0, top: 13 }] });
  }
  for (const [u, d] of planeTrees) fixed(u, d, 0.262, 6.5);
  for (let i = 0; i < 17; i++) fixed(-42.66 + i * 0.69, 3.55, 0.493, 1);
  for (let i = 0; i < 3; i++) fixed(-11.2 + i * 1.79, 29.3, 0.76, 1.58);
  for (let i = 0; i < 3; i++) for (const side of [-1, 1]) fixed(-5.945 + side * (1.16 + i * 0.648), 2.167, 0.586, 1.31);
  // Block the display glass and the entrances that are scenery, even in
  // a coarse grid cell. Keep the Busleidengang clear between 3 and 4.
  for (const { x, z, yaw, width } of marketFronts.values()) {
    const n = Math.ceil(width / 0.46);
    for (let i = 0; i < n; i++) {
      const u = width * ((i + 0.5) / n - 0.5);
      items.push({
        x: x + u * Math.cos(yaw) + 0.226 * Math.sin(yaw),
        z: z - u * Math.sin(yaw) + 0.226 * Math.cos(yaw),
        radius: 0.307,
        parts: [{ radius: 0.307, bottom: 0, top: 3.2 }],
      });
    }
  }
  fixed(0.623, 1.038, 0.446, 0.423);
  return items;
}
