import { blokkenPavement, kwadraatPavement, nijvelsePavement, nobelbergPavement } from './fittedFronts.ts';
import { contains } from './polygon.ts';
import {
  endWay,
  endRoad,
  endRefuge,
  endPole,
  crossingLamp,
  endSigns,
  endPaths,
  endLawns,
  endPlanting,
  endTrees,
} from './philipsEnd.ts';
import {
  allCrown,
  crownTrees,
  crownRoad,
  crownWay,
  crownPole,
  crownDrives,
  crownLawns,
  crownPlanting,
} from './philipsBend.ts';
import {
  esplanadeParts,
  esplanadePole,
  esplanadeDrives,
  esplanadeLawns,
  esplanadeWay,
  esplanadeRoad,
  allEsplanade,
  esplanadeTrees,
} from './esplanade.ts';
import {
  southLawns,
  southDrives,
  cornerDrives,
  burchtRoad,
  burchtWay,
  southPlanting,
  southTrees,
  burchtPole,
} from './philipsGardens.ts';
import { southHomes } from './philipsSouth.ts';
import {
  hx,
  hz,
  westEndWay,
  westEndLawns,
  westEndPaths,
  westEndPlanting,
  westEndRoad,
  westEndTrees,
  westEndPole,
  bankEnd,
  tunnelWay,
  cyclePortal,
  portalLength,
  shop84,
  cornerPair,
} from './hoegaard.ts';
import { philipsHomes } from './philipsHomes.ts';
import { northDrives, northLawns, northPlanting, northRoad, northTrees, northWay } from './philipsNorth.ts';
import {
  philipsX,
  philipsPlanting,
  philipsZ,
  philipsWay,
  philipsLawns,
  philipsRoad,
  philipsPole,
  philipsGardenTrees,
  philipsStreetTrees,
  philipsYields,
} from './philipslaan.ts';
import { besideCafe, cafeTables, look as salon, parasol, patio, salonPots, shopPavement } from './oudebaanShops.ts';
import { pharmacyPavement } from './spaanseKroon.ts';
import {
  accessLanding,
  courtX,
  courtZ,
  accessWay,
  accessStreet,
  accessLamps,
  accessTrees,
  accessBed,
  parkingPads,
} from './vengerhofCourt.ts';
import { loopX, loopZ, loopWay, loopRoad, loopLamps, loopTrees } from './rondelaanLoop.ts';
import { roseX, roseZ, roseLamps, rosePath, roseStrips, roseRoad, roseWay, roseIsland } from './rozenCourt.ts';
import rosePlots from './rozenCourt.json' with { type: 'json' };
import { southWay, southRoad, southVerge, brookWay, brookRoad } from './loosbeek.ts';
import south from './loosbeek.json' with { type: 'json' };
import {
  kx,
  kz,
  courtTrees,
  courtRoad,
  court,
  courtIsland,
  courtBeds,
  courtPosts,
  courtGravel,
  courtMouth,
} from './korbeekhof.ts';
import { hofX, hofZ, hofTrees, hofRoad, hofFootway, hofPole } from './vengerhof.ts';
import { vx, vz, vengerTrees, vengerRoad, vengerFootway, vengerPole } from './vengerstraat.ts';
import { bendX, bendZ, bendFootway, bendRoad, bendTrees } from './oudebaanBend.ts';
import { rondFootway, rondRoad, rondPole, rondX, rondZ } from './rondelaan.ts';
import { rozenFootway, rozenRoad, rozenPole, rx, rz } from './rozenlaan.ts';
import { bx, bz, publicWay, carriageway, posts } from './bierbeekstraat.ts';
import { entrancePaths } from './oudebaanFronts.ts';
import { approachLawns, approachParts, approachPaving, approachPavement } from './oudebaanApproach.ts';
import yards from './korbeekYards.json' with { type: 'json' };
import { centreDrives, centreWay, centreRoad, centrePosts } from './korbeekCentre.ts';
import gardens from './oudebaan.json' with { type: 'json' };
import type { Fixture } from './game.ts';

