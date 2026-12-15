// Meet the rendered wall quads, including the corrected roof line. The shop
// register only locates the windows and often stops well short of a party wall.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { diestWalls } from '../../../shared/diestRow.ts';
import { decodeTile, decodeHeight } from '../../../shared/tileCodec.ts';

const [city = 'web/public/city', game = 'cities/leuven/static/game'] = process.argv.slice(2);
const bytes = (p) => Uint8Array.from(gunzipSync(readFileSync(join(city, p + '.bin.gz')))).buffer;
const roads = JSON.parse(gunzipSync(readFileSync(join(game, 'streets.json.gz'))));
const shops = JSON.parse(readFileSync(join(game, 'windows.json')));
const { neighbours } = JSON.parse(readFileSync(new URL('../../../shared/kunsten.json', import.meta.url)));
const meta = JSON.parse(readFileSync(join(city, 'meta.json')));
const heights = decodeHeight(bytes('height'), meta.gw, meta.gh);
// This short stretch is omitted from the traffic graph by its 55 m
// cut-off. Retain its OSM centreline for the corner by Caroline Biss.
roads.push([
  'road',
  0,
  'Jan Stasstraat',
  [
    [472.47, -1.23],
    [441.38, 34.86],
  ],
]);
const limits = {
  'Jan Stasstraat': 8.6,
  'Vital Decosterstraat': 10.2,
  'Pierre Joseph Van Benedenstraat': 8.9,
  Lepelstraat: 7.95,
  Diestsestraat: 7.95,
  Bondgenotenlaan: 13.05,
  Brusselsestraat: 10.9,
  Tiensestraat: 8.83,
  Naamsestraat: 8.62,
  Parijsstraat: 7.71,
  'Leopold Vanderkelenstraat': 7.9,
};
const gameMap = {};
const { centralStorefronts, mechelsestraat } = JSON.parse(readFileSync(join(game, 'street-details.json')));
const segments = [];
const keys = new Set();
for (const [, , name, points] of roads) {
  if (!Object.hasOwn(limits, name)) continue;
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1],
      [a, b] = points[i];
    if (Math.hypot(x, z) > 1360) continue;
    const dist = Math.hypot(a - x, b - z);
    if (dist < 0.1) continue;
    segments.push({ name, x, z, c: (a - x) / dist, s: (b - z) / dist, dist });
    for (const east of [x - 60, x + 60, a - 60, a + 60])
      for (const south of [z - 60, z + 60, b - 60, b + 60])
        keys.add(Math.floor(east / 1000) + '_' + Math.floor(-south / 1000));
  }
}
function terrain(x, z) {
  const u = Math.round((x - meta.gx0) / meta.cell);
  const v = Math.round((-z - meta.gn0) / meta.cell);
  return heights[u + v * meta.gw] / 16;
}
const edges = [];
for (const key of keys) {
  if (!existsSync(join(city, 'b', key + '.bin.gz'))) continue;
  const [tx, ty] = key.split('_').map(Number);
  const { p, i } = decodeTile(bytes('b/' + key), true).s;
  const point = (j) => [tx * 1000 + 500 + p[j] / 16, -ty * 1000 - 500 + p[j + 2] / 16];
  for (let k = 0; k < i.length; k += 3) {
    const t = [i[k] * 4, i[k + 1] * 4, i[k + 2] * 4];
    // Two eave vertices and one buried corner, in survey winding order.
    if (!(p[t[0] + 3] < 0 && p[t[1] + 3] > 16 && p[t[2] + 3] > 16)) continue;
    const [x, z] = point(t[2]),
      [a, b] = point(t[1]);
    const y = Math.min(p[t[1] + 1], p[t[2] + 1]) / 16;
    const w = Math.hypot(a - x, b - z);
    if (w < 0.05) continue;
    edges.push({ x, z, a, b, w, y, nx: (z - b) / w, nz: (a - x) / w });
  }
}
function faces(e, X, Z) {
  let nearest = Infinity,
    street;
  for (const seg of segments) {
    const { name, x, z, c, s, dist } = seg;
    const u = Math.max(0, Math.min(dist, (X - x) * c + (Z - z) * s));
    const dx = x + c * u - X,
      dz = z + s * u - Z;
    const gap = Math.hypot(dx, dz);
    if (
      gap > limits[name] ||
      gap >= nearest ||
      gap < 2.1 ||
      dx * e.nx + dz * e.nz < 0.897 * gap ||
      Math.abs(c * e.nx + s * e.nz) > 0.47
    )
      continue;
    street = name;
    nearest = gap;
  }
  return street && { street, gap: nearest };
}
// Avoid covering separately modelled sites or dressing the station square
// and the Leuven market houses for a second time at street junctions.
function separate(name, x, z, w) {
  if (name === 'Parijsstraat' && z < 55) return true;
  if (name === 'Naamsestraat' && z < 262) return true;
  if (name === 'Brusselsestraat' && x > -52) return true;
  // Kunsten.glb fits the full elevations on both sides of the theatre.
  if (name === 'Bondgenotenlaan' && Object.values(neighbours).some(([a, b, c, d]) =>
    Math.hypot(x - (a + c) / 2, z - (b + d) / 2) < 0.1)) return true;
  if (Math.hypot(x - 304.56, z - 19) < 12.6 + w * 0.5 || (name === 'Bondgenotenlaan' && x > 966)) return true;
  if (name === 'Leopold Vanderkelenstraat' && Math.hypot(x - 291.45, z - 90.45) < 22 + w * 0.5) return true;
  if (name === 'Diestsestraat' && x < 119) return true;
  return false;
}
function blocked(X, Z, { nx, nz }, gap) {
  for (const p of edges) {
    const u = (p.x - X) * nz - (p.z - Z) * nx,
      v = (p.a - X) * nz - (p.b - Z) * nx;
    if (u * v > 0 || Math.abs(v - u) < 0.001) continue;
    const f = u / (u - v);
    const d = (p.x + (p.a - p.x) * f - X) * nx + (p.z + (p.b - p.z) * f - Z) * nz;
    if (d > 0.14 && d < gap - 0.44) return true;
  }
  return false;
}
const moods = {
  'Jan Stasstraat': ['band', 'arch', 'oriel', 'chalk'],
  'Vital Decosterstraat': ['plain', 'band', 'arc', 'arch', 'loft', 'plain', 'band'],
  'Pierre Joseph Van Benedenstraat': ['arc', 'band', 'chalk', 'loft', 'arch', 'oriel', 'band'],
  Lepelstraat: ['band', 'arc', 'plain', 'arch', 'plain', 'loft', 'plain'],
  Diestsestraat: ['band', 'arc', 'chalk', 'loft', 'arch', 'band', 'plain'],
  Bondgenotenlaan: ['oriel', 'arc', 'band', 'crown', 'chalk', 'oriel', 'plain'],
  Brusselsestraat: ['arc', 'band', 'crown', 'arc', 'loft', 'oriel', 'chalk'],
  Tiensestraat: ['plain', 'arch', 'band', 'loft', 'plain', 'arc', 'plain'],
  Naamsestraat: ['plain', 'arch', 'arc', 'chalk', 'band', 'plain', 'chalk'],
  Parijsstraat: ['plain', 'arch', 'band', 'arc', 'chalk', 'plain', 'band'],
  'Leopold Vanderkelenstraat': ['band', 'arc', 'chalk', 'crown', 'arc', 'oriel', 'band'],
};
function design(name, X, Z, w, h, near) {
  // The department store follows three separate edges along Diestsestraat.
  if (name === 'Diestsestraat' && Z < -62 && Z > -66 && X > 278.5 && X < 310.8)
    return X < 286 ? 'InnoWest' : X < 299 ? 'InnoEntrance' : 'InnoEast';
  const names = near.map((q) => q[0]);
  if (name === 'Diestsestraat') {
    if (names.includes('Veritas')) return 'crown';
    if (names.includes('Rituals')) return 'chalk';
    if (names.includes('Foot Locker') || names.includes('Orange Shop')) return 'arch';
  }
  if (name === 'Bondgenotenlaan') {
    if (names.includes('River Woods')) return 'oriel';
    if (names.includes('Albert Heijn') || names.includes('C&A')) return 'atrium';
    if (names.includes('Bellerose')) return 'arc';
    if (names.includes('Nike') || names.includes('H&M')) return 'loft';
  }
  if (w > 16 || h < 6.87) return 'loft';
  const options = moods[name];
  const type = options[Math.abs(Math.round(X * 15 + Z * 53)) % options.length];
  if ((type === 'oriel' || type === 'crown') && (w < 5.4 || h < 9.5 || w > 11.8)) return 'arc';
  return type;
}
function shopsAt(X, Z, { w, nx, nz }, margin = 0) {
  return shops.filter(
    ([, , , px, pz, a, width]) =>
      Math.abs((px - X) * nx + (pz - Z) * nz) < 0.54 + margin &&
      Math.abs((px - X) * nz - (pz - Z) * nx) < w * 0.5 + (margin ? width * 0.5 - 0.19 : 0.17) &&
      Math.sin(a) * nx + Math.cos(a) * nz > 0.9,
  );
}
// Two neighbouring tiles can contain the same building face with slightly
// different roof samples. Only the lower eave is clear along the whole run.
const fitted = new Map();
for (const edge of edges) {
  const { x, z, a, b, nx, nz, w, y } = edge;
  if (w < 1.4 || w > 45) continue;
  const X = (x + a) * 0.5,
    Z = (z + b) * 0.5;
  if (diestWalls.some((wall) => Math.hypot(wall.x - X, wall.z - Z) < 0.02)) continue;
  // Rounded corner south of Diestsestraat and the splayed ends of
  // Jan Stasstraat across the cycle link. Their normals turn away from
  // both street axes. Keep all four small facets of the radius together.
  const bend = X > 326.5 && X < 332.5 && Z > -57.2 && Z < -53.5 && nx > 0 && nz < 0;
  if (!bend && w < 2.33) continue;
  const bevel =
    (Math.hypot(X - 463.47, Z + 1.59) < 0.2 && nx > 0) || (Math.hypot(X - 479.28, Z + 1.25) < 0.2 && nx < 0);
  const route = bend
    ? { street: 'Diestsestraat', gap: 5 }
    : bevel
      ? { street: 'Jan Stasstraat', gap: 5 }
      : faces(edge, X, Z);
  // A registered storefront can be on a setback or on a sharp bend that
  // is a poor match to the simplified road centreline.
  const near = route || Math.hypot(X, Z) < 1375 ? shopsAt(X, Z, edge) : [];
  const street = near.find((q) => Object.hasOwn(limits, q[1]))?.[1] ?? route?.street;
  if (!street || separate(street, X, Z, w)) continue;
  // Keep the large civic and university blocks separate.
  if (w > 39 && street !== 'Vital Decosterstraat') continue;
  const h = y - terrain(X + nx, Z + nz);
  if (h < 6.12 || h > 22.5 || (!near.length && blocked(X, Z, edge, route.gap))) continue;
  const style = bend ? 'curve' : bevel ? 'band' : design(street, X, Z, w, h, near);
  // Leave ground level to the fitted window, corridor joinery, or known
  // hand-modelled venue. Give otherwise bare brick frontages a street door.
  const open =
    !style.startsWith('Inno') &&
    !['Tiensestraat', 'Bondgenotenlaan', 'Parijsstraat'].includes(street) &&
    !shopsAt(X, Z, edge, 0.96).length &&
    !centralStorefronts.some((v) => Math.hypot(v.x - X, v.z - Z) < (w + v.width) * 0.5 + 1) &&
    !mechelsestraat.shops.some((v) => Math.hypot(v.x - X, v.z - Z) < w * 0.5 + 9);
  const row = [X, Z, +Math.atan2(nx, nz).toFixed(5), +w.toFixed(3), y, style, +open];
  const id = [x, z, a, b].join(',');
  const previous = fitted.get(id);
  if (previous) previous[4] = Math.min(previous[4], y);
  else {
    fitted.set(id, row);
    (gameMap[street] ??= []).push(row);
  }
}
// The return on the alley has no street centreline. Keep both ends
// of the continuous 56–62 row even when a shop has no window record.
for (const { x, z, yaw, width, eave, name } of diestWalls) {
  const street = name === 'Vital24' ? 'Vital Decosterstraat' : 'Diestsestraat';
  gameMap[street].push([x, z, +yaw.toFixed(5), +width.toFixed(3), eave, name, 0]);
}
for (const [street, list] of Object.entries(gameMap)) {
  list.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const stores = shops.filter((q) => q[1] === street);
  const covered = stores.filter(([, , , px, pz]) =>
    list.some(
      ([x, z, a, w]) =>
        Math.abs((px - x) * Math.sin(a) + (pz - z) * Math.cos(a)) < 0.42 && Math.hypot(px - x, pz - z) < w / 2 + 0.1,
    ),
  );
  console.log(
    street,
    list.length,
    Math.round(list.reduce((s, q) => s + q[3], 0)) + ' m',
    covered.length + '/' + stores.length,
  );
}
writeFileSync(join(game, 'winkelstraten.json'), JSON.stringify(gameMap) + '\n');
