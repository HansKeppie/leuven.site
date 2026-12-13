import { Neighbourhood } from '../../../shared/livingCity.ts';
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
  for (const shop of shops) index.add(shop[3], shop[4], shop);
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