// Approximate crowns read from the 2025 winter orthophoto. Leave the field
// behind no. 25 open and concentrate the taller trees on its southern edge.
const trees = [
  ...yards.trees,
  ...bendTrees,
  ...vengerTrees,
  ...hofTrees,
  ...courtTrees,
  ...south.trees,
  ...rosePlots.trees,
  ...loopTrees,
  ...accessTrees,
  [3945, 2107, 5],
  [3953, 2096, 7],
  [3953, 2101, 4],
  [3964, 2097, 6],
  [3982, 2116, 6],
  [3985, 2115, 10],
  [3989, 2122, 7],
  [3995, 2114, 12],
  [4000, 2119, 8],
  [4009, 2118, 11],
  [4016, 2124, 5],
  [4025, 2075, 10],
  [4031, 2078, 8],
  [4044, 2072, 11],
  [4051, 2076, 6],
  [4054, 2121, 4],
  [4063, 2066, 6],
  [4073, 2068, 4],
  [4081, 2072, 8],
  [4090, 2073, 4],
  [4096, 2061, 6],
  [4105, 2075, 7],
  [4110, 2091, 5],
  [4116, 2061, 10],
  [4121, 2078, 6],
  [4129, 2084, 9],
  [4132, 2066, 7],
  [4137, 2091, 10],
  [4140, 2061, 6],
  [4147, 2070, 8],
  [4152, 2065, 10],
  [4167, 2125, 11],
  [4171, 2118, 8],
  [4180, 2134, 7],
  [4187, 2123, 7],
  [4197, 2095, 6],
  [4206, 2086, 5],
  [4211, 2060, 7],
  [4218, 2094, 8],
  [4223, 2072, 9],
  [4227, 2063, 6],
  [4249, 2131, 11],
  [4255, 2127, 8],
  [4263, 2138, 5],
  [4268, 2086, 5],
  [4275, 2082, 9],
  [4280, 2095, 8],
  [4283, 2107, 11],
  [4288, 2089, 12],
  [4292, 2098, 8],
  [4297, 2091, 10],
  [4301, 2087, 9],
  [4306, 2094, 11],
  [4312, 2090, 7],
  [4315, 2101, 9],
  [4319, 2091, 10],
  [4322, 2097, 12],
  [4330, 2089, 7],
  [4336, 2092, 10],
  [4343, 2088, 9],
  [4350, 2090, 6],
  [4285, 2120, 8],
  [4291, 2114, 11],
  [4298, 2110, 13],
  [4304, 2118, 6],
  [4311, 2113, 9],
  [4316, 2109, 8],
  [4321, 2115, 6],
  [4324, 2124, 8],
  [4319, 2139, 11],
  [4308, 2141, 6],
  [4292, 2129, 5],
  [4287, 2136, 6],
  [4331, 2141, 7],
  [4335, 2151, 9],
  [4325, 2160, 5],
  [4325, 2069, 5],
  [4311, 2057, 4],
  [4331, 2062, 5],
  [4352, 2070, 5],
  [4352, 2120, 6],
];
export function gardenTrees(data: Int16Array, cx: number, cz: number, floor: (x: number, z: number) => number) {
  if ((cx === 1500 || cx === 2500) && cz === 1500) {
    const points = (cx === 1500 ? westEndTrees : philipsGardenTrees).flatMap(([u, v, h]) => {
      const x = (cx === 1500 ? hx : philipsX) + u,
        z = (cx === 1500 ? hz : philipsZ) + v;
      return [Math.round((x - cx) * 16), Math.round(floor(x, z) * 16), Math.round((z - cz) * 16), Math.round(h * 10)];
    });
    for (const { x, z, h } of [
      ...(cx === 2500 ? [...northTrees, ...crownTrees, ...endTrees] : southTrees),
      ...esplanadeTrees.filter((t) => Math.abs(t.x - cx) < 500),
    ])
      points.push(
        Math.round((x - cx) * 16),
        Math.round(floor(x, z) * 16),
        Math.round((z - cz) * 16),
        Math.round(h * 10),
      );
    const combined = new Int16Array(data.length + points.length);
    combined.set(data);
    combined.set(points, data.length);
    return combined;
  }
  if ((cz !== 2500 && cz !== 1500) || (cx !== 3500 && cx !== 4500)) return data;
  const extra: number[] = [];
  for (const [x, z, h] of trees) {
    if (x < cx - 500 || x >= cx + 500 || z < cz - 500 || z >= cz + 500) continue;
    extra.push((x - cx) * 16, Math.round(floor(x, z) * 16), (z - cz) * 16, h * 10);
  }
  const all = new Int16Array(data.length + extra.length);
  all.set(data);
  all.set(extra, data.length);
  return all;
}

