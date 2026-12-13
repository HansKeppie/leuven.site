import { SkeletonBuilder } from 'straight-skeleton';
import { Earcut } from 'three/src/extras/Earcut.js';
import { isolatedEaves, surveyedRoofRanges } from './surveyedEaves.ts';
import type { Sections } from './tileCodec.ts';

type Point = { x: number; z: number; y: number };
type Bounds = { x0: number; x1: number; z0: number; z1: number };
type RoofRange = {start: number; end: number; border: number};
type Height = (p: Point) => number;
type Cut = { axis: 'x' | 'z'; at: number };
type Face = {
  ring: Point[];
  height: Height;
  ridge?: Cut;
  partyWall?: Cut;
  holes?: Point[][];
  eave?: [Point, Point];
};
const units = 16; // Packed units per metre.

/** Local axes along the minimum-area rectangle around the eaves. */
function footprintFrame(ring: Point[]) {
  let bestArea = Infinity, area = 0;
  let frame: (Bounds & {u: number; v: number}) | undefined;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    area += a.x * b.z - a.z * b.x;
    const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz);
    if (!len) continue;
    const u = dx / len, v = dz / len;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const p of ring) {
      const x = p.x * u + p.z * v, z = p.z * u - p.x * v;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x);
      z0 = Math.min(z0, z); z1 = Math.max(z1, z);
    }
    const box = (x1 - x0) * (z1 - z0);
    if (box < bestArea) {
      bestArea = box;
      frame = { u, v, x0, x1, z0, z1 };
    }
  }
  const footprint = Math.abs(area) / 2;
  if (footprint < 25 || footprint > 750 || footprint < bestArea * .65) return;
  return frame;
}

function quantile(sorted: number[], fraction: number) {
  const at = (sorted.length - 1) * fraction;
  const lo = Math.floor(at);
  return sorted[lo] + (at - lo) * (sorted[Math.ceil(at)] - sorted[lo]);
}

// A cut through a re-entrant outline can produce disconnected polygons.
// Only accept splits where each half is a single ring.
function bisect(ring: Point[], {axis, at}: Cut) {
  const left: Point[] = [], right: Point[] = [];
  let previous = ring[ring.length - 1], crossings = 0;
  for (const point of ring) {
    const from = previous[axis] - at, to = point[axis] - at;
    if (from * to < 0) {
      const t = from / (from - to);
      const edge = {
        x: previous.x + t * (point.x - previous.x), z: previous.z + t * (point.z - previous.z),
        y: previous.y + t * (point.y - previous.y), [axis]: at,
      };
      left.push(edge); right.push(edge);
    }
    if ((from < 0) !== (to < 0)) crossings++;
    if (to <= 0) left.push(point);
    if (to >= 0) right.push(point);
    previous = point;
  }
  if (crossings === 2 && left.length >= 3 && right.length >= 3) return [left, right];
}

function fitVolume(samples: Point[], ring: Point[], bounds: Bounds): Face[] | undefined {
  // Select pitch from the interior. Edge pixels can include the pavement or
  // a neighbour's wall, so they only break ties between plausible profiles.
  const sorted = samples.map(p => p.y).sort((a, b) => a - b);
  const upper = quantile(sorted, .75);
  const interior = samples.filter(p => p.y >= upper - 7 && p.y <= upper + 4);
  if (interior.length < 3 || interior.length < samples.length * .6) return;
  const heights = interior.map(p => p.y).sort((a, b) => a - b);
  const min = quantile(heights, .10) - 2, max = quantile(heights, .90) + 2;
  let bestError = 3.5, best: Face | undefined;
  function consider(rise: Height, ridge?: Cut) {
    const bases = interior.map(p => p.y - rise(p)).sort((a, b) => a - b);
    const eave = quantile(bases, .5);
    const height = (p: Point) => eave + rise(p);
    if (ring.some(p => height(p) < min || height(p) > max)) return;
    if (ridge && height({...ring[0], [ridge.axis]: ridge.at}) > max) return;
    const errors = bases.map(y => Math.abs(y - eave)).sort((a, b) => a - b);
    const borderErrors = ring.map(p => Math.abs(p.y - height(p))).sort((a, b) => a - b);
    const error = quantile(errors, .75) + quantile(errors, .5) + .18 * Math.min(2, quantile(borderErrors, .5));
    if (error < bestError) {
      bestError = error;
      best = { ring, height, ridge };
    }
  }
  consider(() => 0);
  for (const axis of ['x', 'z'] as const) {
    const lo = bounds[axis === 'x' ? 'x0' : 'z0'], hi = bounds[axis === 'x' ? 'x1' : 'z1'];
    for (const pitch of [.35, .65, .95]) {
      consider(p => pitch * Math.min(p[axis] - lo, hi - p[axis]), { axis, at: (lo + hi) / 2 });
      consider(p => pitch * (p[axis] - lo));
      consider(p => -pitch * (p[axis] - lo));
    }
  }
  const face = best;
  if (!face) return;
  if (!face.ridge) return [face];
  return bisect(ring, face.ridge)?.map(part => ({...face, ring: part}));
}

