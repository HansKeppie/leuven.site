import type { Fixture } from './game.ts';
import type { Site } from './livingCity.ts';
import type { Sections } from './tileCodec.ts';

// v runs from Tervuursevest under the overhead corridor towards the track.
// The top and both ends of the passage are measured on the near building tile.
export const driveAngle = Math.acos(0.685);
const c = Math.cos(driveAngle),
  s = Math.sin(driveAngle);
export const campusPoint = (u: number, v: number) => ({ x: -516 + u * c - v * s, z: 1120 + u * s + v * c });
export function campusLocal(x: number, z: number) {
  return { u: (x + 516) * c + (z - 1120) * s, v: -(x + 516) * s + (z - 1120) * c };
}
export const passage = { left: -10.5, right: 3.13, start: 66.4, end: 82.2, ceiling: 27.375 };

// The baked Tervuursevest crossing ends over the water. Move its three
// cross-sections together in the visible tile (packed xyz) and in the
// walking triangles (xzy). Feather the ends into the surveyed path grades.
export function campusBridge(x: number, z: number) {
  // The next two crossings have a curb of about 65 cm on each bank.
  // Lower whole sections (including the parallel footway and concrete
  // underside) in packed sixteenths, keeping a shallow arch over the water.
  if (x > -480 && x < -452 && z > 1118 && z < 1141) {
    const along = 0.824 * (x + 477.375) + 0.567 * (z - 1123.1875);
    const i = Math.round(along / 6.39);
    if (i >= 0 && i < 5 && Math.abs(along - 6.39 * i) < 0.6) return [0, -[10, 7, 6, 7, 10][i], 0];
  }
  if (x > -438 && x < -427 && z > 1177 && z < 1194) {
    const along = -0.362 * (x + 429.625) + 0.932 * (z - 1178.625);
    const i = Math.round(along / 7.2);
    if (i >= 0 && i < 3 && Math.abs(along - 7.2 * i) < 0.3) return [0, -[10, 8, 11][i], 0];
  }
  if (x < -512 || x > -498 || z < 1105.5 || z > 1116.5) return;
  const { u, v } = campusLocal(x, z);
  if (Math.abs(u + 0.06 + (v + 7.25) * 0.164) > 1.7) return;
  if (Math.abs(v + 21.25) < 0.35) return [87, -8, -59];
  if (Math.abs(v + 14.25) < 0.35) return [0, -9, 0];
  if (Math.abs(v + 7.25) < 0.35) return [0, -10, 0];
}
export function campusBridgeTile({ sp, sa }: Sections) {
  if (!sp || !sa) return;
  for (let j = 0; j < sp.length; j += 4) {
    if (sa[j] !== 38 && sa[j] !== 28 && sa[j] !== 29) continue;
    const shift = campusBridge(-500 + sp[j] / 16, 1500 + sp[j + 2] / 16);
    if (shift) for (let k = 0; k < 3; k++) sp[j + k] += shift[k];
  }
}

// The baked shell has four consecutive wall feet ABCD enclosing the
// projection. Raise only those three walls and close the new reveals.
// The adjoining ground floor and the roof share no modified vertices.
export function gymnasiumPassage(sections: Sections) {
  const { p, a, i } = sections as { p: Int16Array; a: Uint8Array; i: Uint16Array | Uint32Array };
  if (!p || !a || !i) return;
  const point = (k: number) => campusLocal(-500 + p[k * 4] / 16, 1500 + p[k * 4 + 2] / 16);
  const corners = [
    [-31.78, 82.24],
    [3.15, 82.14],
    [3.1, 66.31],
    [-16.08, 66.55],
  ];
  let first = -1;
  for (let k = 0; k + 3 < p.length / 4; k++) {
    if (p[k * 4 + 1] !== 299 || a[k * 4 + 1] !== 167) continue;
    if (
      corners.every(([u, v], j) => {
        const q = point(k + j);
        return Math.hypot(u - q.u, v - q.v) < 0.1 && p[(k + j) * 4 + 1] === 299;
      })
    ) {
      first = k;
      break;
    }
  }
  if (first < 0) return;
  const positions = new Int16Array(p.length + 8 * 4),
    attrs = new Uint8Array(a.length + 8 * 4);
  positions.set(p);
  attrs.set(a);
  let next = p.length / 4;
  function vertex(k: number, raised: boolean, cut = false) {
    const j = next++;
    positions.set(p.subarray(k * 4, k * 4 + 4), j * 4);
    attrs.set(a.subarray(k * 4, k * 4 + 4), j * 4);
    if (raised) {
      positions[j * 4 + 1] = passage.ceiling * 16;
      positions[j * 4 + 3] += Math.round((passage.ceiling - p[k * 4 + 1] / 16) * 8);
    }
    if (cut) {
      const q = campusPoint(passage.left, point(k).v);
      positions[j * 4] = Math.round((q.x + 500) * 16);
      positions[j * 4 + 2] = Math.round((q.z - 1500) * 16);
    }
    return j;
  }
  const last = first + 3;
  const high = corners.map((_, j) => vertex(first + j, true));
  const indices = Array.from(i);
  let faces = 0;
  for (let j = 0; j + 5 < i.length; j += 3) {
    const base = i[j];
    if (base < first || base >= last || i[j + 1] !== base + 1 || i[j + 3] !== base + 1 || i[j + 2] !== i[j + 5])
      continue;
    indices[j] = high[base - first];
    indices[j + 1] = indices[j + 3] = high[base - first + 1];
    faces++;
  }
  if (faces !== 3) return;
  const e = vertex(first, false, true),
    f = vertex(last, false, true),
    E = vertex(first, true, true),
    F = vertex(last, true, true);
  const quad = (a: number, b: number, c: number, d: number) => indices.push(a, b, d, b, c, d);
  quad(first, e, E, high[0]);
  quad(f, last, high[3], F);
  quad(e, f, F, E);
  quad(E, high[1], high[2], F);
  sections.p = positions;
  sections.a = attrs;
  sections.i = next > 65535 ? Uint32Array.from(indices) : Uint16Array.from(indices);
}

