import type { Sections } from './codec.ts';

type XY = { x: number; z: number };
type SurfaceVertex = XY & { y: number };
type OverlayVertex = XY & { along: number; across: number };
type Surface = { a: SurfaceVertex; b: SurfaceVertex; c: SurfaceVertex; area: number };
const packedScale = 32767;
const bin = 500; // One 31.25 m ground cell in packed coordinates.

function side(a: XY, b: XY, p: XY) {
  return (b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x);
}

function clip(poly: OverlayVertex[], a: XY, b: XY) {
  const result: OverlayVertex[] = [];
  let prev = poly[poly.length - 1], from = side(a, b, prev);
  for (const curr of poly) {
    const to = side(a, b, curr);
    if ((from < 0) !== (to < 0)) {
      const t = from / (from - to);
      result.push({
        x: prev.x + (curr.x - prev.x) * t,
        z: prev.z + (curr.z - prev.z) * t,
        across: prev.across + (curr.across - prev.across) * t,
        along: prev.along + (curr.along - prev.along) * t,
      });
    }
    if (to >= 0) result.push(curr);
    prev = curr;
    from = to;
  }
  return result;
}

function extent(a: XY, b: XY, c: XY) {
  return {
    x0: Math.floor(Math.min(a.x, b.x, c.x) / bin),
    x1: Math.ceil(Math.max(a.x, b.x, c.x) / bin) - 1,
    z0: Math.floor(Math.min(a.z, b.z, c.z) / bin),
    z1: Math.ceil(Math.max(a.z, b.z, c.z) / bin) - 1,
  };
}

/** Split the paint and paving triangles across the exact terrain faces they cover. */
export function drapeOverlay({ bp, ba, bi, op, oa, oi, osurface }: Sections) {
  if (!bp || !op) return;
  const base = (index: number): SurfaceVertex => {
    const i = index * 4;
    return { x: bp[i], y: bp[i + 1], z: bp[i + 2] };
  };
  const terrain = new Map<number, Surface[]>();
  for (let i = 0; i < bi.length; i += 3) {
    const material = ba[bi[i] * 4];
    if (material !== 0 && material !== 20) continue; // The land top and piers, without seawalls.
    const a = base(bi[i]), b = base(bi[i + 1]), c = base(bi[i + 2]);
    const area = side(a, b, c);
    if (area === 0) continue;
    const surface = area > 0 ? { a, b, c, area } : { a, b: c, c: b, area: -area };
    const { x0, x1, z0, z1 } = extent(a, b, c);
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const key = z * 256 + x;
      const list = terrain.get(key);
      if (list) list.push(surface);
      else terrain.set(key, [surface]);
    }
  }

  const overlay = (index: number): OverlayVertex => {
    const i = index * 4;
    return { x: op[i], z: op[i + 2], along: op[i + 3], across: oa[i + 1] };
  };
  const surfaces: number[] = [];
  const checked = new Set<Surface>();
  // Keep the worker's exact bounds after the packed arrays are released.
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  const positions: number[] = [], attributes: number[] = [], indices: number[] = [];
  // Clipping duplicates corners at every terrain edge and inside each
  // road quad. Reuse identical GPU vertices, preserving the paint order
  // and keeping coincident kerbs, different finishes and lane UVs distinct.
  const cache = new Map<number, number>();
  function vertex(v: OverlayVertex, surface: Surface, o: number) {
    const { a, b, c, area } = surface;
    const x = Math.fround(v.x / packedScale), z = Math.fround(v.z / packedScale);
    const y = Math.fround((side(b, c, v) * a.y + side(c, a, v) * b.y + side(a, b, v) * c.y) / (area * packedScale));
    const across = Math.round(v.across), along = Math.fround(v.along / packedScale);
    const key = Math.round(v.x * 64) * 4194304 + Math.round(v.z * 64);
    const at = cache.get(key);
    if (at !== undefined && positions[at] === x && positions[at + 1] === y && positions[at + 2] === z &&
      positions[at + 3] === along && attributes[at] === oa[o] && attributes[at + 1] === across &&
      attributes[at + 2] === oa[o + 2] && attributes[at + 3] === oa[o + 3] &&
      (!osurface || surfaces[at / 4] === osurface[o / 4])) return at / 4;
    const start = positions.length;
    cache.set(key, start);
    positions.push(x, y, z, along);
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); z0 = Math.min(z0, z);
    x1 = Math.max(x1, x); y1 = Math.max(y1, y); z1 = Math.max(z1, z);
    attributes.push(oa[o], across, oa[o + 2], oa[o + 3]);
    if (osurface) surfaces.push(osurface[o / 4]);
    return start / 4;
  }
  for (let i = 0; i < oi.length; i += 3) {
    const p = overlay(oi[i]), q = overlay(oi[i + 1]), r = overlay(oi[i + 2]);
    const o = 4 * oi[i];
    const { x0, x1, z0, z1 } = extent(p, q, r);
    checked.clear();
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      for (const surface of terrain.get(z * 256 + x) ?? []) {
        if (checked.has(surface)) continue;
        checked.add(surface);
        const { a, b, c } = surface;
        const ab = clip([p, q, r], a, b);
        if (ab.length < 3) continue;
        const bc = clip(ab, b, c);
        if (bc.length < 3) continue;
        const poly = clip(bc, c, a);
        if (poly.length < 3) continue;
        let first = -1, prev = -1;
        for (let j = 1; j < poly.length - 1; j++) {
          if (Math.abs(side(poly[0], poly[j], poly[j + 1])) < .001) {
            prev = -1;
            continue;
          }
          if (first < 0) first = vertex(poly[0], surface, o);
          if (prev < 0) prev = vertex(poly[j], surface, o);
          const next = vertex(poly[j + 1], surface, o);
          indices.push(first, prev, next);
          prev = next;
        }
      }
    }
  }
  if (indices.length) return {
    qBounds: new Float32Array([x0, y0, z0, x1, y1, z1]),
    qp: new Float32Array(positions),
    qa: new Uint8Array(attributes),
    ...(osurface && { qsurface: Uint8Array.from(surfaces) }),
    qi: positions.length / 4 <= 65536 ? new Uint16Array(indices) : new Uint32Array(indices),
  };
}