// Inside the GRB public way by at least 44 cm, also trimmed to stay
// 55 cm off the walls of the buildings in the shipped Overture map.
// Only used to recover blocked portions of 1.5 m cells outside the centre.
const clearWay = [
  -41.6, 20.3, -0.1, 35.4, 1, 36.5, 1.2, 42.7, 2.4, 44.6, 2.9, 47.3, 2.6, 49.7, 3, 52.8, 3, 60.3, 2.8, 60.3, 2, 87.8,
  1.6, 92.5, 0.8, 94.5, 0.5, 96, -0.8, 98, -2.9, 99.9, -7.7, 101.7, -28.6, 104.6, -28.7, 103.4, -41.6, 105.4, -41.6,
  116.2, -26.3, 114.8, -26.4, 113.2, -3.2, 110.4, -0.4, 112.5, 1.2, 115.7, 1.1, 127.6, 9.7, 127.6, 11.1, 81, 11.4, 57.8,
  12, 47.8, 12.4, 47, 12.6, 40.4, 15.6, 38.8, 51.6, 51.9, 51.6, 33.5, 33.8, 27.1, 25, 22.9, 11.6, 17.9, 11.7, 10.4,
  11.5, 10, 11.5, -3, 11.6, -3.4, 12, -3.6, 12.2, -11.6, 2.8, -11.6, 2.4, -4.3, -3.7, 11.8, -41.6, -2.4,
];
export function publicPavement({ x, z }: { x: number; z: number }) {
  // Where a grid cell straddles the front wall, keep the pedestrian
  // on the landing at least 81 cm outside the surveyed façade.
  if (x > 2036 && x < 2205 && z > 1411 && z < 1516 && allCrown.some((h) => h.pavement(x, z))) return true;
  if (x > 1987 && x < 2048 && z > 1480 && z < 1540 && allEsplanade.some((h) => h.pavement(x, z))) return true;
  if (x > 1719 && x < 1986 && z > 1515 && z < 1658 && southHomes.some((h) => h.pavement(x, z))) return true;
  if (x > 2193 && x < 2315 && z > 1190 && z < 1391 && philipsHomes.some((h) => h.pavement(x, z))) return true;
  if (
    x > 1694 &&
    x < 1750 &&
    z > 1643 &&
    z < 1669 &&
    (shop84.pavement(x, z) || cornerPair.some((h) => h.pavement(x, z)))
  )
    return true;
  if (nijvelsePavement(x, z) || nobelbergPavement(x, z) || blokkenPavement(x, z) || kwadraatPavement(x, z)) return true;
  if (approachPavement(x, z) || accessLanding(x, z) || pharmacyPavement(x, z) || shopPavement(x, z)) return true;
  // The navigation grid rounds the two corners of Rondelaan 1 out
  // onto the drive and the front path. Leave room for both door frames.
  if (x >= loopX + 17.25 && x <= loopX + 18.12 && z >= loopZ + 2.85 && z <= loopZ + 7) return true;
  if (x >= loopX + 5.25 && x <= loopX + 8.04 && z >= loopZ + 11.95 && z <= loopZ + 14.31) return true;
  if (x >= loopX + 7.5 && x <= loopX + 8.78 && z >= loopZ + 14 && z <= loopZ + 15.2) return true;
  // The shed next to Korbeekhof 7 touches the western kerb. Reopen
  // only the traffic side of that line, with 64 cm of wall clearance.
  if (x >= kx + 7 && x <= kx + 12.6 && z >= kz + 39 && z <= kz + 47.56 && x - kx >= 10.85 + 0.345 * (z - kz - 47.57))
    return true;
  // The door landings at 77A and 77 share coarse cells with the house.
  // Leave over a metre between the recovered strips and the wall planes.
  if (x >= hofX - 22 && x <= hofX - 20 && z >= hofZ + 1.24 && z <= hofZ + 2.36 + 0.49 * (x - hofX + 21.43)) return true;
  if (x >= hofX + 3 && x <= hofX + 4.42 && z >= hofZ + 14.38 && z <= hofZ + 15.49 + 0.55 * (x - hofX - 3.42))
    return true;
  // The public strip at 98–100 Vengerstraat runs parallel to the
  // building line. Recover outer grid cells only on the kerb side.
  if (x >= vx + 10 && x <= vx + 27 && z >= vz + 0.519 * (x - vx) - 2.36 && z <= vz + 0.519 * (x - vx) + 0.8)
    return true;
  // The coarse cells at the end of the bend include the corner wall.
  // Stop at least 0.6 m short of it on the south side of the road.
  if (x >= bendX - 44 && x <= bendX - 27 && Math.abs(z - bendZ - 1.1 + 0.537 * (x - bendX)) <= 4.46) return true;
  return x >= bx - 42 && x <= bx + 52 && z >= bz - 12 && z <= bz + 128 && contains(clearWay, x - bx, z - bz);
}

