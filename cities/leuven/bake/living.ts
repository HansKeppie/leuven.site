import { district } from '../../../shared/livingCity.ts';
import { groundDetails, readStreetWater } from './streetWater.ts';
import { walls } from './livingWalls.ts';
import type { Detail, DetailKind } from '../../../shared/livingCity.ts';
/** CITY=leuven node --import tsx cities/leuven/bake/living.ts <tiles/city> <roads.json> */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readStreetLayouts } from '../../../server/src/game/streetFixtures.ts';
import { readWalkGrid } from '../../../server/src/game/walkGrid.ts';
import { streetFixtures, storefrontPoint } from '../../../shared/streetDetails.ts';
import { marketFixtures } from '../../../shared/marketTerraces.ts';
import {
  dimensions,
  footprints,
  livingFile,
  Neighbourhood,
  seedFor,
  type Site,
  type Furniture,
} from '../../../shared/livingCity.ts';

type XY = [number, number];
type Road = [number, string, string, string, XY[]];
const [tiles, source] = process.argv.slice(2);
const root = 'cities/leuven/static';
const { details, terraces } = readStreetLayouts(root);
const mapped = [...streetFixtures(details), ...marketFixtures(terraces)];
const nav = readWalkGrid(join(tiles, 'game-nav.json'), mapped);
const { roads, reserve, water }: { water: XY[][]; roads: Road[]; reserve: [number, number, string][] } = JSON.parse(
  readFileSync(source, 'utf8'),
);
const occupied = new Neighbourhood<[number, number, number]>();
function block(x: number, z: number, r: number) {
  occupied.add(x, z, [x, z, r]);
}
for (const { x, z, radius } of mapped) block(x, z, radius + 0.4);
for (const [x, z, r] of details!.shrubs) block(x, z, r);
for (const [kind, x, z] of JSON.parse(readFileSync(join(tiles, 'street-props.json'), 'utf8')))
  block(x, z, kind === 'bike' ? 1.5 : 0.6);
for (const { x, z } of details!.stops) block(x, z, 4);
for (const shelter of details!.shelters) for (const [x, z] of shelter.outline) block(x, z, 1.5);
for (const shop of details!.centralStorefronts ?? []) {
  for (const span of [shop, shop.corner])
    if (span)
      for (let i = -span.width / 2; i <= span.width / 2; i++) {
        const p = storefrontPoint(span, i, 1);
        block(p.x, p.z, 1.65 + (shop.terrace?.depth ?? 0));
      }
}
for (const [x, z, k] of reserve)
  block(x, z, k === 'bus_stop' ? 5 : k === 'crossing' || k === 'traffic_signals' ? 4 : k === 'door' ? 2 : 1.15);
const protectedAreas = [
  [0, 0, 65],
  [42, 72, 37],
  [128, 56, 22],
];
const junctions = new Map<string, number>();
for (const [, , , , path] of roads) for (const p of path) junctions.set(p.join(), (junctions.get(p.join()) ?? 0) + 1);
for (const [key, n] of junctions)
  if (n > 1) {
    const [x, z] = key.split(',').map(Number);
    block(x, z, 4.5);
  }
