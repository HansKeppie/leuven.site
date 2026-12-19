import { leuvenDecks } from '../../../shared/bridgeApproaches.ts';
import { sampleStreetTerrain, type HeightGrid } from '../../../shared/streetGround.ts';

export interface DeckTerrain extends HeightGrid {
  heights: Float32Array<ArrayBuffer>;
}

// Only transfer the height grid. The renderer keeps sampling its own
// copy as tiles arrive, and the rest of the city metadata stays there.
export function deckTerrain({ city, cell, gx0, gn0, gw, gh }: HeightGrid, data: Float32Array): DeckTerrain {
  return { city, cell, gx0, gn0, gw, gh, heights: data.slice() };
}

export function fitDecks(buffer: ArrayBuffer, grid: DeckTerrain) {
  const upper: number[] = [];
  const ground = (x: number, z: number) => sampleStreetTerrain(grid, grid.heights, x, z);
  const road = leuvenDecks(new Float32Array(buffer), ground, upper);
  return { road, ring: Float32Array.from(upper) };
}

export type StreetDecks = ReturnType<typeof fitDecks>;
