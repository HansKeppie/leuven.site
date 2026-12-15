// Check the mapped storefronts against the building tiles that the street
// renderer actually uses. Fitted gable footprints can differ from the map.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { buildingTileMargin } from '../../../shared/packedMesh.ts';
import { alma } from '../../../shared/fittedFronts.ts';
import { venues } from '../../../web/src/game/venues.ts';
const [city = 'web/public/city', path = 'cities/leuven/static/game/windows.json'] = process.argv.slice(2);
const shops = JSON.parse(readFileSync(path));
const cells = new Map();
for (const shop of shops) {
  const [, , , x, z] = shop;
  for (const u of [-buildingTileMargin, buildingTileMargin])
    for (const d of [-buildingTileMargin, buildingTileMargin]) {
      const key = Math.floor((x + u) / 1000) + '_' + Math.floor(-(z + d) / 1000);
      if (!cells.has(key)) cells.set(key, new Set());
      cells.get(key).add(shop);
    }
}
const nearby = new Map(shops.map((s) => [s, []]));
for (const [key, spans] of cells) {
  const [tx, ty] = key.split('_').map(Number);
  const path = city + '/b/' + key + '.bin.gz';
  if (!existsSync(path)) continue;
  const {
    s: { p, i },
  } = decodeTile(Uint8Array.from(gunzipSync(readFileSync(path))).buffer, true);
  const ox = tx * 1000 + 500,
    oz = -ty * 1000 - 500;
  const bins = new Map();
  for (const span of spans) {
    const [, , , x, z] = span;
    const cell = Math.floor(x / 20) * 10000 + Math.floor(z / 20);
    if (!bins.has(cell)) bins.set(cell, []);
    bins.get(cell).push(span);
  }
  for (let k = 0; k < i.length; k += 3) {
    const t = [i[k] * 4, i[k + 1] * 4, i[k + 2] * 4];
    const base = t.filter((j) => p[j + 3] < -3);
    if (base.length !== 2 || !t.some((j) => p[j + 3] > 16)) continue;
    const [a, b] = base;
    const ax = ox + p[a] / 16,
      az = oz + p[a + 2] / 16,
      bx = ox + p[b] / 16,
      bz = oz + p[b + 2] / 16;
    const edge = { ax, az, bx, bz };
    for (let gx = Math.floor((Math.min(ax, bx) - 8) / 20); gx <= Math.floor((Math.max(ax, bx) + 8) / 20); gx++)
      for (let gz = Math.floor((Math.min(az, bz) - 8) / 20); gz <= Math.floor((Math.max(az, bz) + 8) / 20); gz++) {
        const group = bins.get(gx * 10000 + gz);
        if (group) for (const shop of group) nearby.get(shop).push(edge);
      }
  }
}
function local(shop, source = shop) {
  const [, , , x, z, yaw, w] = shop,
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  const u = (a, b) => c * (a - x) - s * (b - z),
    d = (a, b) => s * (a - x) + c * (b - z);
  const edges = [];
  for (const { ax, az, bx, bz } of nearby.get(source)) {
    let a = u(ax, az),
      b = u(bx, bz),
      p = d(ax, az),
      q = d(bx, bz);
    if (a > b) {
      [a, b] = [b, a];
      [p, q] = [q, p];
    }
    if (a > w * 0.5 + 2 || b < -w * 0.5 - 2 || Math.min(p, q) > 4 || Math.max(p, q) < -3 || b - a < 0.0001) continue;
    edges.push({
      a,
      b,
      p,
      q,
      slope: (q - p) / (b - a),
      len: Math.hypot(a - b, p - q),
      intercept: p - ((q - p) / (b - a)) * a,
    });
  }
  return edges;
}
function profile(shop, source = shop) {
  const [, , , , , , w] = shop,
    edges = local(shop, source);
  let arr = [];
  for (let i = 0; i < 36; i++) {
    const u = (i / 35 - 0.5) * (w - 0.2);
    const hits = edges
      .filter((e) => u >= e.a && u <= e.b)
      .map((e) => e.intercept + u * e.slope)
      .filter((h) => h < 2.7 && h > -2.1);
    arr.push(hits.length ? Math.max(...hits) : -9);
  }
  return arr;
}
const clear = (h) => h >= -0.34 && h <= 0.314;
const round = (x, places = 2) => Number(x.toFixed(places));
let corrected = 0;
const unresolved = [];
for (const shop of shops) {
  const [name, street, type, x, z, yaw, w] = shop;
  if (venues.some((v) => Math.hypot(v.x - x, v.z - z) < 0.5)) continue;
  // The street projection misses the entrance inside the faculty court.
  if (name === 'Alma 2' && street === 'Edward Van Evenstraat') {
    if (x !== alma.x || z !== alma.z || yaw !== alma.yaw || w !== round(alma.right - alma.left)) corrected++;
    shop.splice(3, 4, alma.x, alma.z, alma.yaw, round(alma.right - alma.left));
    continue;
  }
  // The Lijnwinkel faces the square, opposite the platform side of the block.
  if (name === 'Lijnwinkel' && street === 'Martelarenplein' && yaw < 0) {
    shop.splice(3, 3, 1027.35, -212.28, 0.2516);
    corrected++;
    continue;
  }
  const old = profile(shop);
  if (old.every(clear)) continue;
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  let best;
  function offer(u, d, angle, width) {
    if (width < 2.15 || Math.abs(d) > 1.75 || Math.abs(u) > w * 0.49 || Math.abs(angle) > 0.64) return;
    const proposal = [
      name,
      street,
      type,
      round(x + c * u + s * d),
      round(z - s * u + c * d),
      round(yaw + angle, 4),
      round(width),
    ];
    if (
      shops.some((r) => r !== shop && Math.hypot(proposal[3] - r[3], proposal[4] - r[4]) < (proposal[6] + r[6]) * 0.464)
    )
      return;
    if (!profile(proposal, shop).every(clear)) return;
    const cost = Math.abs(u) + Math.abs(d) * 1.3 + Math.abs(angle) * 1.3 + (w - width) * 0.8;
    if (!best || best.cost > cost) best = { cost, proposal };
  }
  // Prefer the longest matching face. Retain the mapped frontage width
  // whenever both ends fit between the same pair of building corners.
  for (const { a, b, slope, len, intercept } of local(shop)) {
    if (len < 2.3 || b < 0 - w * 0.45 || a > w * 0.45 || Math.abs(slope) > 0.74) continue;
    const angle = -Math.atan(slope);
    for (let width = Math.min(w, len - 0.16); width > 2.14; width -= 0.29) {
      const gap = (width / 2 + 0.065) * Math.cos(angle);
      const u = Math.max(a + gap, Math.min(b - gap, 0));
      offer(u, intercept + u * slope, angle, width);
    }
  }
  // Corners and small returns can clip a sign. Trim to the continuous
  // visible interval, without moving onto the neighbouring shop's wall.
  for (let i = 0; i < old.length; ) {
    if (!clear(old[i])) {
      i++;
      continue;
    }
    const start = i;
    while (i < old.length && clear(old[i])) i++;
    const left = (start / 35 - 0.5) * (w - 0.2),
      right = ((i - 1) / 35 - 0.5) * (w - 0.2);
    offer((left + right) * 0.5, 0, 0, right - left);
  }
  // The pharmacy on the corner faces the main road.
  if (!best) {
    let corner;
    if (name === 'Verthongen' && street === 'Diestsesteenweg') corner = [2462.06, -577.5, -2.88];
    if (corner) {
      const proposal = [name, street, type, ...corner, w];
      if (profile(proposal, shop).every(clear)) best = { proposal };
    }
  }
  if (best) {
    shop.splice(3, 4, ...best.proposal.slice(3));
    corrected++;
  } else unresolved.push(name + ' · ' + street);
}
writeFileSync(path, JSON.stringify(shops) + '\n');
console.log(
  corrected,
  'windows aligned to building tiles.',
  unresolved.length,
  'locations retained mapped placement',
  unresolved.join(', '),
);