// Grass blades sample thousands of points around the player. Only test
// polygons in that 10 m strip. Paving takes precedence over the garden.
const strips = new Map<number, { ring: number[]; surface: 'grass' | 'path' }[]>();
for (const surface of ['path', 'grass'] as const) {
  for (const ring of surface === 'path'
    ? [
        ...endPaths,
        ...crownDrives,
        ...esplanadeDrives,
        ...southDrives,
        ...northDrives,
        ...centreDrives,
        ...gardens.paving,
        ...entrancePaths,
        ...approachPaving,
      ]
    : [
        ...endLawns,
        ...crownLawns,
        ...esplanadeLawns,
        ...southLawns,
        ...northLawns,
        ...yards.lawns,
        ...gardens.lawns,
        ...approachLawns,
      ]) {
    const xs = ring.filter((_, j) => j % 2 === 0);
    for (let k = Math.floor(Math.min(...xs) / 10); k <= Math.floor(Math.max(...xs) / 10); k++) {
      if (!strips.has(k)) strips.set(k, []);
      strips.get(k)!.push({ ring, surface });
    }
  }
}

export function oudebaanSurface(x: number, z: number) {
  if (Math.abs(x - hx) < 45 && Math.abs(z - hz) < 48) {
    const u = x - hx,
      v = z - hz;
    if (contains(westEndWay, u, v)) return contains(westEndRoad, u, v) ? 'street' : 'path';
    if (contains(tunnelWay, u, v) || westEndPaths.some((r) => contains(r, u, v))) return 'path';
    if (westEndLawns.some((r) => contains(r, u, v))) {
      // The approach to 82 straddles the earlier corner planting.
      return cornerDrives.some((r) => contains(r, x, z)) ? 'path' : 'grass';
    }
  }
  if (Math.abs(x - philipsX) < 40 && Math.abs(z - philipsZ) < 34) {
    const u = x - philipsX,
      v = z - philipsZ;
    if (contains(philipsRoad, u, v)) return 'street';
    if (philipsLawns.some((r) => contains(r, u, v))) return 'grass';
    if (contains(philipsWay, u, v)) return 'path';
  }
  if (x >= bx - 42 && x <= bx + 52 && z >= bz - 12 && z <= bz + 128 && contains(publicWay, x - bx, z - bz))
    return contains(carriageway, x - bx, z - bz) ? 'street' : 'path';
  if (x >= 4101.5 && x <= 4318 && z > 2004 && z < 2032 && contains(centreWay, x, z))
    return contains(centreRoad, x, z) ? 'street' : 'path';
  if (x >= rx - 23 && x <= rx + 11.5 && z >= rz - 25 && z <= rz + 9 && contains(rozenFootway, x - rx, z - rz))
    return contains(rozenRoad, x - rx, z - rz) ? 'street' : 'path';
  if (
    x >= rondX - 27 &&
    x <= rondX + 25 &&
    z >= rondZ - 34 &&
    z <= rondZ + 18 &&
    contains(rondFootway, x - rondX, z - rondZ)
  )
    return contains(rondRoad, x - rondX, z - rondZ) ? 'street' : 'path';
  if (
    x >= bendX - 45 &&
    x <= bendX + 35 &&
    z >= bendZ - 24 &&
    z <= bendZ + 33 &&
    contains(bendFootway, x - bendX, z - bendZ)
  )
    return contains(bendRoad, x - bendX, z - bendZ) ? 'street' : 'path';
  if (x >= vx - 22.5 && x <= vx + 35 && z >= vz - 21 && z <= vz + 28 && contains(vengerFootway, x - vx, z - vz))
    return contains(vengerRoad, x - vx, z - vz) ? 'street' : 'path';
  if (x >= hofX - 45 && x < hofX + 12.5 && z >= hofZ - 26 && z <= hofZ + 15 && contains(hofFootway, x - hofX, z - hofZ))
    return contains(hofRoad, x - hofX, z - hofZ) ? 'street' : 'path';
  if (x >= kx + 51 && x <= kx + 90 && z >= kz + 96 && z <= kz + 120 && contains(courtMouth, x - kx, z - kz))
    return 'street';
  if (x >= kx - 20 && x <= kx + 75 && z >= kz - 31 && z <= kz + 112 && contains(court, x - kx, z - kz)) {
    const u = x - kx,
      v = z - kz;
    if (contains(courtIsland, u, v)) {
      if (contains(courtGravel, u, v)) return 'path';
      return courtBeds.some((r) => contains(r, u, v)) ? 'grass' : 'path';
    }
    return contains(courtRoad, u, v) ? 'street' : 'path';
  }
  if (x >= 3930 && x <= 4356 && z >= 2114 && z <= 2191 && contains(southWay, x, z)) {
    if (contains(southRoad, x, z)) return 'street';
    return southVerge.some((r) => contains(r, x, z)) ? 'grass' : 'path';
  }
  if (x >= 4309 && x <= 4347 && z >= 2290 && z <= 2380 && contains(brookWay, x, z))
    return contains(brookRoad, x, z) ? 'street' : 'path';
  if (x >= 3838 && x <= 3917 && z >= 1963 && z < 2060 && contains(accessWay, x - courtX, z - courtZ)) {
    const u = x - courtX,
      v = z - courtZ;
    if (contains(accessBed, u, v)) return 'grass';
    if (parkingPads.some((r) => contains(r, u, v))) return 'path';
    return contains(accessStreet, u, v) ? 'street' : 'path';
  }
  if (x >= 3959 && x <= 4014 && z >= 1964 && z <= 2021 && contains(loopWay, x - loopX, z - loopZ))
    return contains(loopRoad, x - loopX, z - loopZ) ? 'street' : 'path';
  if (x > 4013 && x < 4123 && z >= 1816 && z < 2000) {
    const u = x - roseX,
      v = z - roseZ;
    if (contains(rosePath, u, v) || contains(roseIsland, u, v)) return 'path';
    if (roseStrips.some((r) => contains(r, u, v))) return 'grass';
    if (contains(roseRoad, u, v)) return 'street';
    if (contains(roseWay, u, v)) return 'path';
  }
  if (x >= 2170 && x < 2365 && z > 1090 && z < 1404) {
    if (z < 1215 && contains(endWay, x, z)) {
      if (endRefuge.some((r) => contains(r, x, z))) return 'path';
      return contains(endRoad, x, z) ? 'street' : 'path';
    }
    if (contains(northWay, x, z)) return contains(northRoad, x, z) ? 'street' : 'path';
  } else if (x >= 1705 && x < 2220 && z > 1396 && z < 1690) {
    if (x > 2030 && contains(crownWay, x, z)) return contains(crownRoad, x, z) ? 'street' : 'path';
    if (x > 1970 && contains(esplanadeWay, x, z)) return contains(esplanadeRoad, x, z) ? 'street' : 'path';
    if (contains(burchtWay, x, z)) return contains(burchtRoad, x, z) ? 'street' : 'path';
  } else if (x < 3810 || x > 4530 || z < 1780 || z > 2380) return;
  const strip = strips.get(Math.floor(x / 10));
  if (strip) for (const { ring, surface } of strip) if (contains(ring, x, z)) return surface;
}

