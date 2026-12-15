import { Neighbourhood } from '../../../shared/livingCity.ts';
import { canalAngle, quay } from '../../../shared/vaartkom.ts';
import { gameAsset } from './assets.ts';

// Name, street, trade, centre of the wall, yaw towards the pavement, span.
export type Shop = [string, string, string, number, number, number, number];
export async function shopSites(signal: AbortSignal) {
  let shops: Shop[] = [];
  try {
    const response = await fetch(gameAsset('windows.json'), { signal });
    if (!response.ok) throw Error('Missing shop locations');
    shops = await response.json();
  } catch (e) {
    if (!signal.aborted) console.warn('Shop windows unavailable', e);
  }
  const index = new Neighbourhood<Shop>();
  for (const shop of shops) {
    // The survey point for Florida projects onto the next block. Match
    // the two modelled windows so street posters stay off the glass.
    if (shop[1] === 'Vaartkom' && (shop[0] === 'Florida Food Bar' || shop[0] === 'Madmum')) {
      const florida = shop[0] === 'Florida Food Bar';
      const { x, z } = florida ? quay(188.903, -16.17) : quay(137.45, -15.556);
      shop.splice(3, 4, x, z, -canalAngle, florida ? 13.854 : 13.08);
    }
    index.add(shop[3], shop[4], shop);
  }
  return {
    shops,
    hasDisplay(x: number, z: number) {
      for (const [, , , a, b, yaw, w] of index.near(x, z, 7)) {
        const dx = x - a,
          dz = z - b,
          s = Math.sin(yaw),
          c = Math.cos(yaw);
        if (Math.abs(dx * s + dz * c) < 0.74 && Math.abs(dx * c - dz * s) < w * 0.5 + 0.875) return true;
      }
      return false;
    },
  };
}
export type ShopSites = ReturnType<typeof shopSites>;
