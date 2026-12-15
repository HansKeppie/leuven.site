import grid from './leuvenTerrain.json' with { type: 'json' };
import type { GroundFinish } from './game.ts';

const footings = ['street', 'square', 'grass', 'path'] as const;
export type Footing = typeof footings[number];

export function decodeFooting(buffer: ArrayBuffer) {
  if (buffer.byteLength < 20) return;
  const view = new DataView(buffer);
  const width = view.getUint32(8, true), height = view.getUint32(12, true), step = view.getUint32(16, true);
  if (!step || !width || !height || width * height !== buffer.byteLength - 20) return;
  return {
    x: view.getFloat32(0, true), z: view.getFloat32(4, true), width, height, step,
    cells: new Uint8Array(buffer, 20),
  };
}

export function footingAt(grid: ReturnType<typeof decodeFooting>, x: number, z: number) {
  if (!grid) return;
  const i = Math.floor((x - grid.x) / grid.step), j = Math.floor((z - grid.z) / grid.step);
  if (i < 0 || j < 0 || i >= grid.width || j >= grid.height) return;
  return footings[grid.cells[j * grid.width + i]];
}

export function groundFinish(footing: Footing): GroundFinish {
  if (footing === 'grass') return 'soil';
  return footing === 'street' ? 'asphalt' : 'pavers';
}

export interface HeightGrid {
  city?: string;
  cell: number;
  gx0: number;
  gn0: number;
  gw: number;
  gh: number;
}

// Ground from cities/leuven/bake/terrain-grid.mjs. Codes 1 and 2
// choose the diagonal of a full cell. Code 3 retains the land faces
// cut by the stream. Areas over open water keep the original fallback.
const firstCell = grid.codes[0][0];
const diagonals = new Uint8Array(grid.codes[grid.codes.length - 1][1] + 1 - firstCell);
for (const [first, last, code] of grid.codes) diagonals.fill(code, first - firstCell, last + 1 - firstCell);

export function sampleStreetTerrain(m: HeightGrid, data: Float32Array, x: number, z: number) {
  const fx = Math.min(Math.max((x - m.gx0) / m.cell, 0), m.gw - 1.001);
  const fn = Math.min(Math.max((-z - m.gn0) / m.cell, 0), m.gh - 1.001);
  const i = fx | 0, j = fn | 0, a = fx - i, b = fn - j, o = j * m.gw + i;
  const diagonal = diagonals[j * (m.gw - 1) + i - firstCell];
  if (diagonal && m.city === 'leuven' && m.gw === grid.gw && m.gh === grid.gh &&
      m.gx0 === grid.gx0 && m.gn0 === grid.gn0 && m.cell === grid.cell) {
    if (diagonal === 3) {
      const bank = banks.elevation(x, z);
      if (bank !== undefined) return bank;
    }
    const sw = data[o], se = data[o + 1], nw = data[o + m.gw], ne = data[o + m.gw + 1];
    if (diagonal === 1) return a + b <= 1
      ? sw * (1 - a - b) + se * a + nw * b
      : ne * (a + b - 1) + se * (1 - b) + nw * (1 - a);
    if (diagonal === 2) return a >= b
      ? sw * (1 - a) + se * (a - b) + ne * b
      : sw * (1 - b) + nw * (b - a) + ne * a;
  }
  return (data[o] * (1 - a) + data[o + 1] * a) * (1 - b) +
    (data[o + m.gw] * (1 - a) + data[o + m.gw + 1] * a) * b;
}

export const PEDESTRIAN_GRADES_FILE = 'pedestrian-grades.bin';

/** Match the surface triangles emitted by the city bake. */
export class SurfaceTriangles {
  private readonly bins = new Map<number, number[]>();
  constructor(private readonly points: Float32Array) {
    for (let i = 0; i + 8 < points.length; i += 9) {
      const [ax, az, , bx, bz, , cx, cz] = points.subarray(i, i + 9);
      const x0 = Math.floor(Math.min(ax, bx, cx) / 32), x1 = Math.floor(Math.max(ax, bx, cx) / 32);
      const z0 = Math.floor(Math.min(az, bz, cz) / 32), z1 = Math.floor(Math.max(az, bz, cz) / 32);
      for (let x = x0; x <= x1; x++) {
        for (let z = z0; z <= z1; z++) {
          const key = x * 65536 + z;
          const list = this.bins.get(key);
          if (list) list.push(i);
          else this.bins.set(key, [i]);
        }
      }
    }
  }
  elevation(x: number, z: number) {
    const list = this.bins.get(Math.floor(x / 32) * 65536 + Math.floor(z / 32));
    if (!list) return;
    const d = this.points;
    let highest = -Infinity;
    for (const i of list) {
      const ax = d[i], az = d[i + 1], ay = d[i + 2];
      const bx = d[i + 3] - ax, bz = d[i + 4] - az;
      const cx = d[i + 6] - ax, cz = d[i + 7] - az;
      const det = bx * cz - bz * cx;
      if (Math.abs(det) < 0.001) continue;
      const u = ((x - ax) * cz - (z - az) * cx) / det;
      const v = (bx * (z - az) - bz * (x - ax)) / det;
      if (u >= 0 && v >= 0 && u + v <= 1)
        highest = Math.max(highest, ay + u * (d[i + 5] - ay) + v * (d[i + 8] - ay));
    }
    return highest === -Infinity ? undefined : highest;
  }
}

const banks = new SurfaceTriangles(Float32Array.from(grid.banks.flat()));

/** Below-grade approaches replace the local terrain. Bridge decks sit above it. */
export function walkingElevation(x: number, z: number, terrain: number, grade?: SurfaceTriangles, bridge?: SurfaceTriangles) {
  const ground = grade?.elevation(x, z) ?? terrain;
  return Math.max(ground, bridge?.elevation(x, z) ?? ground);
}
