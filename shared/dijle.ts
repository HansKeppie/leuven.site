import { sluisSpans, sluisSection, sluiceFurniture } from './sluispark.ts';
import { hertogenEdge, parapets } from './brusselsestraat.ts';
import { courtKit } from './courtKit.ts';
import { stadiumPoint } from './denDreef.ts';
import type { Point } from './game.ts';

// Work from the edges of the packed bridge tiles after campusBridgeTile.
// A two-metre bay follows the grade between sections with vertical uprights.
type End = Point & { y: number };
const edge = courtKit((x, z) => ({ x, z }), 0);
export const dijleRails: (End & { name: string; rotation: number; stretch: number; rise: number })[] = [];
export const brusselsestraatRails: typeof dijleRails = [];
function rail(points: End[], name = 'Leuning', rails = dijleRails, radius = 0.063) {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i];
    const dx = b.x - a.x,
      dz = b.z - a.z,
      dy = b.y - a.y;
    const length = Math.hypot(dx, dz);
    const count = Math.round(length / 2);
    for (let j = 0; j < count; j++) {
      const t = (j + 0.5) / count;
      rails.push({
        name,
        x: a.x + dx * t,
        z: a.z + dz * t,
        y: a.y + dy * t,
        rotation: Math.atan2(-dz, dx),
        stretch: length / (2 * count),
        rise: dy / count,
      });
    }
    edge.line(a.x, a.z, b.x, b.z, radius, 1.16);
  }
}
function bridge(...sections: [number, number, number, number, number][]) {
  rail(sections.map(([x, z, , , y]) => ({ x, z, y })));
  rail(sections.map(([, , x, z, y]) => ({ x, z, y })));
}
bridge(
  [-511.4375, 1114, -510.0625, 1116, 24],
  [-505.5625, 1110.0625, -504.1875, 1112, 24.5],
  [-494.25, 1102.375, -492.875, 1104.375, 24.625],
);
// Tervuursevest side. The parallel footway is a sixteenth higher.
rail(
  [
    [-478.5625, 1124.9375, 24.8125],
    [-473.3125, 1128.5625, 25.25],
    [-468.0625, 1132.1875, 25.75],
    [-462.8125, 1135.8125, 25.5],
    [-457.5, 1139.4375, 25.3125],
  ].map(([x, z, y]) => ({ x, z, y })),
);
rail(
  [
    [-474.75, 1119.4375, 24.875],
    [-469.4375, 1123, 25.3125],
    [-464.0625, 1126.5, 25.8125],
    [-458.75, 1130.0625, 25.5625],
    [-453.4375, 1133.5625, 25.375],
  ].map(([x, z, y]) => ({ x, z, y })),
);
bridge(
  [-427.6875, 1179.375, -431.5625, 1177.875, 25.5625],
  [-430.3125, 1186.125, -434.1875, 1184.5625, 25.8125],
  [-432.875, 1192.8125, -436.8125, 1191.3125, 25.25],
);
// Keep the west turnstiles, ticket windows and the cycle stands accessible.
rail(
  [
    [-60, 70.7, 23.56],
    [-50, 70.33, 23.67],
    [-40, 71, 23.79],
    [-34, 71.9, 23.86],
    [-30, 73, 23.89],
    [-24, 76.34, 23.85],
    [-20, 80.16, 23.83],
    [-18, 82.78, 23.84],
    [-16, 86.38, 23.86],
  ].map(([u, d, y]) => ({ ...stadiumPoint(u, d), y })),
);
for (const [i, row] of parapets.entries()) {
  rail(
    row.map(([x, z, y]) => ({ x, z, y })),
    i ? 'Leuning' : 'Balustrade',
    brusselsestraatRails,
    i ? 0.07 : 0.2,
  );
}
for (let i = 1; i < hertogenEdge.length; i++) {
  const [x, z] = hertogenEdge[i - 1], [u, v] = hertogenEdge[i];
  edge.line(x, z, u, v, 0.25, 0.9375);
}
export const sluiceRails: typeof dijleRails = [];
for (const span of sluisSpans) {
  for (const side of [0, 1]) {
    const points = [span[1][2] - 1.08, span[1][2], span[2][2], span[3][2], span[3][2] + 1.08];
    rail(
      points.map((z) => {
        const row = sluisSection(span, z);
        return { x: row[side], z, y: row[3] };
      }),
      'Leuning',
      sluiceRails,
    );
  }
}
export const dijleFixtures = () => [...edge.barriers, ...sluiceFurniture()];
