import { bikeShelters, campusPoint, campusSigns, clinicRoof, clinicSeats, dropOff, platformPoint } from './gasthuisberg.ts';
import { brusselsestraat } from './marketGallery.ts';
import { rectorSeats, rectorSigns, rectorShelter, windbreak } from './rector.ts';
import { diningTables, outside } from './muntstraat.ts';
import { flowerBowls, hotels } from './martelarenplein.ts';
import type { MechelsestraatLayout } from './mechelsestraat.ts';
import type { MarketTerraces } from './marketTerraces.ts';
import type { Fixture } from './game.ts';

// Metres east/south in the city's frame. Bearings are clockwise from north.
export interface StopPole {
  id: string;
  name: string;
  x: number;
  z: number;
  bearing: number;
  line: string;
  destination: string;
}

export interface Shelter {
  way: number;
  outline: [number, number][];
  supports: [number, number][];
  bench?: { x: number; z: number; facing: number; width: number };
}

export type Poster = 'boekarest' | 'barboek' | 'onan' | 'spore' | 'raets' | 'beausi'
  | 'beslotenland' | 'roodhuys' | 'metafoor' | 'mleuven' | 'schouwburg'
  | 'domus' | 'cajephi' | 'dewerf' | 'verhulst' | 'leocaerts';

export type TerraceStyle = 'cream' | 'rose' | 'charcoal' | 'blue' | 'timber' | 'white';

export interface CentralStorefront {
  id: string;
  street: string;
  address: string;
  name: string;
  x: number;
  z: number;
  bearing: number;
  width: number;
  source: string;
  panorama: string;
  replaces?: number[];
  corner?: Pick<CentralStorefront, 'x' | 'z' | 'bearing' | 'width'>;
  terrace?: {
    style: TerraceStyle;
    depth: number;
    // Along the frontage, outward from the wall, and whether to raise a parasol.
    tables: [along: number, outward: number, parasol?: 1][];
    planters?: [along: number, outward: number][];
  };
}

export function storefrontPoint(
  { x, z, bearing }: Pick<CentralStorefront, 'x' | 'z' | 'bearing'>,
  along: number, outward: number,
) {
  const angle = bearing * Math.PI / 180;
  return {
    x: x - along * Math.cos(angle) + outward * Math.sin(angle),
    z: z - along * Math.sin(angle) - outward * Math.cos(angle),
  };
}

export type CivicFurnishing = [
  kind: string, x: number, z: number, bearing: number, width: number, radius: number, height: number,
];

export interface StreetDetails {
  mechelsestraat?: MechelsestraatLayout;
  civicFurnishings?: CivicFurnishing[];
  centralStorefronts?: CentralStorefront[];
  beausi?: { x: number; z: number; facing: number };
  stops: StopPole[];
  boards: { x: number; z: number; facing: number; poster: Poster; node: number; mount?: 'wall' }[];
  shelters: Shelter[];
  bins: [x: number, z: number, node: number][];
  shrubs: [x: number, z: number, scale: number, soilElevation?: number][];
}

export type CorridorSpan = [x: number, z: number, bearing: number, width: number, style: number];
export type CorridorFrontage = Record<string, CorridorSpan[]>;

export interface StreetLayouts {
  tracks?: Record<string, number[][]>;
  living?: import('./livingCity.ts').Site[];
  corridorFrontage?: CorridorFrontage;
  details?: StreetDetails;
  terraces?: MarketTerraces;
}

export { brusselsestraat };

// North wing between the two side streets at the end of Oude Markt.
export const college = { x: -108.75, z: 273.65625, bearing: 21.76, width: 48.05 };

// Keep the aisle between the window benches and the first tables open.
export const rectorScreen = { inset: .18, start: 2.3, end: 3.46, height: 1.48 };

export const shelterBack = { bottom: 0.16, top: 2.48 };
export const streetDetailsFile = 'street-details.json';
export const binRadius = 0.31;
export const binParts = [
  { radius: binRadius, bottom: 0, top: 0.96 },
  { radius: 0.23, bottom: 0.96, top: 1.19 },
];

