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
const diagonals = atob(grid.rows.join(''));
export function terrainCell(key: number) {
  return (diagonals.charCodeAt(key >> 2) >> (2 * (key & 3))) & 3;
}

// Decode only the cut cells a player actually visits. Each vertex packs
// two nine-bit offsets within the cell and a signed fourteen-bit height,
// all in the same sixteenths of a metre as the original tile.
const banks = new Map<number, SurfaceTriangles>();
const encoded: Record<string, string> = grid.banks;
function bankCell(key: number, i: number, j: number) {
  const cached = banks.get(key);
  if (cached) return cached;
  const bytes = Uint8Array.from(atob(encoded[key]), (c) => c.charCodeAt(0));
  const view = new DataView(bytes.buffer);
  const count = view.getUint16(0, true), width = count > 256 ? 2 : 1;
  const first = 2 + count * 4;
  const points = new Float32Array(((bytes.length - first) / width) * 3);
  const east = grid.gx0 + i * grid.cell, north = grid.gn0 + j * grid.cell;
  for (let k = first, p = 0; k < bytes.length; k += width) {
    const index = width === 1 ? bytes[k] : view.getUint16(k, true);
    const vertex = view.getInt32(2 + index * 4, true);
    points[p++] = east + (vertex & 511) / 16;
    points[p++] = -north - ((vertex >> 9) & 511) / 16;
    points[p++] = (vertex >> 18) / 16;
  }
  const bank = new SurfaceTriangles(points);
  banks.set(key, bank);
  return bank;
}

export function sampleStreetTerrain(m: HeightGrid, data: Float32Array, x: number, z: number) {
  // At the outer boundary use the final cell with weight one. Moving
  // the sample inwards by a fraction of a cell lifts or sinks edge feet.
  const fx = Math.min(Math.max((x - m.gx0) / m.cell, 0), m.gw - 1);
  const fn = Math.min(Math.max((-z - m.gn0) / m.cell, 0), m.gh - 1);
  const i = Math.min(fx | 0, m.gw - 2), j = Math.min(fn | 0, m.gh - 2);
  const a = fx - i, b = fn - j, o = j * m.gw + i;
  const key = j * (m.gw - 1) + i, diagonal = terrainCell(key);
  if (diagonal && m.city === 'leuven' && m.gw === grid.gw && m.gh === grid.gh &&
      m.gx0 === grid.gx0 && m.gn0 === grid.gn0 && m.cell === grid.cell) {
    if (diagonal === 3) {
      const bank = bankCell(key, i, j).elevation(x, z);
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

/** Below-grade approaches replace the local terrain. Bridge decks sit above it. */
export function walkingElevation(x: number, z: number, terrain: number, grade?: SurfaceTriangles, bridge?: SurfaceTriangles) {
  const ground = grade?.elevation(x, z) ?? terrain;
  return Math.max(ground, bridge?.elevation(x, z) ?? ground);
}
