import { bondDisplays } from '../../../shared/bondWest.ts';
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