/** A lower rear wing often shares a footprint with the taller street frontage.
 * Split only where both height clusters also separate along a footprint axis. */
function roofProfile(inside: Point[], ring: Point[], bounds: Bounds): Face[] | undefined {
  const sorted = inside.slice().sort((a, b) => a.y - b.y);
  const support = Math.max(3, Math.ceil(sorted.length * .2));
  let split = 0, gap = 4;
  for (let i = support; i <= sorted.length - support; i++) {
    const step = sorted[i].y - sorted[i - 1].y;
    if (step > gap) { split = i; gap = step; }
  }
  if (!split) return fitVolume(inside, ring, bounds);
  const low = sorted.slice(0, split), high = sorted.slice(split);
  for (const axis of ['x', 'z'] as const) {
    const [left, right] = low[0][axis] < high[0][axis] ? [low, high] : [high, low];
    const end = Math.max(...left.map(p => p[axis])), start = Math.min(...right.map(p => p[axis]));
    if (end >= start) continue;
    const cut = (end + start) / 2;
    const halves = bisect(ring, {axis, at: cut});
    if (!halves) continue;
    const [leftRing, rightRing] = halves;
    const l = fitVolume(left, leftRing, { ...bounds, [axis + '1']: cut });
    const r = fitVolume(right, rightRing, { ...bounds, [axis + '0']: cut });
    if (l && r) {
      // The taller volume already supplies the wall along this shared edge.
      for (const face of (left === low ? l : r)) face.partyWall = {axis, at: cut};
      return [...l, ...r];
    }
  }
  // An interleaved set of high and low samples has no reliable dividing line.
}

// The survey bake subdivides straight footprint edges every 3.2 m. Remove
// collinear samples (within tile quantization) before clipping the roof planes.
function corners(ring: Point[]) {
  const result = ring.slice();
  for (let i = result.length - 1; i >= 0 && result.length > 3; i--) {
    const a = result[(i + result.length - 1) % result.length], b = result[i], c = result[(i + 1) % result.length];
    const dx = c.x - a.x, dz = c.z - a.z, len = Math.hypot(dx, dz);
    if (len && Math.abs((b.x - a.x) * dz - (b.z - a.z) * dx) <= len / units &&
        (b.x - a.x) * (b.x - c.x) + (b.z - a.z) * (b.z - c.z) <= 0) result.splice(i, 1);
  }
  return result;
}

function packFaces(faces: Face[], u: number, v: number, base: number, bottom: number) {
  const roof: number[] = [], wall: number[] = [], roofIndices: number[] = [], wallIndices: number[] = [];
  const wallIds = new Map<string, number>();
  function vertex(point: Point, height: number, coords: number[], ids: Map<string, number>) {
    const x = Math.round((point.x * u - point.z * v) * units);
    const z = Math.round((point.x * v + point.z * u) * units);
    const y = Math.round(height * units), key = [x, y, z].join(',');
    let id = ids.get(key);
    if (id === undefined) {
      id = coords.length / 4;
      ids.set(key, id);
      coords.push(x, y, z, Math.round((height - base) * 8));
    }
    return id;
  }
  for (const {ring, holes = [], height, ridge, partyWall, eave} of faces) {
    const roofIds = new Map<string, number>(); // Keep the lighting crease at a ridge.
    const outline = [ring, ...holes];
    const points = outline.flat();
    const top = points.map(p => vertex(p, height(p), roof, roofIds));
    const holeStarts: number[] = [];
    let count = ring.length;
    for (const hole of holes) { holeStarts.push(count); count += hole.length; }
    // Earcut is counter-clockwise in x/z. Reverse it to face upwards in 3D.
    const indices = Earcut.triangulate(points.flatMap(p => [p.x, p.z]), holeStarts);
    if (!indices.length) return;
    for (let i = 0; i < indices.length; i += 3) roofIndices.push(top[indices[i]], top[indices[i + 2]], top[indices[i + 1]]);
    // Each hip facet meets exactly one exterior or courtyard wall.
    const edges = eave ? [eave] : outline.flatMap(loop => loop.map((p, i) => [p, loop[(i + 1) % loop.length]]));
    for (const [a, b] of edges) {
      if ([ridge, partyWall].some(cut => cut && a[cut.axis] === cut.at && b[cut.axis] === cut.at)) continue;
      const at = vertex(a, height(a), wall, wallIds), bt = vertex(b, height(b), wall, wallIds);
      const ab = vertex(a, bottom, wall, wallIds), bb = vertex(b, bottom, wall, wallIds);
      wallIndices.push(ab, bb, at, bb, bt, at);
    }
  }
  return {roof, wall, roofIndices, wallIndices};
}

