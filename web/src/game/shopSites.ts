import { Neighbourhood } from '../../../shared/livingCity.ts';
import { frontPoint, ruimtevaart, trente } from '../../../shared/fittedFronts.ts';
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
    // The survey point misses both the courtyard gate and the left
    // window. Suppress the generic doors across the full brick wall.
    if (shop[3] === ruimtevaart.x && shop[4] === ruimtevaart.z) {
      const { left, right, yaw } = ruimtevaart;
      const { x, z } = frontPoint(ruimtevaart, (left + right) / 2, 0);
      index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw, right - left]);
      continue;
    }
    // Keep a single display on the corner. Index its second elevation
    // so the generic mailbox and number plate stay off the glass bricks.
    if (shop[3] === trente.x && shop[4] === trente.z) {
      shop[0] = trente.file;
      const { x, z } = frontPoint(trente, trente.left + 0.078, -4.6);
      index.add(x, z, [trente.file, 'Grasmushof', shop[2], x, z, trente.sideYaw, 9.2]);
    }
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