const faceRoad = Math.PI - driveAngle;
export const campusDetails = [
  { name: 'Sportcentrum', u: 6.7, v: -26, rotation: faceRoad },
  { name: 'Wegwijzer', u: 3.3, v: 54, rotation: faceRoad },
  { name: 'Gymnasium', u: -13.46, v: 47.1, rotation: Math.PI / 2 - driveAngle, y: 22.76 },
  { name: 'Verbindingsgang', u: -6.45, v: 66.23, rotation: faceRoad, y: passage.ceiling },
  { name: 'Topsporthal', u: -8.48, v: 95.34, rotation: faceRoad, y: 22.77 },
].map((site) => ({ ...site, ...campusPoint(site.u, site.v) }));

export const campusBikes: Site[] = [];
for (const v of [32, 34.2, 36.4, 38.6, 56.5, 58.7, 60.9, 63.1, 111, 113.2, 115.4, 117.6]) {
  const p = campusPoint(v < 90 ? 5.8 : 5.1, v);
  campusBikes.push(['rack', p.x, p.z, Math.PI / 2 - driveAngle, Math.round(v * 719)]);
}

export function campusFixtures() {
  const obstacles: Fixture[] = [];
  function post(u: number, v: number, radius: number, top: number) {
    obstacles.push({ ...campusPoint(u, v), radius, parts: [{ radius, bottom: 0, top }] });
  }
  for (const sign of campusDetails.slice(0, 2)) post(sign.u, sign.v, 0.53, 2.7);
  for (const u of [-6.6, 2.52]) for (const v of [67, 74.2, 81.4]) post(u, v, 0.21, 4.55);
  for (let v = 28.8; v < 66; v += 0.85) post(-13.84, v, 0.49, 8.48);
  for (let v = 41.8; v <= 52.5; v += 0.7) post(-11.82, v, 1.52, 1.36);
  for (let u = -13.3; u < -3.1; u += 0.8) post(u, 95.62, 0.55, 10);
  return obstacles;
}

// The base data extrudes the three-storey sports hall to 30 m. Recognise
// its exact material and corners on the three packed building meshes.
export function campusShell({ p, a, info }: Sections, cx: number, cz: number) {
  if (!p || !a) return;
  for (let j = 0; j < p.length; j += 4) {
    const hall = a[j] === 7 && a[j + 1] === 227 && a[j + 2] === 30;
    const gym = a[j] === 9 && a[j + 1] === 167 && a[j + 2] === 10;
    if (!hall && !gym) continue;
    const { u, v } = campusLocal(cx + p[j] / 16, cz + p[j + 2] / 16);
    if (hall && u >= -81 && u <= -2.8 && v > 95 && v < 154) {
      if (p[j + 1] === 843) {
        p[j + 1] = 555;
        p[j + 3] = 12 * 8;
      }
      a[j] = 1;
      a[j + 2] = 12;
    } else if (gym && u >= -80 && u <= 4 && v > 26 && v < 105) a[j] = 1;
  }
  if (info)
    for (let j = 0; j < info.length; j += 7) {
      if (
        info[j] === -729 &&
        info[j + 1] === 1124 &&
        info[j + 2] === -351 &&
        info[j + 3] === 1459 &&
        info[j + 5] === 211
      )
        info[j + 5] = 139;
    }
}

export function onCampusDrive(x: number, z: number) {
  if (Math.abs(x + 565) > 62 || Math.abs(z - 1167) > 66) return false;
  const { u, v } = campusLocal(x, z);
  return v > 18 && v < 138 && u > -17 && u < 8;
}
