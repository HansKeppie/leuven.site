import type { Sections } from './tileCodec.ts';

// The distributed Leuven tile fitted a pitched roof across the entire M
// footprint. Match the connected building by its surveyed portico-side corner
// and attributes. Leave adjacent roofs, the wall base and indices untouched.
// Runs before either normals or collision geometry are derived.
export function museumRoof({ p, a }: Sections) {
  if (!p || !a) return;
  const cornerX = (310.4375 - 500) * 16,
    cornerZ = (109.4375 - 500) * 16;
  for (let j = 0; j < p.length; j += 4) {
    if (p[j] !== cornerX || p[j + 2] !== cornerZ || a[j + 3] !== 32 || p[j + 1] !== 680) continue;
    const style = a[j];
    const matches = (k: number) =>
      a[k] === style &&
      a[k + 1] === a[j + 1] &&
      a[k + 2] === a[j + 2] &&
      p[k] >= -281 * 16 &&
      p[k] <= -166 * 16 &&
      p[k + 2] >= -421 * 16 &&
      p[k + 2] <= -332 * 16;
    let start = j;
    while (start >= 4 && matches(start - 4)) start -= 4;
    for (let k = start; k < p.length && matches(k); k += 4) {
      if (a[k + 3] !== 32) continue;
      p[k + 1] = p[j + 1];
      p[k + 3] = p[j + 3];
      a[k] = 8; // pale stone finish, preserve the surveyed roof flag
    }
    return;
  }
}