function compactRoof(roof: Point[], perimeter: Point[], border: number, base: number, bottom: number) {
  const frame = footprintFrame(perimeter);
  if (!frame) return;
  const local = ({x, y, z}: Point) => ({x: x * frame.u + z * frame.v, y, z: z * frame.u - x * frame.v});
  const faces = roofProfile(roof.slice(border).map(local), perimeter.map(local), frame);
  if (faces) return packFaces(faces, frame.u, frame.v, base, bottom);
}

function ringArea(ring: Point[]) {
  return Math.abs(ring.reduce((area, a, i) => {
    const b = ring[(i + 1) % ring.length];
    return area + a.x * b.z - b.x * a.z;
  }, 0)) / 2;
}

/** Infer a common pitch from the rise going inwards from the eaves. */
function hipProfile(samples: Point[], rings: Point[][]) {
  const edges = rings.flatMap(ring => ring.map((a, i) => {
    const b = ring[(i + 1) % ring.length], dx = b.x - a.x, dz = b.z - a.z;
    return {a, dx, dz, span: dx * dx + dz * dz};
  }));
  const setbacks = samples.map(p => {
    let squared = Infinity;
    for (const {a, dx, dz, span} of edges) {
      if (!span) continue;
      const x = p.x - a.x, z = p.z - a.z;
      const t = Math.max(0, Math.min(1, (x * dx + z * dz) / span));
      squared = Math.min(squared, (x - t * dx) ** 2 + (z - t * dz) ** 2);
    }
    return Math.sqrt(squared);
  });
  let best = {pitch: 0, eave: 0, error: Infinity};
  for (const pitch of [0, .35, .65, .95]) {
    const levels = samples.map((p, i) => p.y - pitch * setbacks[i]).sort((a, b) => a - b);
    const eave = quantile(levels, .5);
    // Interquartile spread suppresses stray returns from neighbours and trees.
    const error = quantile(levels, .75) - quantile(levels, .25) + pitch * .20;
    if (error < best.error) best = {pitch, eave, error};
  }
  return best;
}

function hippedRoof(rings: Point[][], eave: number, pitch: number, peak: number) {
  // A straight skeleton gives every footprint edge one inclined plane. Its
  // interior bisectors are the hips, ridges and valleys, including around holes.
  const polygon = rings.map(ring => ring.map((p): [number, number] => [p.x, p.z]));
  let skeleton;
  try {
    skeleton = SkeletonBuilder.BuildFromGeoJSON([polygon]);
  } catch {
    // Quantized outlines can have touching edges or collapsed notches.
    return;
  }
  let deepest = 0;
  for (const d of skeleton.Distances.values()) deepest = Math.max(deepest, d);
  if (!(deepest > 0) || !Number.isFinite(deepest)) return;
  const slope = Math.min(pitch, (peak - eave) / deepest);
  if (slope < .12) return;
  const faces: Face[] = [];
  let coverage = 0;
  for (const {Polygon, Edge} of skeleton.Edges) {
    const ring = Array.from(Polygon, v => ({x: v.X, z: v.Y, y: eave + slope * skeleton.Distances.get(v)!}));
    if (ring.length < 3 || !ring.every(p => Number.isFinite(p.y))) return;
    coverage += ringArea(ring);
    // The survey exterior is clockwise in x/z. The skeleton orients it CCW.
    const a = {x: Edge.End.X, z: Edge.End.Y, y: eave};
    const b = {x: Edge.Begin.X, z: Edge.Begin.Y, y: eave};
    faces.push({ring, height: p => p.y, eave: [a, b]});
  }
  const footprint = ringArea(rings[0]) - rings.slice(1).reduce((sum, hole) => sum + ringArea(hole), 0);
  if (Math.abs(coverage - footprint) <= Math.max(.01, footprint * .0001)) return faces;
}

