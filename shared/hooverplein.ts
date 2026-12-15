import type { Fixture } from './game.ts';

// GRB KNW 131854. Local +u points from the Stadspark to the library,
// parallel to the street kerb WGO 4421307. +d runs towards the Remy monument.
export const fountainCentre = { x: 398.25, z: 269.52 };
const angle = Math.atan2(75.94, 49.84);
const c = Math.cos(angle),
  s = Math.sin(angle);
export function hooverPoint(u: number, d: number, turn = 0) {
  return { x: fountainCentre.x + c * u + s * d, z: fountainCentre.z - s * u + c * d, yaw: angle + turn };
}
export function onHooverplein(x: number, z: number) {
  const a = x - fountainCentre.x,
    b = z - fountainCentre.z;
  if (Math.abs(a) > 55 || Math.abs(b) > 64) return false;
  const u = c * a - s * b,
    d = s * a + c * b;
  return u >= -51 && u <= 56 && d >= -10.04 && d <= 22;
}
export const hooverView = hooverPoint(-20.5, 0, -Math.PI / 2);

// The two planted islands have a scooped corner beside the fountain.
// Approximate the rounded ends along the edge of the winter orthophoto.
export const hooverBeds = [-1, 1].map((side) => {
  const end = side < 0 ? 43 : 48;
  return [
    [end, 2.54],
    [end + 1.7, 2.96],
    [end + 3.16, 4.02],
    [end + 4.1, 5.51],
    [end + 4.39, 7.46],
    [end + 4.05, 9.3],
    [end + 3, 10.86],
    [end + 1.63, 11.96],
    [end, 12.27],
    [14.58, 12.27],
    [13.17, 11.88],
    [12.25, 10.88],
    [12, 9.2],
    [12.48, 7.97],
    [13.65, 7.03],
    [16.32, 5.93],
    [18.18, 4.63],
    [19.85, 2.54],
  ].map(([u, d]) => [u * side, d]);
});
export const treeStrips = [
  [-46, -15],
  [15, 55],
];
const newTrees = [
  ...[-42.3, -36, -29.4, -23.3, -17.8, 18, 24.1, 30.4, 36.1, 42.4, 48.2, 53.1].map((u, i) => [
    u,
    -7.68,
    65 + ((i * 7) % 23),
  ]),
  [17.25, 8.94, 153],
  [22.5, 9.05, 148],
  [21.4, 20.44, 78],
  [35.1, 20.41, 71],
  [48.13, 20.4, 82],
];
export const lindens = newTrees.map(([u, d, h]) => ({ ...hooverPoint(u, d), h }));
export function hooverTrees(data: Int16Array, floor: (x: number, z: number) => number) {
  const trees = new Int16Array(data.length + lindens.length * 4);
  trees.set(data);
  for (const [i, t] of lindens.entries())
    trees.set(
      [Math.round((t.x - 500) * 16), Math.round(floor(t.x, t.z) * 16), Math.round((t.z - 500) * 16), t.h],
      data.length + i * 4,
    );
  return trees;
}
const seats = [
  [-36.5, -5.08],
  [-18.15, -5.08],
  [18.6, -5.08],
  [40.6, -5.08],
  [-15, 13.07],
  [15.2, 13.07],
  [25.4, 13.07],
];
const lights = [
  [-14, -7.7],
  [14, -7.7],
  [-25.9, 7.7],
  [30.2, 7.7],
];
export const hooverSeats = seats.flatMap(([u, d]) =>
  [-0.65, 0, 0.65].map((k) => ({
    ...hooverPoint(u + k, d + (d < 0 ? 0.06 : -0.06), d < 0 ? 0 : Math.PI),
    bench: true,
    occupied: false,
    reserved: k === 0,
  })),
);