export function oudebaanFixtures() {
  const obstacles: Fixture[] = [];
  function fixed(x: number, z: number, radius: number, top: number) {
    obstacles.push({ x, z, radius, parts: [{ radius, bottom: 0, top }] });
  }
  for (const u of salonPots) {
    const p = salon.point(u, 0.38);
    fixed(p.x, p.z, 0.277, 1.25);
  }
  // The screens end before the side door. The path around the outside
  // and the gap between the last table and the door stay open.
  function terrace(depth: number, out: number, radius: number, height: number) {
    const p = besideCafe(depth, out);
    fixed(p.x, p.z, radius, height);
  }
  for (let i = 0; i <= 8; i++) terrace(patio.front, (patio.width * i) / 8, 0.085, 1.33);
  for (let i = 1; i <= 14; i++) terrace(patio.front + ((patio.length - patio.front) * i) / 14, patio.width, 0.085, 1.33);
  for (const d of cafeTables) terrace(d, 1.58, 0.89, 0.96);
  terrace(parasol.depth, parasol.out, 0.27, 3.05);
  for (const lamp of [endPole, crossingLamp]) fixed(lamp.x, lamp.z, 0.13, 3.72);
  for (const sign of endSigns) fixed(sign.x, sign.z, 0.075, 2.67);
  fixed(crownPole.x, crownPole.z, 0.085, 3.04);
  fixed(esplanadePole.x, esplanadePole.z, 0.085, 3.04);
  fixed(burchtPole.x, burchtPole.z, 0.085, 3.04);
  fixed(westEndPole.x, westEndPole.z, 0.085, 3.04);
  for (const [u, v, h] of westEndTrees) fixed(hx + u, hz + v, 0.1 + h * 0.009, h * 0.72);
  for (const side of [-1, 1])
    for (let i = 0; i < 24; i++) {
      const p = cyclePortal.point(side * 1.67, (-portalLength * (i + 0.5)) / 24);
      fixed(p.x, p.z, 0.301, 3.9);
    }
  for (const [x, z, r, h] of [
    [-2.39, 0.87, 0.296, 1.15],
    [2.42, 0.574, 0.41, 1.24],
    [3.47, 0.665, 0.08, 2.62],
  ]) {
    const p = cyclePortal.point(x, z);
    fixed(p.x, p.z, r, h);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 24; i++) {
      for (const v of [-4.64, -2.32, 0, 2.32, 4.64]) {
        const b = cyclePortal.point(side * (3.28 + 2 * i), -portalLength / 2 + v);
        fixed(b.x, b.z, 1.37, Math.max(0.35, 4.12 * (1 - ((2 * i) / bankEnd) ** 2)));
      }
    }
  }
  fixed(philipsPole.x, philipsPole.z, 0.085, 3);
  for (const [u, v] of philipsYields) fixed(philipsX + u, philipsZ + v, 0.065, 2.7);
  for (const [u, v, h] of [...philipsStreetTrees, ...philipsGardenTrees])
    fixed(philipsX + u, philipsZ + v, 0.1 + h * 0.009, h * 0.72);
  // The simplified tile extends the front walls beyond several recessed
  // entrances. The terrain mask alone leaves holes through those walls.
  for (const home of [...philipsHomes, ...southHomes, ...allEsplanade, ...allCrown]) {
    const bays = Math.ceil(home.width / 0.91);
    for (let i = 0; i < bays; i++) {
      const p = home.point(((i + 0.5) / bays - 0.5) * home.width, -0.36);
      fixed(p.x, p.z, 0.87, home.eaves);
    }
  }
  for (const { x, z, h } of [...southTrees, ...northTrees, ...esplanadeTrees, ...crownTrees, ...endTrees])
    fixed(x, z, 0.1 + h * 0.009, h * 0.72);
  for (const [u, v] of accessLamps) fixed(courtX + u, courtZ + v, 0.075, 4.52);
  for (const [u, v] of loopLamps) fixed(loopX + u, loopZ + v, 0.075, 4.52);
  for (const [u, v] of roseLamps) fixed(roseX + u, roseZ + v, 0.075, 4.52);
  for (const [u, v] of courtPosts) fixed(kx + u, kz + v, 0.075, 4.52);
  fixed(hofPole.x, hofPole.z, 0.085, 3.15);
  fixed(vengerPole.x, vengerPole.z, 0.085, 3.15);
  fixed(rondPole.x, rondPole.z, 0.085, 3);
  fixed(rozenPole.x, rozenPole.z, 0.085, 2.85);
  for (const [u, v] of posts) fixed(bx + u, bz + v, 0.085, 2.8);
  for (const [x, z, h] of trees) fixed(x, z, 0.1 + h * 0.009, h * 0.72);
  for (const { kind, x, z, w, h, d, angle } of [
    ...approachParts,
    ...philipsPlanting,
    ...northPlanting,
    ...southPlanting,
    ...esplanadeParts,
    ...crownPlanting,
    ...endPlanting,
    ...westEndPlanting,
  ]) {
    const r = d / 2;
    const count = kind === 'shrub' ? 1 : Math.ceil(w / (d + 0.28));
    for (let i = 0; i < count; i++) {
      const u = w * ((i + 0.5) / count - 0.5);
      fixed(x + Math.cos(angle) * u, z + Math.sin(angle) * u, r, h);
    }
  }
  for (const [x, z] of centrePosts) fixed(x, z, 0.144, 7.3);
  // Fill the low garage between the tiled houses and the three stoops.
  for (let i = 0; i < 5; i++) fixed(4240.75 - 0.074 * i, 2011.98 - 1.075 * i, 1.02, 2.93);
  for (const [x, z] of [
    [4229.35, 2013.53],
    [4238.53, 2012.89],
    [4242.89, 2012.75],
  ])
    for (const side of [-1, 1]) fixed(x + 0.291 * side, z + 0.471, 0.374, 0.47);
  for (const side of [-1, 1]) fixed(4198.64 + 0.57 * side, 2006.33, 0.725, 3.37);
  for (const [kind, x, z, a, b] of [...gardens.edges, ...yards.edges]) {
    const fence = kind === 2;
    const count = Math.ceil(Math.hypot(a - x, b - z) / (fence ? 0.55 : 0.95));
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      fixed(x + t * (a - x), z + t * (b - z), fence ? 0.105 : 0.38, fence ? 1.67 : 1.75);
    }
  }
  for (const [x, z, w, d, angle] of gardens.sheds) {
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const cols = Math.ceil(w / 1.26),
      rows = Math.ceil(d / 1.26);
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const u = w * ((i + 0.5) / cols - 0.5),
          v = d * ((j + 0.5) / rows - 0.5);
        fixed(x + u * c - v * s, z + u * s + v * c, 0.64, 2.52);
      }
  }
  return obstacles;
}
