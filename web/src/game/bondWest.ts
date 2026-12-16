import {
  terminusDisplays,
  boutiqueDisplays,
  squareDisplays,
  stationDisplays,
  galleryDisplays,
  arcadesDisplays,
  bondDisplays,
  crossingDisplays,
  theatreDisplays,
} from '../../../shared/bondWest.ts';
import type { Shop } from './shopSites.ts';

// The survey places the wide Neuhaus pin off centre. Both shop units share
// one continuous Atlantic Building elevation in the upper-wall dataset.
export function bondWindow([, streetName, , x, z]: Shop) {
  return streetName === 'Bondgenotenlaan' && bondDisplays.some((site) => Math.hypot(site.x - x, site.z - z) < 1.4);
}
export function bondUpper(x: number, z: number) {
  return (x === 256.6875 && z === 30.59375) || bondDisplays.some((site) => x === site.x && z === site.z);
}

// The corridor survey uses centimetres and one uninterrupted span at 13.
export function bondCorridor(street: string, x: number, z: number) {
  return (
    street === 'Bondgenotenlaan' &&
    ((x === 256.69 && z === 30.57) ||
      bondDisplays.some((site) => Math.abs(site.x - x) < 0.04 && Math.abs(site.z - z) < 0.04))
  );
}

// Portobello spans 16 and 18. Its old pin and the diagonal wall face
// into the party wall. The café pin lies west of the centre of the hotel.
export function theatreWindow([, streetName, , x, z]: Shop) {
  return (
    streetName === 'Bondgenotenlaan' &&
    ((x === 282.53 && z === 48.48) || theatreDisplays.some((site) => Math.hypot(site.x - x, site.z - z) < 0.64))
  );
}
export function theatreUpper(x: number, z: number) {
  return (x === 282.21875 && z === 47.03125) || theatreDisplays.some((site) => x === site.x && z === site.z);
}
export function theatreCorridor(street: string, x: number, z: number) {
  return (
    street === 'Bondgenotenlaan' &&
    theatreDisplays.some((site) => Math.abs(site.x - x) < 0.04 && Math.abs(site.z - z) < 0.04)
  );
}

// The three coordinate sets have different precision. Upper walls use
// exact endpoints, the corridor uses centimetres and the shop pins can
// move along the display towards a door.
function blockFilters(sites: typeof crossingDisplays, pinDistance: number) {
  return {
    window: ([, street, , x, z]: Shop) =>
      street === 'Bondgenotenlaan' && sites.some((site) => Math.hypot(site.x - x, site.z - z) < pinDistance),
    upper: (x: number, z: number) => sites.some((site) => x === site.x && z === site.z),
    corridor: (street: string, x: number, z: number) =>
      street === 'Bondgenotenlaan' && sites.some((site) => Math.abs(site.x - x) < 0.04 && Math.abs(site.z - z) < 0.04),
  };
}

// The River Woods pin sits on 46. The pins on the long fronts at 54
// and 56 are further from the centre than the narrower windows at 75–101.
export const {
  window: crossingWindow,
  upper: crossingUpper,
  corridor: crossingCorridor,
} = blockFilters(crossingDisplays, 1.26);
export const {
  window: arcadesWindow,
  upper: arcadesUpper,
  corridor: arcadesCorridor,
} = blockFilters(arcadesDisplays, 1.94);
export const {
  window: galleryWindow,
  upper: galleryUpper,
  corridor: galleryCorridor,
} = blockFilters(galleryDisplays, 1);
export const { window: stationWindow, upper: stationUpper, corridor: stationSpan } = blockFilters(stationDisplays, 1);

// The old corridor layer spans both the triple window and the owl portal.
export function stationCorridor(street: string, x: number, z: number) {
  return (street === 'Bondgenotenlaan' && x === 533.26 && z === -38.44) || stationSpan(street, x, z);
}

// The two corner pins sit between the old paired bays. Each now has a
// separate entrance and a long window looking out across the square.
export const { window: squareWindow, upper: squareUpper, corridor: squareSpan } = blockFilters(squareDisplays, 3.08);
export function squareCorridor(street: string, x: number, z: number) {
  return (
    (street === 'Bondgenotenlaan' && ((x === 637.06 && z === -50.63) || (x === 651.13 && z === -69.76))) ||
    squareSpan(street, x, z)
  );
}

export const {
  window: boutiqueWindow,
  upper: boutiqueUpper,
  corridor: boutiqueSpan,
} = blockFilters(boutiqueDisplays, 1);

// The older corridor span at 126 is shorter and slightly off centre.
export function boutiqueCorridor(street: string, x: number, z: number) {
  return (street === 'Bondgenotenlaan' && x === 824.86 && z === -99.28) || boutiqueSpan(street, x, z);
}

export const {
  window: terminusWindow,
  upper: terminusUpper,
  corridor: terminusSpan,
} = blockFilters(terminusDisplays, 2.55);

// Number 169 includes the covered drive to the left of the old retail span.
// The other offsets are small differences in the surveyed wall endpoints.
export function terminusCorridor(street: string, x: number, z: number) {
  return (
    (street === 'Bondgenotenlaan' &&
      ((x === 909.73 && z === -137.15) ||
        (x === 853.66 && z === -106.68) ||
        (x === 893.09 && z === -116.81) ||
        (x === 846.44 && z === -120.57) ||
        (x === 858.39 && z === -123.66))) ||
    terminusSpan(street, x, z)
  );
}
