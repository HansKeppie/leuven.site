/** Group opaque triangles into city blocks in the tile worker. Each record describes
 * one index range and its actual bounds, including features that cross block edges. */
export function streetBlocks(positions: Int16Array, indices: Uint16Array | Uint32Array, tileSize: number) {
  if (indices.length < 12000) return;
  const divisions = 8, count = divisions * divisions;
  const lengths = new Uint32Array(count);
  const cells = new Uint8Array(indices.length / 3);
  const cell = (sum: number) => Math.min(divisions - 1, Math.max(0,
    Math.floor((sum / 48 / tileSize + .5) * divisions)));
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 4, b = indices[i + 1] * 4, c = indices[i + 2] * 4;
    const k = cell(positions[a] + positions[b] + positions[c]) +
      divisions * cell(positions[a + 2] + positions[b + 2] + positions[c + 2]);
    cells[i / 3] = k;
    lengths[k] += 3;
  }
  if (lengths.filter(Boolean).length < 2) return;
  const cursor = new Uint32Array(count), boxes = new Int32Array(count * 8);
  let start = 0;
  lengths.forEach((length, k) => {
    cursor[k] = start;
    boxes.set([start, length, 32767, 32767, 32767, -32768, -32768, -32768], k * 8);
    start += length;
  });
  const sorted = indices.slice();
  for (let i = 0; i < indices.length; i += 3) {
    const k = cells[i / 3], box = k * 8;
    for (let j = 0; j < 3; j++) {
      const v = indices[i + j];
      sorted[cursor[k]++] = v;
      for (let axis = 0; axis < 3; axis++) {
        const value = positions[v * 4 + axis];
        boxes[box + 2 + axis] = Math.min(boxes[box + 2 + axis], value);
        boxes[box + 5 + axis] = Math.max(boxes[box + 5 + axis], value);
      }
    }
  }
  indices.set(sorted);
  return boxes;
}
