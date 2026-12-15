import type { Fixture, Point } from './game.ts';

// South-east corner, GRB 4976300. +u runs east along the park and +d
// follows Sluisstraat towards the former Burchtstraat.
export const deHoorn = { x: -31.07, y: 19.25, z: -806.34, yaw: -Math.atan2(4.04, 35.47) };
const c = Math.cos(deHoorn.yaw),
  s = Math.sin(deHoorn.yaw);

export function breweryPoint(u: number, d: number) {
  return { x: deHoorn.x + c * u - s * d, z: deHoorn.z - s * u - c * d };
}
export function breweryLocal({ x, z }: Point) {
  x -= deHoorn.x;
  z -= deHoorn.z;
  return { u: x * c - z * s, d: -x * s - z * c };
}

// Ground-level apron of ADP 6132830, then the path around the grass
// between WGO 4672777 and 4672778 on the east side of the pond.
function ring(...coords: number[][]) {
  return coords.flatMap(([u, d]) => {
    const { x, z } = breweryPoint(u, d);
    return [x, z];
  });
}
export const breweryPaving = [
  { path: ring([-50.45, 0], [0, 0], [0, -3.22], [-50.45, -2.83]), finish: 253 },
  { path: ring([-50.45, -2.83], [0, -3.22], [0, -7.46], [-50.45, -7.61]), finish: 242 },
  { path: ring([0, 0], [3.8, 0], [3.79, -6.22], [0, -6.3]), finish: 242 },
  { path: ring([0, -6.3], [3.79, -6.22], [3.71, -17.91], [0, -18.31]), finish: 246 },
  {
    path: ring(
      [-29, -27.5],
      [-21.45, -20.71],
      [-13.1, -11.91],
      [-8.37, -7.46],
      [-11.72, -7.46],
      [-15.04, -10.43],
      [-22.7, -18.2],
      [-30.69, -25.81],
    ),
    finish: 245,
  },
  { path: ring([-16.4, -20.6], [-14.6, -17.45], [0, -17.45], [0, -18.31], [-7.2, -19.4]), finish: 242 },
];
export const cafeDoor = -18.84;
const tables = [-4.56, -7.44, -10.38, -13.21, -16.03, -21.59, -24.76, -27.88];
export const breweryTerrace = [
  ...tables.flatMap((u, i) => {
    const d = i % 2 ? -2.04 : -2.27;
    return [
      { name: 'Tafel', u, d, yaw: 0 },
      ...[-1, 1].map((side) => ({
        name: (i + side) % 3 === 0 ? 'RodeStoel' : 'Stoel',
        u: u + side * 0.695,
        d,
        yaw: (-side * Math.PI) / 2 + Math.sin(i * 3 + side) * 0.111,
      })),
    ];
  }),
  ...[-30.18, -2.42].map((u, i) => ({ name: 'Olijf', u, d: -2.7, yaw: (i * Math.PI) / 2 })),
  ...[-14.58, -8.87].map((u, i) => ({ name: 'Parasol', u, d: -3.48, yaw: i * 0.27 })),
  ...Array.from({ length: 17 }, (_, i) => ({ name: 'Kade', u: -49.37 + i * 2, d: -7.42, yaw: 0 })),
  ...Array.from({ length: 11 }, (_, i) => ({ name: 'Riet', u: -15.48 + i * 0.63, d: -7.43 + i * 0.08, yaw: i * 7.2 })),
];
export function brewerySeats() {
  return breweryTerrace
    .filter((p) => p.name.endsWith('Stoel'))
    .map(({ u, d, yaw }, i) => ({
      ...breweryPoint(u, d),
      yaw: yaw + deHoorn.yaw,
      occupied: false,
      reserved: i === 0 || i === 9,
    }));
}
export function breweryFixtures() {
  const fixtures: Fixture[] = [];
  function post(u: number, d: number, radius: number, top: number) {
    fixtures.push({ ...breweryPoint(u, d), radius, parts: [{ radius, top, bottom: 0 }] });
  }
  for (const { name, u, d } of breweryTerrace) {
    if (name === 'Kade') {
      for (let k = -2; k <= 2; k++) post(u + 0.4 * k, d, 0.076, 1.08);
    } else if (name === 'Olijf') {
      for (const x of [-0.26, 0.26]) for (const z of [-0.26, 0.26]) post(u + x, d + z, 0.326, 2.64);
    } else if (name === 'Tafel') post(u, d, 0.416, 0.76);
    else if (name.endsWith('Stoel')) post(u, d, 0.299, 0.855);
    else if (name === 'Parasol') post(u, d, 0.222, 3.05);
  }
  return fixtures;
}