const sites: Site[] = [];
const round = (x: number) => Math.round(x * 100) / 100;
function place(kind: Furniture, x: number, z: number, yaw: number, seed: number) {
  if (protectedAreas.some(([a, b, r]) => Math.hypot(a - x, b - z) < r)) return;
  const site: Site = [kind, round(x), round(z), Math.round(yaw * 1000) / 1000, seed];
  const [w, d] = dimensions[kind];
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  // Sample the whole footprint and a continuous bypass behind the curb strip.
  for (let i = 0; i <= Math.ceil((w + 1) * 4); i++) {
    const u = (w + 1) * (i / Math.ceil((w + 1) * 4) - 0.5);
    for (let v = -d / 2 - 1.25; v <= d / 2 + 0.1; v += 0.25) {
      const px = x + c * u + s * v,
        pz = z - s * u + c * v;
      if (!nav.positionOpen({ x: px, z: pz })) return;
      for (const [a, b, r] of occupied.near(px, pz, 6)) if ((a - px) ** 2 + (b - pz) ** 2 < (r + 0.32) ** 2) return;
    }
  }
  sites.push(site);
  for (const f of footprints(site)) block(f.x, f.z, f.radius + 0.65);
}
const detailsOut: Detail[] = [];
function detail(kind: DetailKind, x: number, z: number, yaw: number, seed: number) {
  detailsOut.push([kind, round(x), round(z), Math.round(yaw * 1000) / 1000, seed]);
}
const edges = new Neighbourhood<[number, number, number, number]>();
const points = new Neighbourhood<[number, number, string]>();
for (const [x, z, k] of reserve) points.add(x, z, [x, z, k]);
function nearby(x: number, z: number, r: number, kinds: string[]) {
  for (const [a, b, k] of points.near(x, z, r)) if (kinds.includes(k) && Math.hypot(x - a, z - b) < r) return true;
  return false;
}
const defaultPool: Furniture[] = [
  'bike',
  'planter',
  'seat',
  'cabinet',
  'litterBin',
  'post',
  'meter',
  'hydrant',
  'sign',
  'bike',
];
const housing: Furniture[] = [
  'wheelie',
  'bike',
  'car',
  'car',
  'car',
  'wheelie',
  'cabinet',
  'planter',
  'post',
  'car',
  'meter',
];
const shops: Furniture[] = ['bike', 'menu', 'crates', 'seat', 'table', 'litterBin', 'cargo', 'van', 'menu'];
const students: Furniture[] = ['bike', 'rack', 'bike', 'cargo', 'rack', 'bike', 'fallen', 'post', 'bike'];
for (const [id, name, kind, oneway, path] of roads) {
  if (!name || kind === 'footway' || kind === 'cycleway') continue;
  const pedestrian = kind === 'pedestrian',
    local = kind === 'residential' || kind === 'living_street';
  for (let j = 1; j < path.length; j++) {
    const [a, b] = path[j - 1],
      dx = path[j][0] - a,
      dz = path[j][1] - b,
      length = Math.hypot(dx, dz);
    for (let t = 0; t < length; t += 3) {
      const x = a + (dx * t) / length,
        z = b + (dz * t) / length;
      edges.add(x, z, [x, z, Math.atan2(-dz, dx), id]);
    }
    for (const side of [-1, 1]) {
      const curb =
        name === 'Bondgenotenlaan'
          ? side === 1
            ? 6.8
            : 4.45
          : pedestrian
            ? 3.4
            : local
              ? oneway === 'yes'
                ? 3.3
                : 3.9
              : 5;
      const yaw = Math.atan2(-dz * side, dx * side),
        sx = Math.sin(yaw),
        sz = Math.cos(yaw);
      for (let t = 2 + (seedFor(id, j * side) % 4); t < length - 1; t += 7) {
        const seed = seedFor(id, side * (j * 997 + t));
        const x = a + (dx * t) / length,
          z = b + (dz * t) / length;
        if (!nav.positionOpen({ x, z })) continue;
        if (nav.positionOpen({ x: x - sx * (curb - 0.25), z: z - sz * (curb - 0.25) }))
          detail('paving', x - sx * (curb - 0.25), z - sz * (curb - 0.25), yaw, seed);
        if (local && seed % 257 === 0 && side === 1) detail('bump', x, z, yaw, seed);
        const area = district(x, z);
        if (seed > 34500 && area !== 'station' && area !== 'oude' && area !== 'bond') continue;
        const cafe = nearby(x, z, 17, ['pub', 'restaurant', 'cafe', 'fast_food']);
        const college =
          nearby(x, z, 17, ['bicycle_parking']) ||
          Math.hypot(x - 1030, z + 185) < 170 ||
          name === 'Tiensestraat' ||
          (z > 1100 && x < 0);
        const pool = cafe ? shops : college ? students : local && seed % 3 ? housing : defaultPool;
        let item = pool[seed % pool.length];
        if (['meter', 'hydrant', 'post', 'sign', 'cabinet'].includes(item) && (seed >> 5) % 4) continue;
        if (item === 'fallen' && seed % 5) item = 'bike';
        if (local && seed % 47 === 0) item = seed % 2 ? 'works' : 'skip';
        if (item === 'van' && pedestrian) item = 'table';
        switch (area) {
          case 'oude':
            item = (['crates', 'stack', 'menu', 'table', 'bike'] as const)[seed % 5];
            break;
          case 'bond':
            item = (['van', 'menu', 'litterBin', 'bike', 'planter'] as const)[seed % 5];
            break;
          case 'station':
            item = local && side === 1 && seed % 3 === 0 ? 'taxi' : seed % 2 ? 'rack' : 'bike';
            break;
          case 'tiense':
            item = students[seed % students.length];
            break;
          case 'vaart':
            item = seed % 7 === 0 ? 'works' : seed % 2 ? 'seat' : item;
            break;
          case 'arenberg':
            item = seed % 3 === 0 ? 'picnic' : seed % 2 ? 'bike' : 'seat';
            break;
          case 'kessel':
            item = seed % 4 === 0 ? 'hedge' : housing[seed % housing.length];
            break;
        }
        if (nearby(x - sx * curb, z - sz * curb, 2, ['tree'])) continue;
        if (item === 'bike' && seedFor(seed, id) % 5 === 0) item = 'fallen';
        const parked = item === 'car' || item === 'van' || item === 'taxi';
        const offset = parked ? curb - 0.68 : curb + dimensions[item][1] / 2 + 0.08;
        if (parked && (side !== 1 || !local)) continue;
        place(item, x - sx * offset, z - sz * offset, yaw + (item === 'car' && seed % 4 === 1 ? 0.32 : 0), seed);
      }
    }
  }
}
function nearest(x: number, z: number, limit: number) {
  let found;
  for (const [a, b, yaw, id] of edges.near(x, z, limit)) {
    const d = Math.hypot(a - x, b - z);
    if (d < limit) {
      found = { a, b, yaw, id };
      limit = d;
    }
  }
  return found;
}
for (const { x, z, yaw, roof } of walls(tiles)) {
  // The station now has an open ticket hall with its own interior signage.
  if (Math.hypot(x - 1057.69, z + 169.61) < 13) continue;
  const road = nearest(x, z, 12);
  if (
    !road &&
    seedFor(x * 100, z * 100) % 137 === 0 &&
    nav.positionOpen({ x: x + 2 * Math.sin(yaw), z: z + 2 * Math.cos(yaw) })
  )
    detail('yard', x + 2 * Math.sin(yaw), z + 2 * Math.cos(yaw), yaw, seedFor(x * 100, z * 100));
  if (!road || protectedAreas.some(([a, b, r]) => Math.hypot(a - x, b - z) < r)) continue;
  const angle = yaw + ((road.a - x) * Math.sin(yaw) + (road.b - z) * Math.cos(yaw) < 0 ? Math.PI : 0);
  const sx = Math.sin(angle),
    sz = Math.cos(angle);
  if (Math.abs(Math.cos(angle - road.yaw)) < 0.75 || !nav.positionOpen({ x: x + sx * 1.35, z: z + sz * 1.35 }))
    continue;
  if ((details!.centralStorefronts ?? []).some((s) => Math.hypot(x - s.x, z - s.z) < s.width / 2 + 2)) continue;
  if (Math.abs(x) < 160 && Math.abs(z) < 300) continue;
  if (seedFor(x * 100, z * 100) % 41 === 0) detail('roof', x, z, angle, Math.round(roof * 100));
  detail('wall', x + sx * 0.095, z + sz * 0.095, angle, seedFor(Math.round(x * 100), Math.round(z * 100)));
}
for (const [x, z, k] of reserve) {
  if (!nav.positionOpen({ x, z })) continue;
  const seed = seedFor(Math.round(x * 100), Math.round(z * 100));
  if (k === 'tree') {
    detail('tree', x, z, 0, seed);
    if (
      seed % 8 === 0 &&
      nearest(x, z, 7) &&
      !nearby(x, z, 3, ['door', 'crossing', 'bus_stop']) &&
      [-1, 0, 1].every((i) => [-1, 0, 1].every((j) => nav.positionOpen({ x: x + i * 0.9, z: z + j * 0.9 }))) &&
      !sites.some(([, a, b]) => Math.hypot(x - a, z - b) < 3)
    )
      sites.push(['guard', x, z, 0, seed]);
    continue;
  }
  const road = nearest(x, z, 7);
  if (!road) continue;
  if (k === 'crossing' && Math.hypot(x - road.a, z - road.b) < 2) detail('crossing', x, z, road.yaw, seed);
  if (k === 'traffic_signals')
    detail('signal', x + 4.4 * Math.sin(road.yaw), z + 4.4 * Math.cos(road.yaw), road.yaw, seed);
  if (k === 'bus_stop') detail('stop', x, z, road.yaw, seed);
}
for (const [kind, x, z] of JSON.parse(readFileSync(join(tiles, 'street-props.json'), 'utf8')))
  if (kind === 'lamp' && nav.positionOpen({ x, z })) detail('lamp', x, z, 0, seedFor(x * 100, z * 100));
