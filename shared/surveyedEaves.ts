/** Survey meshes store roof vertices first, then duplicate the eaves for the wall tops. */
export function* surveyedRoofRanges(p: Int16Array, material: Uint8Array) {
  const count = p.length / 4;
  for (let i = 0; i < count;) {
    if (material[i * 4 + 3] !== 32) { i++; continue; }
    const start = i;
    while (i < count && material[i * 4 + 3] === 32) i++;
    const end = i;
    let border = 0;
    while (start + border < end && end + border < count) {
      const a = (start + border) * 4, b = (end + border) * 4;
      if (material[b + 3] !== 0 || p[a] !== p[b] || p[a + 1] !== p[b + 1] || p[a + 2] !== p[b + 2]) break;
      border++;
    }
    yield {start, end, border};
  }
}

interface Eave {
  wall: number;
  offset: number;
  left: boolean;
  right: boolean;
  interior: boolean;
  supported: boolean;
}

// Inputs are in sixteenths of a metre. Check four surrounding samples on the
// same straight, steadily sloping edge before treating the middle one as noise.
function isolatedOffset(p: Int16Array, vertex: number) {
  const first = (vertex - 2) * 4, last = (vertex + 2) * 4;
  const dx = p[last] - p[first], dz = p[last + 2] - p[first + 2];
  const span = dx * dx + dz * dz;
  if (span < 16 * 16 || span > (16 * 14) ** 2) return 0;
  let prev = 0, offset = 0;
  for (let i = first + 4; i < last; i += 4) {
    const x = p[i] - p[first], z = p[i + 2] - p[first + 2];
    const t = (x * dx + z * dz) / span;
    if (t <= prev || t >= 1 || (x * dz - z * dx) ** 2 > 4 * span) return 0;
    prev = t;
    const residual = Math.round(p[first + 1] + t * (p[last + 1] - p[first + 1]) - p[i + 1]);
    if (i === vertex * 4) offset = residual;
    else if (Math.abs(residual) > 5) return 0;
  }
  return Math.abs(offset) >= 24 && Math.abs(offset) <= 127 ? offset : 0;
}

/** Repair a solitary excursion only when the adjacent wall and roof triangles
 * agree that nothing supports it. The wall top follows the roof eave. */
export function isolatedEaves(p: Int16Array, material: Uint8Array, index: Uint16Array | Uint32Array) {
  const candidates = new Map<number, Eave>(), walls = new Map<number, Eave>();
  for (const {start, end, border} of surveyedRoofRanges(p, material)) {
    for (let j = 2; j < border - 2; j++) {
      const offset = isolatedOffset(p, start + j);
      if (!offset) continue;
      const wall = end + j;
      const eave = { wall, offset, left: false, right: false, interior: false, supported: false };
      candidates.set(start + j, eave);
      walls.set(wall, eave);
    }
  }
  if (!candidates.size) return;
  for (let i = 0; i < index.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const vertex = index[i + j], a = index[i + (j + 1) % 3], b = index[i + (j + 2) % 3];
      const wall = walls.get(vertex);
      if (wall) {
        wall.left ||= a === vertex - 1 || b === vertex - 1;
        wall.right ||= a === vertex + 1 || b === vertex + 1;
      }
      const eave = candidates.get(vertex);
      if (!eave || eave.supported) continue;
      const base = p[vertex * 4 + 1] + eave.offset;
      for (const neighbor of [a, b]) {
        // A connected off-edge sample that follows the peak indicates a gable,
        // dormer, or other roof feature. Keep the original silhouette there.
        const l = (vertex - 1) * 4, r = (vertex + 1) * 4, v = neighbor * 4;
        const dx = p[r] - p[l], dz = p[r + 2] - p[l + 2];
        const cross = (p[v] - p[l]) * dz - (p[v + 2] - p[l + 2]) * dx;
        if (cross * cross <= 4 * (dx * dx + dz * dz)) continue;
        eave.interior = true;
        if ((base - p[v + 1]) / eave.offset > .5) eave.supported = true;
      }
    }
  }
  const offsets = new Int8Array(p.length / 4);
  for (const [vertex, eave] of candidates) {
    if (eave.left && eave.right && eave.interior && !eave.supported) {
      offsets[vertex] = offsets[eave.wall] = eave.offset;
    }
  }
  return offsets;
}
