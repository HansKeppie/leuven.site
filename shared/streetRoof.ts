import type { Sections } from './tileCodec.ts';

// Each detailed block has four ground points, four eaves and two ridge
// ends. Medium tiles have a flat cap, with four duplicated vertices.
// Work on the mesh shared by rendering, picking and flight collision.
export function fitStreetRoof(
  { p, a, info }: Sections,
  j: number,
  base: number,
  eaves: number,
  rise: number,
  rotate: boolean,
  corners = 4,
) {
  // Stepped flat roofs repeat the footprint for the wall tops and cap.
  const pitched = info && corners === 4;
  const end = j + (pitched ? 10 : 3 * corners) * 4;
  // For a ridge parallel to the street, rotate the ground and eaves
  // rings together to preserve the winding of the existing faces.
  if (pitched && rotate) {
    for (const start of [j, j + 16]) {
      for (const k of [0, 2]) {
        const last = p[start + 12 + k];
        for (let t = 12; t >= 4; t -= 4) p[start + t + k] = p[start + t - 4 + k];
        p[start + k] = last;
      }
    }
    for (const k of [0, 2]) {
      p[j + 32 + k] = Math.round((p[j + 4 + k] + p[j + 8 + k]) / 2);
      p[j + 36 + k] = Math.round((p[j + k] + p[j + 12 + k]) / 2);
    }
  }
  for (let k = j + 4 * corners; k < end; k += 4) {
    const height = pitched ? (k >= j + 32 ? eaves + rise : eaves) : eaves + rise * 0.42;
    p[k + 1] = Math.round((base + height) * 16);
    p[k + 3] = Math.round(height * 8);
  }
  if (info) {
    // The picker records bounding boxes in quarter metres with north up.
    // Some rendered rectangles extend beyond their source polygon.
    // Compare all four sides and update only the closest footprint.
    const offsets = Array.from({ length: corners }, (_, i) => i * 4);
    const xs = offsets.map((i) => p[j + i] / 4);
    const ys = offsets.map((i) => -p[j + i + 2] / 4);
    const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    let match = -1,
      best = 8 * 8;
    for (let k = 0; k < info.length; k += 7) {
      const error = box.reduce((sum, v, i) => sum + (info[k + i] - v) ** 2, 0);
      if (error < best) {
        match = k;
        best = error;
      }
    }
    if (match >= 0) info[match + 5] = Math.round((base + eaves + rise) * 4);
  }

  for (let k = j; k < end; k += 4) a[k + 2] = Math.round(eaves);
}

// Behind the high street wall the surface drops to a flat workshop.
// Split the original rectangle at that step. Keep the rear
// footprint corners and the pick bounds in their surveyed positions.
export function rearExtension(
  s: Sections,
  j: number,
  { base, ridge, rear, workshop }: { base: number; ridge: number; rear: number; workshop: number },
  length: number,
  reversed = false,
) {
  const offset = reversed ? 2 : 0;
  const next = s.p.length;
  const p = new Int16Array(next + 6 * 4),
    a = new Uint8Array(p.length);
  p.set(s.p);
  a.set(s.a);
  for (let side = 0; side < 2; side++) {
    const back = j + (side + offset) * 4,
      front = j + (3 - side - offset) * 4,
      cap = j + (reversed ? 8 + side : 9 - side) * 4;
    const foot = next + side * 4;
    p.set(p.subarray(back, back + 4), foot);
    for (const k of [0, 2]) {
      const value = (d: number) => Math.round(p[front + k] + ((p[back + k] - p[front + k]) * d) / length);
      p[cap + k] = value(ridge);
      p[back + 16 + k] = p[back + k] = value(rear);
      p[foot + 8 + k] = p[foot + k];
      p[foot + 16 + k] = p[back + k];
    }
    for (const i of [foot, foot + 8, foot + 16]) {
      a.set(a.subarray(back, back + 4), i);
      a[i + 2] = Math.round(workshop);
      if (i === foot) continue;
      p[i + 1] = (base + workshop) * 16;
      p[i + 3] = workshop * 8;
    }
  }
  const b = next / 4,
    v = j / 4 + offset;
  const extra = [
    b,
    b + 1,
    b + 2,
    b + 1,
    b + 3,
    b + 2,
    b + 1,
    v + 1,
    b + 3,
    v + 1,
    b + 5,
    b + 3,
    v,
    b,
    b + 4,
    b,
    b + 2,
    b + 4,
    b + 2,
    b + 3,
    b + 4,
    b + 3,
    b + 5,
    b + 4,
  ];
  const index = new Uint32Array(s.i.length + extra.length);
  index.set(s.i);
  index.set(extra, s.i.length);
  s.i = index;
  s.p = p;
  s.a = a;
}

