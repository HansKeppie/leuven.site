import { westBridgeDecks } from './rennes.ts';
import { removeSpiralDecks } from './stationSpiral.ts';
import { wilseleDeck, wilselePath } from './wilsele.ts';
import { sluisDecks, sluisPavement } from './sluispark.ts';
import { engelsDecks } from './engelsPlein.ts';
import { removeGardenDecks } from './vaartkomSpans.ts';
import { brusselsestraatDeck, dijlePavement, hertogenPath, hertogenDeck } from './brusselsestraat.ts';
import { cycleBridgeDecks } from './railBridges.ts';
import { vaartstraatDeck } from './vaartstraatBridge.ts';
import { bankPaths, bridgeSurvey } from './bridgeSurvey.ts';
import type { Sections } from './tileCodec.ts';

type Point = [number, number, number]; // x, z, y in world metres
type Edge = [Point, Point];
type Height = (x: number, z: number) => number;
type Ribbon = (i: number) => Edge;
const key = (x: number, z: number, y: number) => (x * 16 * 262144 + z * 16) * 4096 + y * 16;
const starts = new Map(bridgeSurvey.map((row) => [key(row[0], row[1], row[2]), row]));
const round = (x: number) => Math.round(16 * x) / 16;
function lower([x, z, y]: Point, dy: number): Point {
  return [x, z, y - dy];
}

// The original arch and every approach use packed sixteenths. Both the
// uploaded tile and the walking surface call this with the same two edges.
function toe(edge: Edge, inner: Edge, length: number, ground: Height): Edge {
  // The Langestaart connection turns towards the facing footbridge.
  // Its opposing edge runs in reverse order and is narrower than the track.
  if (edge[0][0] === -2040.125 && edge[0][1] === 2367.0625)
    return [
      [-2039.1875, 2369.0625, 24.5],
      [-2037.4375, 2368.5, 24.5],
    ];
  if (edge[0][0] === -2040.5 && edge[0][1] === 2367.1875)
    return [
      [-2039.5625, 2369.125, 24.4375],
      [-2037.0625, 2368.4375, 24.4375],
    ];
  const x = edge[0][0] + edge[1][0] - inner[0][0] - inner[1][0];
  const z = edge[0][1] + edge[1][1] - inner[0][1] - inner[1][1];
  const scale = length / Math.hypot(x, z);
  const left = round(edge[0][0] + scale * x),
    right = round(edge[1][0] + scale * x);
  const a = round(edge[0][1] + scale * z),
    b = round(edge[1][1] + scale * z);
  // Leave a buried overlap even across a cambered road or a sloping bank.
  const mid = ground((left + right) * 0.5, (a + b) * 0.5);
  return [
    [left, a, round(Math.min(mid, ground(left, a)) - 0.125)],
    [right, b, round(Math.min(mid, ground(right, b)) - 0.125)],
  ];
}

// West end of the Kleine Dijle crossing in the bridge survey.
const narrowBridge = (row: number[]) => row[0] === -260.625 && row[1] === 898;

function landings(
  row: number[],
  road: Ribbon,
  walk: Ribbon | undefined,
  ground: Height,
  add: (a: Edge, b: Edge, first: boolean, path: boolean) => void,
) {
  const [, , , n, , start, end] = row;
  function bank(at: number, next: number, run: number) {
    if (!run) return;
    for (const ribbon of [walk, road]) {
      if (!ribbon) continue;
      const edge = ribbon(at);
      const outer = toe(edge, ribbon(next), run, ground);
      if (ribbon === road && at === 0 && narrowBridge(row)) {
        // The narrow Rechtestraat railing ends beside a doorway. Continue the
        // ramp right up to the houses, including the playable strip off the kerb.
        const side = (q: Edge, sign: number): Edge => {
          const v = q[sign === 1 ? 1 : 0];
          const w: Point = [v[0] - sign * 0.25, v[1] + sign * 1.0625, v[2]];
          return sign === 1 ? [v, w] : [w, v];
        };
        for (const sign of [-1, 1]) add(side(outer, sign), side(edge, sign), true, false);
      }
      if (at === 0) add(outer, edge, true, ribbon === walk);
      else add(edge, outer, false, ribbon === walk);
    }
  }
  bank(0, 1, start);
  bank(n - 1, n - 2, end);
}

// Apply the same local replacements on the client and the server before
// looking up the remaining generic approaches by their source vertices.
export function leuvenDecks(points: Float32Array, ground: Height, upper?: number[]) {
  const base = brusselsestraatDeck(vaartstraatDeck(cycleBridgeDecks(removeSpiralDecks(removeGardenDecks(points)))));
  const fitted = westBridgeDecks(engelsDecks(sluisDecks(approachDecks(base, ground)), ground, upper), ground, upper);
  return wilseleDeck(hertogenDeck(fitted));
}