// A row of small footprints keeps the length of a board or bench solid while
// preserving the walking strip along its face and the open ends of a shelter.
export function streetFixtures(details?: StreetDetails): Fixture[] {
  const fixtures: Fixture[] = [];
  if (!details) return fixtures;
  for (const [x, z] of details.bins) fixtures.push({ x, z, radius: binRadius, parts: binParts });
  for (const [x, z] of rectorSigns)
    fixtures.push({ x, z, radius: 0.05, parts: [{ radius: 0.05, bottom: 0, top: 2.65 }] });
  for (const { x, z } of details.stops)
    fixtures.push({ x, z, radius: 0.07, parts: [{ radius: 0.07, bottom: 0, top: 2.85 }] });
  function rail(ax: number, az: number, bx: number, bz: number, radius: number, bottom: number, top: number) {
    const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / (2 * radius));
    for (let i = 0; i <= steps; i++) {
      const t = steps ? i / steps : 0;
      fixtures.push({ x: ax + t * (bx - ax), z: az + t * (bz - az), radius, parts: [{ radius, bottom, top }] });
    }
  }
  function facingRail(
    { x, z, facing }: { x: number; z: number; facing: number },
    width: number, radius: number, bottom: number, top: number,
  ) {
    const yaw = ((180 - facing) * Math.PI) / 180;
    const dx = width * Math.cos(yaw) / 2, dz = -width * Math.sin(yaw) / 2;
    rail(x - dx, z - dz, x + dx, z + dz, radius, bottom, top);
  }
  // Keep the sheltered walkway open between the bench fronts and the
  // bus doors. Leave both ends open, as well as the marked crossing.
  const atClinic = (u: number, d: number) => ({
    ...platformPoint(u, d), facing: 180 - clinicRoof.yaw * 180 / Math.PI,
  });
  facingRail(atClinic(0, -1.72), 2 * clinicRoof.half, .11, 0, 3.08);
  for (const seat of clinicSeats) facingRail(atClinic(seat, -1.33), 2.92, .25, 0, .87);
  for (const {x,z,yaw} of campusSigns)
    facingRail({x,z,facing:180-yaw*180/Math.PI}, 2.92,.17,0,3.54);
  for (const p of bikeShelters) {
    const across = (d: number) => ({ ...campusPoint(p,0,d), facing: 180-p.yaw*180/Math.PI });
    facingRail(across(-1.1),7.26,.13,0,2.77);
    for (const u of [-3.61,3.61]) {
      const post = campusPoint(p,u,.97);
      rail(post.x,post.z,post.x,post.z,.12,0,2.77);
    }
    for (const d of [-.65,-.04,.57]) facingRail(across(d),6.31,.34,0,1.19);
  }
  for (const {x,z} of dropOff) rail(x,z,x,z,.13,0,.98);
  // Raised porch and both stair flights in front of Leuven's town hall.
  rail(43.05, 88.15, 56.15, 90.49, 1.53, 0, 3.2);
  facingRail({ ...storefrontPoint(college, 0, .26), facing: college.bearing }, college.width - .48, .26, 0, 4.9);
  facingRail({ ...storefrontPoint(college, 0, .57), facing: college.bearing }, college.width * 3 / 13, .32, 0, 5.2);
  if (details.beausi) {
    const { x, z, facing } = details.beausi, a = facing * Math.PI / 180;
    facingRail({ x: x + .38 * Math.sin(a), z: z - .38 * Math.cos(a), facing }, 4.28, .20, 0, 3.46);
  }
  for (const { x, z, bearing, width, style } of details.mechelsestraat?.shops ?? []) {
    const a = bearing * Math.PI / 180;
    const depth = style === 'modern' ? .69 : .77;
    facingRail({ x: x + depth * Math.sin(a), z: z - depth * Math.cos(a), facing: bearing },
      width - .15, .16, 0, 2.95);
  }
  for (const [x, z, bearing, kind] of details.mechelsestraat?.furniture ?? []) {
    if (kind === 'display') facingRail({ x, z, facing: bearing }, .48, .17, 0, 1.36);
    else facingRail({ x, z, facing: bearing }, 1.10, .31, 0, .87);
  }
  for (const [, x, z, facing, width, radius, height] of details.civicFurnishings ?? []) {
    if (width > 0) facingRail({ x, z, facing }, Math.max(0, width - 2 * radius), radius, 0, height);
    else fixtures.push({ x, z, radius, parts: [{ radius, bottom: 0, top: height }] });
  }
  // Keep the walkable strip free while covering the tops and chair backs.
  for (const t of diningTables) {
    for (const [u, radius, top] of [[-.66, .29, .85], [0, .39, .772], [.66, .29, .85]]) {
      fixtures.push({ ...outside(t, u, 0), radius, parts: [{ radius, bottom: 0, top }] });
    }
  }
  for (const [x, z] of flowerBowls)
    fixtures.push({ x, z, radius: .77, parts: [{ radius: .77, bottom: 0, top: .88 }] });
  for (const front of hotels) {
    const { x, z } = storefrontPoint(front, 0, .23);
    facingRail({ x, z, facing: front.bearing }, front.width - .38, .23, 0, 3.8);
  }
  for (const shop of [...(details.centralStorefronts ?? []), ...hotels]) {
    if (shop.id === 'lottery-shop' && 'corner' in shop && shop.corner) {
      for (const wall of [shop, shop.corner, brusselsestraat])
        facingRail({ ...storefrontPoint(wall, 0, .30), facing: wall.bearing }, wall.width, .3, 0, 4.2);
      for (const u of brusselsestraat.piers) {
        const p = storefrontPoint(brusselsestraat, u, brusselsestraat.depth);
        fixtures.push({ ...p, radius: .45, parts: [{radius: .45, bottom: 0, top: 4.35}] });
      }
    }
    if (shop.id === 'rubens' && 'corner' in shop && shop.corner) {
      for (const wall of [shop, shop.corner])
        facingRail({ ...storefrontPoint(wall, 0, .35), facing: wall.bearing }, wall.width, .315, 0, 3.72);
    }
    if (shop.id === 'rector') {
      const {inset, start, end, height} = rectorScreen;
      for (const sign of [-1, 1]) {
        const u = sign * (shop.width / 2 - inset);
        const a = storefrontPoint(shop, u, start), b = storefrontPoint(shop, u, end);
        rail(a.x, a.z, b.x, b.z, .09, 0, height);
      }
      const bay = (shop.width - .05) / 3;
      for (const i of [-1, 0, 1]) {
        const centre = storefrontPoint(shop, (i - .14) * bay, .76);
        facingRail({ ...centre, facing: shop.bearing }, bay * .47 - .42, .25, 0, .87);
      }
    }
    if (!shop.terrace) continue;
    for (const [along, outward, parasol] of shop.terrace.tables) {
      const { x, z } = storefrontPoint(shop, along, outward);
      fixtures.push({ x, z, radius: .398, parts: [
        { radius: .29, bottom: 0, top: .115 },
        { radius: .056, bottom: .1, top: parasol ? 2.4 : .733 },
        { radius: .398, bottom: .733, top: .775 },
      ] });
    }
    for (const [along, outward] of shop.terrace.planters ?? []) {
      facingRail({ ...storefrontPoint(shop, along, outward), facing: shop.bearing }, .58, .22, 0, .57);
    }
  }
  for (const board of details.boards) facingRail(board, 1, 0.12, 0.05, 2.12);
  for (const s of details.shelters) {
    for (const [x, z] of s.supports)
      fixtures.push({ x, z, radius: 0.07, parts: [{ radius: 0.07, bottom: 0, top: 2.65 }] });
    if (s.way === rectorShelter) {
      for (let i=1;i<windbreak.length;i++) rail(...windbreak[i-1],...windbreak[i],.069,0,2.58);
      for (const seat of rectorSeats)
        facingRail({...seat,facing:180-seat.yaw*180/Math.PI},1.6,.24,0,.93);
    }
    const b = s.bench;
    if (b) {
      facingRail(b, b.width - 0.2, 0.22, 0.04, 0.81);
      const [a, end] = s.supports;
      rail(...a, ...end, 0.07, shelterBack.bottom, shelterBack.top);
    }
  }
  return fixtures;
}
