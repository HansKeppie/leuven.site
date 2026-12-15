import type { Sections } from './tileCodec.ts';

// Packed indices refer to the end of the old vertex buffer. Keep all
// unrelated buildings in tile order without boxing the full index.
export function replaceBuildings(
  s: Sections,
  old: Uint8Array,
  positions: number[],
  attrs: number[],
  indices: number[],
) {
  const { p, a, i } = s;
  s.p = new Int16Array(p.length + positions.length);
  s.p.set(p);
  s.p.set(positions, p.length);
  s.a = new Uint8Array(s.p.length);
  s.a.set(a);
  s.a.set(attrs, a.length);
  const Index = s.p.length / 4 > 65535 ? Uint32Array : Uint16Array;
  const next = new Index(i.length + indices.length);
  let start = 0,
    size = 0;
  for (let j = 0; j < i.length; j += 3) {
    if (!old[i[j]]) continue;
    next.set(i.subarray(start, j), size);
    size += j - start;
    start = j + 3;
  }
  next.set(i.subarray(start), size);
  size += i.length - start;
  next.set(indices, size);
  s.i = next.subarray(0, size + indices.length);
}
