import type { Fixture } from './game.ts';
import type { Site } from './livingCity.ts';

// The diagonal pair of parking rows between the drive and the sports hall.
// Local x points towards the tennis courts, z runs towards De Elfkamper.
export const bays = { x: 2121.1, z: -475.2, angle: 0.756, width: 3.02, depth: 5.2, rows: 6 };
const c = Math.cos(bays.angle),
  s = Math.sin(bays.angle);
export function parkingPoint(x: number, z: number) {
  return { x: bays.x + c * x + s * z, z: bays.z - s * x + c * z };
}

export const sportpleinParking: Site[] = [];
for (const [row, side] of [
  [0, 1],
  [1, -1],
  [1, 1],
  [2, 1],
  [4, 1],
  [5, 1],
]) {
  const p = parkingPoint(side * bays.depth * 0.5, (row + 0.5) * bays.width);
  sportpleinParking.push(['car', p.x, p.z, bays.angle + (row % 2 ? Math.PI : 0), 1457 + row * 7 + side]);
}
// A grassy island closes off each end of the car park.
for (const edge of [-0.5, bays.rows + 0.5]) {
  for (let i = -2; i <= 2; i++) {
    const p = parkingPoint(i * 1.65, edge * bays.width);
    sportpleinParking.push(['hedge', p.x, p.z, bays.angle, 18 + i]);
  }
}
// Paired racks with room to walk a bike between each pair.
const rackAngle = 0.916;
for (const [i, offset] of [0, 2.14, 5.18, 7.32, 10.36, 12.5, 15.54].entries()) {
  sportpleinParking.push([
    'rack',
    2121.71 + Math.sin(rackAngle) * offset,
    -451.26 + Math.cos(rackAngle) * offset,
    rackAngle + (i % 2 ? Math.PI : 0),
    721 + 31 * i,
  ]);
}

// Positive model z faces an arriving visitor. The double-sided road sign
// points south from either direction. The two gate leaves are swung open.
export const entranceSigns = [
  { name: 'Sportpleinpad', x: 2129.65, z: -537.4, rotation: -1.433 },
  { name: 'Wegwijzer', x: 2129.15, z: -491.65, rotation: Math.PI + 0.22 },
  { name: 'Atletiekarena', x: 2138.02, z: -464.84, rotation: Math.PI + 0.31 },
  { name: 'Sporthal', x: 2112.52, z: -457.17, rotation: Math.PI - 0.681 },
];
export const arenaGate = { x: 2141.16, z: -434.9, rotation: -0.188 };
function gatePoint(x: number, z: number) {
  const c = Math.cos(arenaGate.rotation),
    s = Math.sin(arenaGate.rotation);
  return { x: arenaGate.x + x * c + z * s, z: arenaGate.z - x * s + z * c };
}
export const driveSites = [
  ...entranceSigns,
  ...[-1, 1].map((side) => ({ name: 'Toegangshek', ...gatePoint(2.94 * side, 0), rotation: arenaGate.rotation })),
];

export function driveFixtures() {
  const fixtures: Fixture[] = [];
  for (const [index, site] of entranceSigns.entries()) {
    const width = [2.18, 1.88, 2.38, 7.98][index];
    const radius = index === 3 ? 0.41 : 0.18;
    const steps = Math.ceil(width / (radius * 1.6));
    for (let i = 0; i <= steps; i++) {
      const along = (width - 2 * radius) * (i / steps - 0.5);
      fixtures.push({
        x: site.x + Math.cos(site.rotation) * along,
        z: site.z - Math.sin(site.rotation) * along,
        radius,
        parts: [{ radius, bottom: 0, top: index === 3 ? 4.4 : 2.8 }],
      });
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 10; i++) {
      const radius = 0.15;
      fixtures.push({ ...gatePoint(2.94 * side, i * 0.28), radius, parts: [{ radius, bottom: 0, top: 2.1 }] });
    }
  }
  return fixtures;
}
