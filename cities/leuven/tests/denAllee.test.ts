import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import * as T from 'three';
import type { MarketTerraces } from '../../../shared/marketTerraces.ts';
import { storefrontPoint, type CentralStorefront } from '../../../shared/streetDetails.ts';
import { terrace } from '../../../web/src/game/terrace.ts';
import { addMarketTerraces } from '../../../web/src/game/streetPropsFinish.ts';

const market: MarketTerraces = JSON.parse(readFileSync('cities/leuven/static/game/market-terraces.json', 'utf8'));
const fronts: CentralStorefront[] = JSON.parse(
  readFileSync('cities/leuven/static/game/street-details.json', 'utf8'),
).centralStorefronts;
const site = fronts.find((f) => f.id === 'den-allee')!;

it.each([false, true])(
  'keeps the Den Allée pairs seated and the visitors’ table open after a layout change (%s)',
  (reversed) => {
    const scene = new T.Scene(),
      level = () => 0;
    const central = fronts.filter((f) => f.id !== 'schouwburg');
    const layout = addMarketTerraces(scene, level, market, reversed ? central.reverse() : central);
    const { seats } = layout;
    const assigned = seats.filter((s) => s.occupied);
    expect(assigned).toHaveLength(4);
    const room = terrace(scene, seats, level);
    for (const [along, outward] of site.terrace!.tables.slice(1)) {
      const centre = storefrontPoint(site, along, outward);
      const pair = assigned.filter((s) => Math.hypot(s.x - centre.x, s.z - centre.z) < 0.7);
      expect(pair).toHaveLength(2);
      for (const s of pair) {
        expect(s.occupied).toBe(true);
        expect(room.nearby(s)).not.toBe(s);
        const bearing = Math.atan2(centre.x - s.x, centre.z - s.z);
        expect(Math.cos(bearing - s.yaw)).toBeGreaterThan(0.98);
      }
    }
    const visitor = room.favourite!;
    expect(visitor.occupied).toBe(false);
    expect(room.nearby(visitor)).toBe(visitor);
    expect(seats.every((s) => !s.reserved || !s.occupied)).toBe(true);
    room.dispose();
    layout.dispose();
  },
);
