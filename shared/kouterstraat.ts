import type { Sections } from './tileCodec.ts';

// Kouterstraat 31 and 33, Herent. A half-open pair: 33 is the southern
// half with the open gable, 31 joins it on the north. GRB GBG footprints
// 10070952 (33) and 10071226 (31), retrieved 17 December 2026.
//
// Work in one frame for the pair. The origin is the middle of the street
// front at ground level. u runs along the front towards 31 (north), d
// points out to Kouterstraat (east). Facing the pair from the street, 33
// is on the left (u < 0) and 31 on the right.
export const kouter = {
  x: -2281.115,
  z: -2343.65,
  yaw: Math.atan2(0.9992, 0.0397),
  base: 37.4,
  // The open south gable of 33 and the north gable of 31.
  south: -7.92,
  north: 7.95,
  // The two-storey block. A single-storey extension runs to the rear
  // line. Number 33's extension steps 0.4 m in from its gable.
  main: 12.2,
  rear: 15.12,
  extension: -7.52,
  eaves: 6.0,
  ridge: 10.3,
};

const c = Math.cos(kouter.yaw),
  s = Math.sin(kouter.yaw);
export function kouterPoint(u: number, d: number) {
  return { x: kouter.x + c * u + s * d, z: kouter.z - s * u + c * d };
}
export function kouterLocal(x: number, z: number) {
  const dx = x - kouter.x,
    dz = z - kouter.z;
  return { u: c * dx - s * dz, d: s * dx + c * dz };
}
function inside(x: number, z: number, margin: number) {
  const { u, d } = kouterLocal(x, z);
  return u > kouter.south - margin && u < kouter.north + margin && d < margin && d > -kouter.rear - margin;
}

// The baked survey extrudes both halves as plain blocks. Sink their
// vertices into the ground so the fitted pair replaces them, and drop
// the pick height of their near-layer boxes to the ground.
export function kouterShell({ p, info }: Sections, cx: number, cz: number) {
  if (!p || Math.abs(cx - kouter.x) > 600 || Math.abs(cz - kouter.z) > 600) return;
  const sunk = Math.round((kouter.base - 0.6) * 16);
  for (let j = 0; j < p.length; j += 4)
    if (inside(cx + p[j] / 16, cz + p[j + 2] / 16, 0.25)) p[j + 1] = Math.min(p[j + 1], sunk);
  if (info)
    for (let j = 0; j < info.length; j += 7) {
      // Boxes are in quarter metres from the tile centre, north positive.
      const x = cx + (info[j] + info[j + 2]) / 8,
        z = cz - (info[j + 1] + info[j + 3]) / 8;
      if (inside(x, z, 0.5)) info[j + 5] = info[j + 4];
    }
}