// In bridge-decks.bin each pair of triangles is ordered B,D,A, A,D,C.
// The pavement (if present) is immediately before the road in both files.
export function approachDecks(points: Float32Array, ground: Height) {
  const add: number[] = [];
  const read = (k: number): Point => [points[k], points[k + 1], points[k + 2]];
  function edge(k: number, n: number): Ribbon {
    return (i) => {
      const j = k + 18 * i;
      return i === n - 1 ? [read(j - 3), read(j - 15)] : [read(j + 6), read(j)];
    };
  }
  for (let k = 0; k + 17 < points.length; k += 18) {
    const row = starts.get(key(points[k + 6], points[k + 7], points[k + 8]));
    if (!row) continue;
    const n = row[3],
      size = 18 * (n - 1);
    if (k + size > points.length || (row[4] && k < size)) continue;
    landings(row, edge(k, n), row[4] ? edge(k - size, n) : undefined, ground, ([a, b], [c, d]) =>
      add.push(...b, ...d, ...a, ...a, ...d, ...c),
    );
  }
  const result = new Float32Array(points.length + add.length);
  result.set(points);
  result.set(add, points.length);
  return result;
}

// A refitted road can move the first vertex. Identify the span from
// its original corner and generate kerbs and coping on the final mesh.
export function approachTile(tile: Sections, cx: number, cz: number, ground: Height, source = tile.sp) {
  const { sp, sa, si, ssurface } = tile;
  if (!si) return;
  const p: number[] = [],
    a: number[] = [],
    indices: number[] = [],
    course: number[] = [];
  const base = sp.length / 4;
  let vaultStart: number | undefined;
  function vertex([x, z, y]: Point, mat: number, across = 128, width = 0, info = 0, along = 0, finish = 0) {
    p.push(Math.round((x - cx) * 16), Math.round(y * 16), Math.round((z - cz) * 16), along);
    a.push(mat, across, width, info);
    course.push(finish);
  }
  function wall(A: Point, B: Point, C: Point, D: Point, mat = 38) {
    const j = base + p.length / 4;
    for (const q of [A, B, C, D]) vertex(q, mat);
    indices.push(j, j + 1, j + 2, j, j + 2, j + 3);
  }
  // Cross section through a coping stone. Deriving its normal from the
  // width of the bed keeps successive sections joined through a curve.
  function coping(points: Edge, side: number, height: number): Edge {
    const [x, z] = points[side],
      dx = points[1][0] - points[0][0],
      dz = points[1][1] - points[0][1];
    const scale = 0.15625 / Math.hypot(dx, dz);
    return [
      [x - dx * scale, z - dz * scale, height],
      [x + dx * scale, z + dz * scale, height],
    ];
  }
  function edge(i: number): Ribbon {
    const pt = (j: number): Point => [cx + sp[4 * j] / 16, cz + sp[4 * j + 2] / 16, sp[4 * j + 1] / 16];
    return (t) => [pt(i + t * 2), pt(i + t * 2 + 1)];
  }
  for (let i = 0; i < base; i++) {
    const k = i * 4;
    if (sp[k + 3] !== 0 || sa[k + 1] !== 0) continue;
    const row = starts.get(key(cx + source[k] / 16, cz + source[k + 2] / 16, source[k + 1] / 16));
    if (!row) continue;
    const [, , , n, foot, start, end, soil] = row;
    const under = i - 8 * n;
    if (under < 0 || i + 2 * n > base || ![27, 38].includes(sa[4 * under])) continue;
    const road = edge(i),
      bed = edge(under);
    if (narrowBridge(row)) vaultStart = under;
    function strip(u: Edge, v: Edge, first: boolean, path: boolean) {
      const index = path ? under : i;
      const j = base + p.length / 4;
      for (const [t, pair] of [u, v].entries()) {
        const along = first ? (t ? 0 : -4 * start) : sp[4 * (index + 2 * n - 2) + 3] + t * 4 * end;
        for (const [side, q] of pair.entries()) {
          const off = 4 * (index + side);
          vertex(q, sa[off], sa[off + 1], sa[off + 2], sa[off + 3], along, ssurface?.[index + side]);
        }
      }
      indices.push(j + 1, j + 3, j, j, j + 3, j + 2);
      for (const side of [0, 1]) {
        const a = u[side],
          b = v[side],
          depth = path ? 1.125 : 0.25;
        wall(a, b, lower(b, depth), lower(a, depth));
      }
      if (path) {
        const [l, r] = first ? v : u;
        // Seal the ends of the underside between the old and new slabs.
        wall(l, r, lower(r, 1.125), lower(l, 1.125));
        wall(lower(u[0], 1.125), lower(u[1], 1.125), lower(v[1], 1.125), lower(v[0], 1.125));
      }
    }
    landings(row, road, bed, ground, strip);
    const crest = (j: number) => sp[(under + 2 * n + 2 * j) * 4 + 1] / 16;
    for (let j = 0; j < n - 1; j++) {
      const u = road(j),
        v = road(j + 1);
      // Close the kerb between the wearing course and lower concrete.
      for (const side of [0, 1]) {
        wall(u[side], v[side], lower(v[side], 0.1875), lower(u[side], 0.1875));
        // The narrow concrete slab sits on the towpath at culverts such as
        // Sluisstraat. Return its lower lip to the land below the slab.
        if (soil) {
          const A = lower(bed(j)[side], 0.5),
            B = lower(bed(j + 1)[side], 0.5);
          const base = ([x, z, y]: Point): Point => [x, z, Math.min(y, ground(x, z) - 0.1875)];
          wall(A, B, base(B), base(A), 21);
        }
        if (crest(j) <= bed(j)[side][2]) continue;
        const [A, B] = coping(bed(j), side, crest(j) + 0.0625),
          [C, D] = coping(bed(j + 1), side, crest(j + 1) + 0.0625);
        wall(A, B, D, C);
        for (const [q, r] of [
          [A, C],
          [B, D],
        ]) {
          const l = lower(q, 0.125),
            h = lower(r, 0.125);
          wall(q, r, h, l);
          wall(l, h, lower(h, 0.75), lower(l, 0.75), 21);
        }
      }
    }
    // The old outer wall has zero thickness and an open vertical end.
    // Return both faces into an upright on the two banks.
    for (const station of [0, n - 1]) {
      if (!(station === 0 ? start : end)) continue;
      for (const [x, z, y] of bed(station)) {
        const height = crest(station);
        if (height <= y) continue;
        const cap: Point[] = [
          [-1, -1],
          [-1, 1],
          [1, 1],
          [1, -1],
        ].map(([u, v]) => [x + u * 0.1875, z + v * 0.1875, height + 0.125]);
        for (let j = 0; j < 4; j++) {
          const a = cap[j],
            b = cap[(j + 1) % 4];
          wall(a, b, lower(b, 1.875), lower(a, 1.875));
        }
        wall(cap[0], cap[1], cap[2], cap[3]);
      }
    }
  }
  if (!p.length) return;
  tile.sp = new Int16Array(sp.length + p.length);
  tile.sp.set(sp);
  tile.sp.set(p, sp.length);
  if (vaultStart !== undefined) {
    // Keep a 12.5 cm cap under the cobbles. The stone arch in Begijnhof.glb
    // replaces the lower part of the slab on both sides and the underside.
    for (const offset of [5, 7, 9, 11, 12, 13, 14, 15]) tile.sp[4 * (vaultStart + offset) + 1] += 6;
  }
  tile.sa = new Uint8Array(sa.length + a.length);
  tile.sa.set(sa);
  tile.sa.set(a, sa.length);
  tile.ssurface = new Uint8Array(base + course.length);
  if (ssurface) tile.ssurface.set(ssurface);
  tile.ssurface.set(course, base);
  tile.si =
    base + course.length > 65535
      ? new Uint32Array(si.length + indices.length)
      : new Uint16Array(si.length + indices.length);
  tile.si.set(si);
  tile.si.set(indices, si.length);
}

// Only restore a narrow walking line along the packed approach. WalkGrid
// checks walls and street furniture separately, even on this extra ground.
const cells = new Map<number, number[][]>();
for (const path of bankPaths) {
  const extent = Math.max(0.5, path[4]) + 0.56;
  for (let i = Math.floor((path[0] - extent) / 16); i <= Math.floor((path[0] + extent) / 16); i++)
    for (let j = Math.floor((path[1] - extent) / 16); j <= Math.floor((path[1] + extent) / 16); j++) {
      const id = i * 1024 + j;
      const bin = cells.get(id);
      if (bin) bin.push(path);
      else cells.set(id, [path]);
    }
}
export function bridgePath(p: { x: number; z: number }) {
  if (dijlePavement(p.x, p.z) || hertogenPath(p.x, p.z) || sluisPavement(p) || wilselePath(p)) return true;
  const bin = cells.get(Math.floor(p.x / 16) * 1024 + Math.floor(p.z / 16));
  if (!bin) return false;
  return bin.some(([x, z, c, s, end]) => {
    const dx = p.x - x,
      dz = p.z - z;
    const d = dx * c + dz * s;
    return d >= -0.5 && d <= end && Math.abs(dx * s - dz * c) < 0.56;
  });
}
