import type { Vector3, Vector4 } from 'three';

// Each axis has 16 slabs. One bit per light per slab lets a fragment
// intersect the three lists without uploading a three-dimensional texture.
// The two outside slabs extend to infinity, including on steep streets.
const radius = 10.822; // sqrt(117) plus room for float rounding at a cell edge
const cell = (n: number) => Math.min(15, Math.max(0, Math.floor(n)));

export function lampCells(
  planes: Int32Array,
  origin: Vector3,
  eye: Vector3,
  lamps: readonly Vector4[],
  count: number,
) {
  origin.set(Math.floor(eye.x / 8) * 8 - 64, Math.floor(eye.y / 2) * 2 - 16, Math.floor(eye.z / 8) * 8 - 64);
  planes.fill(0);
  for (let i = 0; i < count; i++) {
    const lamp = lamps[i],
      bit = 1 << i;
    const x = lamp.x - origin.x,
      y = lamp.y - origin.y,
      z = lamp.z - origin.z;
    const right = cell((x + radius) / 8),
      top = cell((y + 0.005) / 2),
      back = cell((z + radius) / 8);
    // The cone points down. A road lamp below the bridge cannot light its deck.
    for (let a = cell((x - radius) / 8); a <= right; a++) planes[3 * a] |= bit;
    for (let a = cell((y - radius) / 2); a <= top; a++) planes[3 * a + 1] |= bit;
    for (let a = cell((z - radius) / 8); a <= back; a++) planes[3 * a + 2] |= bit;
  }
}
