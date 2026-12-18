import { belleVueLamp, fomarLamp } from '../../../shared/fittedFronts.ts';
import type { createStreetProp } from './art.ts';

export type StreetProp = [
  Parameters<typeof createStreetProp>[0],
  number,
  number,
  number,
  ('waversebaan' | 'belleVue')?,
];

// Resolve the surveyed lamp positions before testing distance. The fittings
// have their own models but still contribute to the street lighting.
export function placeLamp(p: StreetProp) {
  const [kind, x, z] = p;
  if (kind !== 'lamp' && kind !== 'wall-lamp') return;
  if (kind === 'lamp' && x === -741.5 && z === 2180.15) {
    p[1] = fomarLamp.x;
    p[2] = fomarLamp.z;
    p[4] = 'waversebaan';
  } else if (kind === 'lamp' && x === 1276.94 && z === -59.55) {
    p[1] = belleVueLamp.x;
    p[2] = belleVueLamp.z;
    p[4] = 'belleVue';
  }
  // Put the lamp south of Bondgenotenlaan behind the curved kerb.
  if (x === 996.03 && z === -141.4) {
    p[1] = 993.46;
    p[2] = -140.74;
  }
  const u = 0.969 * (x - 954.3) - 0.246 * (z + 140.7),
    v = 0.246 * (x - 954.3) + 0.969 * (z + 140.7);
  if (u > 6 && u < 106 && v > -57 && v < 48) p[0] = 'column';
}

// The 85 m square on each side stays inside the larger square until
// the player moves more than 24 m on either axis. Preserve file order
// and original indices for tied light distances and parked bicycle IDs.
export function nearbyProps(props: readonly StreetProp[]) {
  const radius = 85,
    margin = 24;
  let cx = Infinity,
    cz = Infinity;
  const candidates: number[] = [];
  const visible: number[] = [];
  return (x: number, z: number, missing: ReadonlySet<number>): readonly number[] => {
    if (Math.abs(x - cx) > margin || Math.abs(z - cz) > margin) {
      cx = x;
      cz = z;
      candidates.length = 0;
      for (let i = 0; i < props.length; i++) {
        const p = props[i];
        if (Math.abs(p[1] - cx) <= radius + margin && Math.abs(p[2] - cz) <= radius + margin) candidates.push(i);
      }
    }
    visible.length = 0;
    for (let j = 0; j < candidates.length; j++) {
      const i = candidates[j],
        p = props[i];
      if (Math.abs(p[1] - x) <= radius && Math.abs(p[2] - z) <= radius && !missing.has(i)) visible.push(i);
    }
    return visible;
  };
}