type Fold = { j: number; n: number; angle: number; base: number; eaves: number; peak: number; rotate: boolean };

// Split the cap triangles of irregular footprints along their ridge.
// Keeping the existing triangulation on either side preserves indented
// courtyards, unlike fitting a rectangular roof over the bounding box.
export function foldStreetRoofs(tile: Sections, folds: Fold[]) {
  if (!folds.length) return;
  const { p, a, i } = tile;
  const obsolete = new Set<number>();
  const vertices: number[] = [],
    attributes: number[] = [],
    faces: number[] = [];
  for (const { j, n, angle, base, eaves, peak, rotate } of folds) {
    const wall = j / 4 + n,
      cap = wall + n;
    // Some original flat caps have a second, inset pitched block. It
    // starts at ground level and can poke through a clipped corner (56).
    // Remove only this building's supplementary ten-vertex shell.
    const inset = cap + n;
    if (
      p[4 * inset + 3] === 0 &&
      a[4 * inset + 1] === a[j + 1] &&
      p[4 * (inset + 3) + 3] === 0 &&
      p[4 * (inset + 4) + 3] > 0 &&
      p[4 * (inset + 9) + 3] > p[4 * (inset + 4) + 3]
    ) {
      for (let k = 0; k < 10; k++) obsolete.add(inset + k);
    }
    const c = rotate ? Math.sin(angle) : Math.cos(angle);
    const s = rotate ? Math.cos(angle) : -Math.sin(angle);
    const axis = Array.from({ length: n }, (_, k) => c * p[4 * (cap + k)] + s * p[4 * (cap + k) + 2]);
    const low = Math.min(...axis),
      high = Math.max(...axis),
      middle = (high + low) * 0.5;
    const offset = (v: number) => axis[v - cap] - middle;
    for (let k = 0; k < n; k++) {
      const height = peak - ((peak - eaves) * Math.abs(axis[k] - middle) * 2) / (high - low);
      for (const v of [wall + k, cap + k]) {
        p[v * 4 + 1] = Math.round(16 * (base + height));
        p[v * 4 + 3] = Math.round(8 * height);
      }
    }
    const cut = new Map<number, number>();
    function ridge(u: number, v: number) {
      if (u > v) [u, v] = [v, u];
      const key = (u - cap) * n + v - cap;
      const prev = cut.get(key);
      if (prev !== undefined) return prev;
      const t = offset(u) / (offset(u) - offset(v));
      const interpolate = (k: number) => Math.round(p[4 * u + k] + t * (p[4 * v + k] - p[4 * u + k]));
      const index = (p.length + vertices.length) / 4;
      vertices.push(interpolate(0), Math.round(16 * (base + peak)), interpolate(2), Math.round(8 * peak));
      attributes.push(...a.subarray(4 * u, 4 * u + 4));
      cut.set(key, index);
      return index;
    }
    for (let k = 0; k < n; k++) {
      const u = cap + k,
        v = cap + ((k + 1) % n);
      if (offset(u) * offset(v) < 0) faces.push(u - n, v - n, ridge(u, v));
    }
    for (let k = 0; k < i.length; k += 3) {
      if (i[k] < cap || i[k] >= cap + n) continue;
      const t = [i[k], i[k + 1], i[k + 2]];
      const halves: number[][] = [[], []];
      for (let q = 0; q < 3; q++) {
        const u = t[q],
          v = t[(q + 1) % 3];
        if (offset(u) <= 0) halves[0].push(u);
        if (offset(u) >= 0) halves[1].push(u);
        if (offset(u) * offset(v) < 0) for (const half of halves) half.push(ridge(u, v));
      }
      if (halves.some((h) => h.length < 3)) continue;
      i.set(halves[0].slice(0, 3), k);
      for (const [side, h] of halves.entries()) {
        for (let l = side ? 1 : 2; l + 1 < h.length; l++) faces.push(h[0], h[l], h[l + 1]);
      }
    }
  }
  tile.p = new Int16Array(p.length + vertices.length);
  tile.a = new Uint8Array(a.length + attributes.length);
  let end = 0;
  for (let k = 0; k < i.length; k += 3) {
    if (obsolete.has(i[k])) continue;
    for (let d = 0; d < 3; d++) i[end++] = i[k + d];
  }
  tile.i = new Uint32Array(end + faces.length);
  tile.p.set(p);
  tile.p.set(vertices, p.length);
  tile.a.set(a);
  tile.a.set(attributes, a.length);
  tile.i.set(i.subarray(0, end));
  tile.i.set(faces, end);
}