function buildingRoof(p: Int16Array, {start, end, border}: RoofRange, lengths: number[]) {
  const roof: Point[] = [];
  for (let j = start * 4; j < end * 4; j += 4) {
    roof.push({x: p[j] / units, y: p[j + 1] / units, z: p[j + 2] / units});
  }
  const rings: Point[][] = [];
  let offset = 0;
  for (const length of lengths) {
    rings.push(corners(roof.slice(offset, offset + length)));
    offset += length;
  }
  const bottomIndex = (end + border) * 4, bottom = p[bottomIndex + 1] / units;
  const base = bottom - p[bottomIndex + 3] / 8;
  const fits = (mesh: ReturnType<typeof packFaces>) =>
    mesh && mesh.roof.length <= (end - start) * 4 && mesh.wall.length <= border * 8;
  if (rings.length === 1 && border <= 100) {
    const mesh = compactRoof(roof, rings[0], border, base, bottom);
    if (fits(mesh)) return mesh;
  }
  const inside = roof.slice(border);
  const levels = inside.map(p => p.y).sort((a, b) => a - b);
  const median = quantile(levels, .5);
  if (quantile(levels, .85) - quantile(levels, .15) > .65) {
    const {pitch, eave} = hipProfile(inside, rings);
    if (pitch && eave >= base + 2) {
      const faces = hippedRoof(rings, eave, pitch, quantile(levels, .95) + 1);
      const mesh = faces && packFaces(faces, 1, 0, base, bottom);
      if (fits(mesh)) return mesh;
    }
  }
  // With no supported pitch, cover the actual outline at its median survey
  // height. This also fits the vertex budget of old tiles with sparse samples.
  return packFaces([{ring: rings[0], holes: rings.slice(1), height: () => median}], 1, 0, base, bottom);
}

/** Apply the same surface to rendered buildings, facade bakes and collision meshes. */
export function correctSurveyedRoofs(sections: Sections) {
  const p: Int16Array = sections.p, material: Uint8Array = sections.a, index: Uint16Array | Uint32Array = sections.i;
  if (!p || !material || !index) return;
  const ranges = Array.from(surveyedRoofRanges(p, material));
  if (!ranges.length) return;
  const section: Uint8Array | undefined = sections.mapDy;
  const baked = section?.length === p.length / 4 ? new Int8Array(section.buffer, section.byteOffset, section.length) : undefined;
  const isolated = isolatedEaves(p, material, index);
  delete sections.mapDy;
  const replaced = new Uint8Array(p.length / 4);
  const triangles: number[] = [];
  // Survey walls end each bottom ring with a triangle from last to first
  // to wall top. Courtyards have additional closed rings in the same range.
  const rings = new Map<number, number>();
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], top = index[i + 2];
    if (a > b && b > top && material[top * 4 + 3] === 0 && p[a * 4 + 1] === p[b * 4 + 1])
      rings.set(b, a - b + 1);
  }
  for (const range of ranges) {
    const {start, end, border} = range;
    // Prefer the bake's fit to the full 1 m DSM when the tile carries one.
    const fitted = baked?.subarray(start, end).some(offset => offset !== 0);
    const offsets = fitted ? baked : isolated;
    if (offsets) {
      for (let j = start; j < end + border; j++) {
        const dy = offsets[j];
        p[j * 4 + 1] += dy;
        p[j * 4 + 3] += Math.round(dy / 2);
      }
    }
    if (border < 3 || end - start - border < 3) continue;
    const bottom = end + border;
    const lengths: number[] = [];
    let closed = 0;
    while (closed < border && rings.has(bottom + closed)) {
      const length = rings.get(bottom + closed)!;
      lengths.push(length);
      closed += length;
    }
    if (closed !== border || lengths.some(length => length < 3)) continue;
    const mesh = buildingRoof(p, range, lengths);
    if (!mesh) continue;
    p.set(mesh.roof, start * 4);
    p.set(mesh.wall, end * 4);
    for (const j of mesh.roofIndices) triangles.push(start + j);
    for (const j of mesh.wallIndices) triangles.push(end + j);
    replaced.fill(1, start, end + 2 * border);
  }
  if (!triangles.length) return;
  for (let i = 0; i < index.length; i += 3) {
    if (!replaced[index[i]]) triangles.push(index[i], index[i + 1], index[i + 2]);
  }
  sections.i = index instanceof Uint16Array ? Uint16Array.from(triangles) : Uint32Array.from(triangles);
}