for (const path of water)
  for (let i = 1; i < path.length; i++) {
    const [a, b] = path[i - 1],
      [u, v] = path[i];
    const yaw = Math.atan2(b - v, u - a),
      length = Math.hypot(u - a, v - b);
    for (let t = 2; t < length; t += 6) {
      const x = a + ((u - a) * t) / length,
        z = b + ((v - b) * t) / length;
      if (nav.index({ x, z }) < 0 || nav.positionOpen({ x, z })) continue;
      const seed = seedFor(x * 100, z * 100);
      detail('river', x, z, yaw, seed);
      for (const side of [-1, 1]) {
        const angle = yaw + (side === 1 ? 0 : Math.PI);
        for (let d = 2; d < 12; d += 0.5) {
          const px = x + d * Math.sin(angle),
            pz = z + d * Math.cos(angle);
          if (!nav.positionOpen({ x: px, z: pz })) continue;
          if (!nearest(px, pz, 4)) detail('bank', px, pz, angle, seed);
          break;
        }
      }
    }
  }
// Place market counters and temporary details on unobstructed paving.
const eventNav = readWalkGrid(join(tiles, 'game-nav.json'), [...mapped, ...sites.flatMap(footprints)]);
function event(kind: DetailKind | 'stall', x: number, z: number, yaw: number, seed: number) {
  for (let i = -2; i <= 2; i++)
    for (let j = -2; j <= 2; j++) {
      if (!eventNav.positionOpen({ x: x + i, z: z + j })) return;
      for (const [a, b, r] of occupied.near(x + i, z + j, 6)) if (Math.hypot(a - x - i, b - z - j) < r) return;
    }
  if (kind === 'stall') place(kind, x, z, yaw, seed);
  else detail(kind, x, z, yaw, seed);
}
for (let row = 0; row < 2; row++)
  for (let n = 0; n < 10; n++) {
    const x = 387 + n * 5.2 + row * 14,
      z = 141 + n * 4.4 - row * 16;
    event('stall', x, z, -0.702 + row * Math.PI, row * 10 + n);
  }
for (const [x, z] of [
  [-71, 209],
  [69, 89],
  [-173, 74],
  [343, 147],
  [997, -178],
])
  event('busker', x, z, 0.52, seedFor(x, z));
for (const [x, z] of [
  [-92, 196],
  [79, 66],
  [412, 117],
  [205, 161],
])
  event('fries', x, z, 1.56, seedFor(x, z));
writeFileSync(join(root, 'game/dressing.json'), JSON.stringify(groundDetails(detailsOut, readStreetWater(tiles), eventNav)) + '\n');
console.log(
  Object.fromEntries([...new Set(sites.map((s) => s[0]))].map((k) => [k, sites.filter((s) => s[0] === k).length])),
);
writeFileSync(join(root, livingFile), JSON.stringify(sites) + '\n');
console.log(sites.length, 'fixtures');
