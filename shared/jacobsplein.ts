import shell from './sintJacob.json' with { type: 'json' };
import { replaceBuildings } from './replaceBuildings.ts';
import { SurfaceTriangles } from './streetGround.ts';
import type { Sections } from './tileCodec.ts';

const { x, y, z, yaw } = shell;
export const jacob = { x, y, z, yaw };
const c = Math.cos(yaw),
  sn = Math.sin(yaw);
function point(u: number, d: number) {
  return { x: x + c * u + sn * d, z: z - sn * u + c * d };
}
const surfaces = new SurfaceTriangles(
  Float32Array.from(
    shell.faces.flatMap(([a, b, c]) =>
      [a, b, c].flatMap((k) => {
        const [u, h, d] = shell.vertices[k],
          p = point(u / 100, d / 100);
        return [p.x, p.z, y + h / 100];
      }),
    ),
  ),
);
const tower = point(-30.46, 0);
export function jacobRoof(px: number, pz: number) {
  if (Math.abs(x - px) > 38 || Math.abs(z - pz) > 32) return -Infinity;
  if (Math.hypot(px - tower.x, pz - tower.z) < 0.56) return y + 43.48;
  return surfaces.elevation(px, pz) ?? -Infinity;
}

// Replace the one survey object in all three views. The near mesh has
// separate roof vertices, while the two coarser tiles share the eaves.
export function jacobShell(s: Sections, cx = -500, cz = -500) {
  const { p, a, i, info } = s;
  if (!p || !a || !i) return;
  const old = new Uint8Array(p.length / 4);
  let count = 0;
  for (let j = 0; j < p.length; j += 4) {
    if (a[j] !== 3 || a[j + 1] !== 191 || a[j + 2] !== (info ? 34 : 22)) continue;
    const px = cx + p[j] / 16,
      pz = cz + p[j + 2] / 16;
    if (px < -690 || px > -627 || pz < -107 || pz > -55) continue;
    old[j / 4] = 1;
    count++;
  }
  if (count !== (info ? 418 : 39)) return;
  const indices: number[] = [],
    positions: number[] = [],
    attrs: number[] = [];
  // Inset the packed geometry under the detailed stonework. Keep the
  // centre of the octagonal spire fixed all the way up to the finial.
  for (const [a, b, c, roof] of shell.faces) {
    for (const k of [a, b, c]) {
      const [u, h, d] = shell.vertices[k];
      const anchor = u < -2600 ? -30.46 : u > 750 ? 15.5 : u < -475 ? -11 : 1.39;
      const q = point(anchor + (u / 100 - anchor) * 0.986, d * 0.00984);
      const above = h / 100 - 0.18;
      indices.push((p.length + positions.length) / 4);
      positions.push(
        Math.round(16 * (q.x - cx)),
        Math.round(16 * (y + above)),
        Math.round(16 * (q.z - cz)),
        Math.round(8 * above),
      );
      attrs.push(3, 191, 34, roof ? 32 : 0);
    }
  }
  replaceBuildings(s, old, positions, attrs, indices);
  if (info)
    for (let j = 0; j < info.length; j += 7) {
      if (info[j] === -758 && info[j + 1] === -1777 && info[j + 2] === -512 && info[j + 3] === -1573)
        info[j + 5] = Math.round(4 * (y + 43.48));
    }
}