type Site = { name: string; x: number; z: number; rotation: number; stretch?: number; rise?: number };
export function hooverSites(floor: (x: number, z: number) => number) {
  const sites: Site[] = [];
  function place(name: string, u: number, d: number, turn = 0) {
    const p = hooverPoint(u, d, turn);
    const site: Site = { name, ...p, rotation: p.yaw };
    sites.push(site);
    return site;
  }
  function slope(site: Site, span: number, stretch = 1) {
    const a = (Math.cos(site.rotation) * span) / 2,
      b = (-Math.sin(site.rotation) * span) / 2;
    site.rise = (2 * stretch * (floor(site.x + a, site.z + b) - floor(site.x - a, site.z - b))) / span;
    site.stretch = stretch;
  }
  for (const [u, d] of seats) slope(place('Hooverbank', u, d, d < 0 ? 0 : Math.PI), 2.22);
  for (const [u, d] of lights) place('Dubbellicht', u, d);
  for (const ring of hooverBeds) {
    for (const [i, [u, d]] of ring.entries()) {
      const [U, D] = ring[(i + 1) % ring.length];
      const length = Math.hypot(U - u, D - d);
      const count = Math.ceil(length / 2.06);
      const turn = Math.atan2(d - D, U - u);
      for (let j = 0; j < count; j++) {
        const t = (j + 0.5) / count;
        const site = place('Perkhek', u + (U - u) * t, d + (D - d) * t, turn);
        slope(site, length / count, length / count / 2);
      }
    }
  }
  // Small drifts of perennial flowers, switching colour in patches.
  for (const side of [-1, 1]) {
    const end = side < 0 ? 43 : 48;
    for (let i = 0; i < 32; i++)
      for (let j = 0; j < 7; j++) {
        const u = 14 + j * 0.13 + i * 1.25 + 0.18 * Math.cos(4 * j + i);
        const d = 3.63 + j * 1.25 + 0.15 * Math.sin(5 * i + 2 * j);
        if (u < 20.5 && d < 8.87 - (u - 14) * 0.79) continue;
        if (Math.hypot(Math.max(0, u - end), d - 7.4) > 3.96) continue;
        const wave = Math.sin(i * 0.68 + j * 0.52) + Math.cos(j * 1.47 - i * 0.19);
        place(
          wave > 0.65 ? 'Zonnehoed' : wave < -0.74 ? 'Aster' : wave < -0.1 ? 'Duizendblad' : 'Pijpenstrootje',
          side * u,
          d,
          2.4 * (i + 5 * j),
        );
      }
  }
  return sites;
}

export function hooverFixtures() {
  const all: Fixture[] = [];
  function solid({ x, z }: { x: number; z: number }, radius: number, top: number) {
    all.push({ x, z, radius, parts: [{ radius, bottom: 0, top }] });
  }
  for (const [u, d] of seats) for (let k = -2; k <= 2; k++) solid(hooverPoint(u + k * 0.43, d), 0.329, 0.865);
  for (const [u, d] of lights) solid(hooverPoint(u, d), 0.14, 7.1);
  // The park-side stretch of the east row already exists in the tree tile.
  for (const [x, z] of [
    [397.0625, 309.1875],
    [419.4375, 274.5625],
    [404.3125, 298.125],
    [411.5, 286.8125],
    [389.75, 320.8125],
  ]) {
    solid({ x, z }, 0.215, 4.3);
  }
  for (const t of lindens) solid(t, t.h > 100 ? 0.34 : 0.156, 4.3);
  for (const ring of hooverBeds) {
    for (const [i, [u, d]] of ring.entries()) {
      const [U, D] = ring[(i + 1) % ring.length];
      const n = Math.ceil(Math.hypot(U - u, D - d) / 0.47);
      for (let j = 0; j < n; j++) solid(hooverPoint(u + ((U - u) * j) / n, d + ((D - d) * j) / n), 0.134, 0.704);
    }
  }
  return all;
}

// The existing east walkway ran through the trunks. Keep the two end
// connections and use the clear path between the rail and the trees.
export function hooverWalk(points: [number, number][]) {
  const start = hooverPoint(59.16, 20.61);
  if (points.length !== 9 || Math.hypot(points[0][0] - start.x, points[0][1] - start.z) > 0.1) return points;
  return [
    points[0],
    ...[
      [52, 17],
      [16, 17],
      [8, 10.6],
      [-8, 10.6],
      [-16, 17],
      [-52, 17],
    ].map(([u, d]): [number, number] => {
      const { x, z } = hooverPoint(u, d);
      return [x, z];
    }),
    ...points.slice(-3),
  ];
}

// Two irregular rings suggest the old city walls on the ground map.
// Four interleaved groups allow waves to move across the pavement.
export const hooverJets = Array.from({ length: 60 }, (_, i) => {
  const inner = i < 20;
  const a = 2 * Math.PI * (inner ? i / 20 : (i - 20) / 40);
  const r = inner ? 3.12 + 0.35 * Math.cos(4 * a) : 6.97 + 0.39 * Math.sin(5 * a);
  return { ...hooverPoint(r * Math.cos(a), r * Math.sin(a)), group: i % 4 };
});
