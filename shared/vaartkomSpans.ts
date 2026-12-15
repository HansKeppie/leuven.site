import type { Sections } from './tileCodec.ts';

// The old paths in 0_0 end 13 m apart over water. Remove just these two
// short spans before the generic bridge builder can add inland approaches
// at all four ends. The through route now uses the H_Tuin boardwalk.
function oldPath(x: number, z: number) {
  return (x === 80.9375 && z === -846.3125) || (x === 83.125 && z === -867.0625);
}
export function removeGardenDecks(points: Float32Array) {
  const starts: number[] = [];
  for (let k = 0; k + 17 < points.length; k += 18) if (oldPath(points[k + 6], points[k + 7])) starts.push(k);
  if (starts.length !== 2) return points;
  const [a, b] = starts;
  const out = new Float32Array(points.length - 36);
  out.set(points.subarray(0, a));
  out.set(points.subarray(a + 18, b), a);
  out.set(points.subarray(b + 18), b - 18);
  return out;
}

export function removeGardenSpans(tile: Sections) {
  const { sp, si, sa } = tile;
  if (!si) return;
  const old = new Set<number>();
  // Each of these two-section paths has 16 slab and 4 surface vertices.
  for (let k = 16; k + 3 < sp.length / 4; k++) {
    if (sa[4 * k] !== 28 || sa[4 * k + 1] !== 0 || !oldPath(500 + sp[4 * k] / 16, -500 + sp[4 * k + 2] / 16)) continue;
    for (let i = k - 16; i < k + 4; i++) old.add(i);
  }
  if (old.size !== 40) return;
  const keep = si.filter((index: number) => !old.has(index));
  if (si.length - keep.length !== 60) return;
  tile.si = keep;
  // approachTile looks up the original packed positions without the index.
  for (const index of old) sp.fill(0, 4 * index, 4 * index + 4);
}
