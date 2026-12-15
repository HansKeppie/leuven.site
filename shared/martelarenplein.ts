import type { CentralStorefront } from './streetDetails.ts';

// Shared endpoint of Bondgenotenlaan and both surface legs of Tiensevest.
export const stationJunction = { x: 996.05, z: -151.19 };

// Offsetting furniture from the edges of the three pedestrian polygons can
// put a row of racks in the middle of the adjacent carriageway.
export function onStationRoad(x: number, z: number, halfWidth: number) {
  x -= stationJunction.x;
  z -= stationJunction.z;
  const east = 0.968 * x - 0.251 * z;
  const south = 0.251 * x + 0.968 * z;
  return (
    (east >= -45 && east <= 0 && Math.abs(south) < 3 + halfWidth) ||
    (south >= -69 && south <= 51 && Math.abs(east) < 3 + halfWidth)
  );
}

export type TerraceSite = Pick<CentralStorefront, 'x' | 'z' | 'bearing' | 'terrace' | 'replaces'> & {
  // Leave the seats of this table free for visitors arriving from the map.
  openTable?: number;
};
export type SquareFront = TerraceSite & {
  id: string;
  width: number;
  name: string;
  bays: number;
  roof: 'twin' | 'dome' | 'arch' | 'stepped' | 'pediment' | 'flat';
};

// Measured against the detailed street tile. The two rows stop at the mouth
// of Bondgenotenlaan. Local right follows the wall and +Z enters the square.
export const hotels: SquareFront[] = [
  {
    id: 'klimop',
    name: 'De Klimop',
    x: 963.41,
    z: -104.97,
    bearing: 76.05,
    width: 10.08,
    bays: 5,
    roof: 'arch',
    terrace: {
      style: 'white',
      depth: 5.8,
      tables: [
        [-3, 3.54, 1],
        [2.92, 3.54, 1],
      ],
      planters: [
        [-1.28, 1.1],
        [1.28, 1.1],
      ],
    },
  },
  {
    id: 'royale',
    name: 'La Royale',
    x: 959.31,
    z: -121.37,
    bearing: 76.04,
    width: 23.82,
    bays: 7,
    roof: 'twin',
    openTable: 8,
    terrace: {
      style: 'cream',
      depth: 7.3,
      tables: [
        [-9.79, 3.11],
        [-6.57, 3.11],
        [-3.29, 3.11],
        [3.29, 3.11],
        [6.57, 3.11],
        [9.79, 3.11],
        [-9.79, 5.92, 1],
        [-6.57, 5.92, 1],
        [-3.29, 5.92],
        [3.29, 5.92, 1],
        [6.57, 5.92, 1],
        [9.79, 5.92, 1],
      ],
      planters: [
        [-1.57, 5.99],
        [1.57, 5.99],
      ],
    },
  },
  {
    id: 'industrie',
    name: 'Grand Café Industrie',
    x: 951.09,
    z: -153.19,
    bearing: 75.79,
    width: 9.91,
    bays: 3,
    roof: 'dome',
    terrace: {
      style: 'cream',
      depth: 6.7,
      tables: [
        [-3.02, 3.48, 1],
        [0.04, 3.48, 1],
        [3.1, 3.48, 1],
        [-2.15, 5.97],
        [1.98, 5.97],
      ],
    },
  },
  {
    id: 'brasserie',
    name: 'Brasserie',
    x: 948.87,
    z: -162.05,
    bearing: 76.13,
    width: 8.36,
    bays: 3,
    roof: 'arch',
    terrace: {
      style: 'charcoal',
      depth: 5.5,
      tables: [
        [-2.21, 3.51, 1],
        [2.24, 3.51, 1],
      ],
    },
  },
  {
    id: 'weyer',
    name: 'Van de Weyer',
    x: 946.53,
    z: -171.22,
    bearing: 75.88,
    width: 10.47,
    bays: 4,
    roof: 'arch',
    terrace: {
      style: 'timber',
      depth: 5.71,
      tables: [
        [-3.2, 3.48, 1],
        [0.05, 3.48],
        [3.28, 3.48, 1],
      ],
    },
  },
  { id: 'guild', name: '', x: 944.04, z: -181.08, bearing: 75.8, width: 9.78, bays: 4, roof: 'stepped' },
  { id: 'depot', name: 'Het Depot', x: 949.94, z: -187.75, bearing: 165.82, width: 11.72, bays: 3, roof: 'flat' },
  {
    id: 'sport',
    name: 'Café Sport',
    x: 958.97,
    z: -190,
    bearing: 165.34,
    width: 6.89,
    bays: 3,
    roof: 'arch',
    terrace: {
      style: 'cream',
      depth: 4.78,
      tables: [
        [-1.68, 2.95, 1],
        [1.68, 2.95, 1],
      ],
    },
  },
  { id: 'lace', name: '', x: 965.19, z: -191.43, bearing: 165.23, width: 5.85, bays: 3, roof: 'stepped' },
  {
    id: 'gare',
    name: 'Brasserie de la Gare',
    x: 972.63,
    z: -193.39,
    bearing: 165.23,
    width: 9.54,
    bays: 5,
    roof: 'pediment',
    terrace: {
      style: 'cream',
      depth: 5.42,
      tables: [
        [-3.13, 3.23, 1],
        [0, 3.23],
        [3.13, 3.23, 1],
      ],
    },
  },
];
export const flowerBowls = [
  [1053.57, -179.17],
  [1058.47, -159.62],
] as const;

// Heights relative to the hotel doors. The DHMV II surface gives the
// ridges, while the cornices follow the window bands in the square photos.
// Het Depot sits in front of the older roof in the surface survey.
const profiles: Record<string, [cornice: number, rise: number]> = {
  klimop: [14.23, 4.37],
  royale: [16.4, 4.79],
  industrie: [14.47, 3.78],
  brasserie: [13.69, 4.34],
  weyer: [15.29, 4.61],
  guild: [14.65, 4.39],
  depot: [11.46, 0],
  sport: [13.04, 4.2],
  lace: [13.53, 4.12],
  gare: [16.4, 2.27],
};
export function eaves(front: SquareFront) {
  return profiles[front.id][0];
}
export function ridgeRise(front: SquareFront) {
  return profiles[front.id][1];
}
export function roofDepth(front: SquareFront) {
  return front.roof === 'flat' ? 6.61 : front.roof === 'twin' ? 11.84 : 10.7;
}
// Also cover the metalwork above the slate. The glider samples ground
// at its own position, which may slope below the level of the front door.
export function squareRoof(x: number, z: number) {
  if (x < 915 || x > 980 || z < -211 || z > -88) return 0;
  let height = 0;
  for (const front of hotels) {
    const t = (front.bearing * Math.PI) / 180;
    const dx = x - front.x,
      dz = z - front.z;
    const u = -dx * Math.cos(t) - dz * Math.sin(t);
    const depth = dz * Math.cos(t) - dx * Math.sin(t);
    if (Math.abs(u) > front.width * 0.5 + 0.69 || depth < -0.87 || depth > roofDepth(front) + 0.35) continue;
    const cupola =
      (front.roof === 'twin' && u > front.width * 0.5 - 4.1) || (front.roof === 'dome' && u < -front.width * 0.5 + 4.1);
    const peak = cupola && depth < 4.2 ? (front.roof === 'twin' ? 9.02 : 8.67) : 0;
    const gable = front.roof === 'twin' ? 5.86 : front.roof === 'arch' || front.roof === 'stepped' ? 5 : 0;
    height = Math.max(height, eaves(front) + Math.max(ridgeRise(front), peak, gable) + 0.55);
  }
  return height;
}
