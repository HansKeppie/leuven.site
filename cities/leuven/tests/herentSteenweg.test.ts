import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { toX, toZ } from '../../../shared/geo.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';

const dir = 'cities/leuven/static/game/';
type Shop = [string, string, string, number, number, number, number];
const windows: Shop[] = JSON.parse(readFileSync(dir + 'windows.json', 'utf8'));
const near = (shop: Shop, lon: number, lat: number) => Math.hypot(shop[3] - toX(lon), shop[4] - toZ(lat));

it('replaces the closed shoe shop at Mechelsesteenweg 543 with Bakkerij Vleugels', () => {
  // Address register point for Mechelsesteenweg 543, 3020 Herent.
  expect(windows.some(([name]) => name === '100Poot')).toBe(false);
  const shops = windows.filter(([name, street]) => name === 'Bakkerij Vleugels' && street === 'Mechelsesteenweg');
  expect(shops).toEqual([['Bakkerij Vleugels', 'Mechelsesteenweg', 'bakery', -2395.78, -3215.46, -1.288, 8.8]]);
  expect(near(shops[0], 4.6665096038341751, 50.908730899156261)).toBeLessThan(6);
});

it('places Optiek De Groeve on the street wall of Mechelsesteenweg 478–480', () => {
  // Address register point for Mechelsesteenweg 478, 3020 Herent. The
  // window sits on the 15.2 m wall facing the road, 6 m from the point.
  const shops = windows.filter(([name]) => name === 'Optiek De Groeve');
  expect(shops).toEqual([['Optiek De Groeve', 'Mechelsesteenweg', 'optician', -2221.8, -3010.05, 2.3446, 8.8]]);
  expect(near(shops[0], 4.6688590547895314, 50.906827776173)).toBeLessThan(6.5);
});

it('draws both Herent windows with their names', async () => {
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    for (const name of ['Bakkerij Vleugels', 'Optiek De Groeve']) {
      const shop = shops.find((s) => s[0] === name && s[1] === 'Mechelsesteenweg');
      expect(shop?.[1]).toBe('Mechelsesteenweg');
      expect(hasDisplay(shop![3], shop![4])).toBe(true);
    }
  } finally {
    vi.unstubAllGlobals();
  }
});
