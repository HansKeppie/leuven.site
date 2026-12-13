import type { Fixture } from './game.ts';

// Width along local X, depth along Z, height in metres. Front faces +Z.
export const dimensions = {
  stall: [2.47, 1.29, 0.87],
  picnic: [2, 1.52, 0.79],
  taxi: [4.38, 1.81, 1.71],
  stack: [0.65, 0.59, 1.28],
  hedge: [1.62, 0.65, 0.82],
  bike: [1.88, 0.56, 1.15],
  cargo: [2.38, 0.68, 1.12],
  rack: [2.1, 1.8, 1.15],
  fallen: [1.88, 1.1, 0.31],
  litterBin: [0.51, 0.51, 1.08],
  wheelie: [0.72, 0.61, 1.09],
  cabinet: [1.12, 0.48, 1.24],
  post: [0.22, 0.22, 0.93],
  meter: [0.4, 0.32, 1.53],
  hydrant: [0.4, 0.33, 0.79],
  car: [4.38, 1.81, 1.5],
  van: [4.9, 1.96, 2.25],
  sign: [0.58, 0.18, 2.61],
  menu: [0.63, 0.54, 1.12],
  crates: [0.84, 0.49, 0.59],
  table: [2.1, 1.52, 2.5],
  works: [5.6, 1.86, 4.7],
  skip: [3.5, 1.8, 1.3],
  guard: [0.96, 0.96, 2.1],
  planter: [0.74, 0.74, 0.82],
  seat: [1.64, 0.62, 0.91],
} as const;
export type Furniture = keyof typeof dimensions;
export type Site = [kind: Furniture, x: number, z: number, yaw: number, seed: number];
export const livingFile = 'game/living.json';

export function footprints([kind, x, z, yaw]: Site): Fixture[] {
  const [width, depth, top] = dimensions[kind];
  const radius = depth / 2,
    span = width - depth,
    n = Math.ceil(span / radius);
  const parts = [{ radius, bottom: 0, top }];
  return Array.from({ length: n + 1 }, (_, i) => {
    const along = n ? span * (i / n - 0.5) : 0;
    return { x: x + along * Math.cos(yaw), z: z - along * Math.sin(yaw), radius, parts };
  });
}

export function seedFor(id: number, offset: number) {
  let n = Math.imul(id ^ offset, 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return (n ^ (n >>> 16)) & 65535;
}

export class Neighbourhood<T> {
  private tiles = new Map<number, T[]>();
  add(x: number, z: number, item: T) {
    const id = Math.floor(x / 32) * 65536 + Math.floor(z / 32);
    const tile = this.tiles.get(id);
    if (tile) tile.push(item);
    else this.tiles.set(id, [item]);
  }
  *near(x: number, z: number, r: number) {
    for (let i = Math.floor((x - r) / 32); i <= Math.floor((x + r) / 32); i++)
      for (let j = Math.floor((z - r) / 32); j <= Math.floor((z + r) / 32); j++) {
        const items = this.tiles.get(i * 65536 + j);
        if (items) yield* items;
      }
  }
}

export type DetailKind =
  | 'wall'
  | 'paving'
  | 'crossing'
  | 'signal'
  | 'bump'
  | 'ends'
  | 'scraps'
  | 'leaves'
  | 'hardware'
  | 'lamp'
  | 'cafe'
  | 'stop'
  | 'tree'
  | 'river'
  | 'bank'
  | 'niche'
  | 'bags'
  | 'suitcase'
  | 'toy'
  | 'lantern'
  | 'dock'
  | 'roof'
  | 'yard'
  | 'busker'
  | 'trolley'
  | 'fries';
export type Detail = [kind: DetailKind, x: number, z: number, yaw: number, seed: number];

// Broad art direction zones. These don't replace mapped names or addresses.
export function district(x: number, z: number) {
  if (Math.abs(x + 80 + 0.49 * (z - 194)) < 39 && z > 111 && z < 273) return 'oude';
  if (Math.hypot(x - 22, z - 45) < 83) return 'grote';
  if (Math.hypot(x - 1060, z + 185) < 168) return 'station';
  if (x > 166 && x < 985 && Math.abs(z - 113 + 0.266 * x) < 36) return 'bond';
  if (x > 135 && x < 940 && Math.abs(z - 0.72 * x - 15) < 55) return 'tiense';
  if (Math.hypot(x - 151, z + 898) < 307) return 'vaart';
  if (x < -510 && z > 1050) return 'arenberg';
  if (x > 1150 && z < 440) return 'kessel';
  return 'other';
}
