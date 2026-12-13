import { binParts, binRadius } from './streetDetails.ts';
import type { Fixture } from './game.ts';

export interface MarketTerraces {
  tables: [x: number, z: number, angle: number, venueId: number, tagged: 0 | 1][];
  baskets: [x: number, z: number, nodeId: number][];
}

export const marketTerracesPath = 'game/market-terraces.json';
const tableParts = [
  { radius: .398, bottom: .733, top: .769 },
  { radius: .056, bottom: .10, top: .733 },
  { radius: .29, bottom: 0, top: .115 },
];

export function marketFixtures(data?: MarketTerraces): Fixture[] {
  if (!data) return [];
  return [
    ...data.tables.map(([x, z]) => ({ x, z, radius: .398, parts: tableParts })),
    ...data.baskets.map(([x, z]) => ({ x, z, radius: binRadius, parts: binParts })),
  ];
}
