import { galleryDisplays, arcadesDisplays, bondDisplays, crossingDisplays, theatreDisplays } from '../../../shared/bondWest.ts';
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

// The pins for the bank and shoe shop lie off centre. The old River Woods
// label is on 46, three parcels west of its entrance at 52.
export function crossingWindow([, streetName, , x, z]: Shop) {
  return streetName === 'Bondgenotenlaan' && crossingDisplays.some((site) => Math.hypot(site.x - x, site.z - z) < 1.26);
}
export function crossingUpper(x: number, z: number) {
  return crossingDisplays.some((site) => x === site.x && z === site.z);
}
export function crossingCorridor(street: string, x: number, z: number) {
  return (
    street === 'Bondgenotenlaan' &&
    crossingDisplays.some((site) => Math.abs(site.x - x) < 0.04 && Math.abs(site.z - z) < 0.04)
  );
}

// The pins on the long fronts of 54 and 56 are offset towards the doors.
// The optician at 57 is distinct from the existing eyewear display at 50A.
export function arcadesWindow([, streetName, , x, z]: Shop) {
  return streetName === 'Bondgenotenlaan' && arcadesDisplays.some((site) => Math.hypot(site.x - x, site.z - z) < 1.94);
}
export function arcadesUpper(x: number, z: number) {
  return arcadesDisplays.some((site) => x === site.x && z === site.z);
}
export function arcadesCorridor(street: string, x: number, z: number) {
  return (
    street === 'Bondgenotenlaan' &&
    arcadesDisplays.some((site) => Math.abs(site.x - x) < 0.04 && Math.abs(site.z - z) < 0.04)
  );
}

// The display at H&M extends under the next bay. Bellerose keeps its
// separate walk-in room with the opening beneath the second stone arch.
export function galleryWindow([, streetName, , x, z]: Shop) {
  return streetName === 'Bondgenotenlaan' && galleryDisplays.some((site) => Math.hypot(site.x - x, site.z - z) < 1);
}
export function galleryUpper(x: number, z: number) {
  return galleryDisplays.some((site) => x === site.x && z === site.z);
}
export function galleryCorridor(street: string, x: number, z: number) {
  return (
    street === 'Bondgenotenlaan' &&
    galleryDisplays.some((site) => Math.abs(site.x - x) < 0.04 && Math.abs(site.z - z) < 0.04)
  );
}
