import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it, vi } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { leuvenDecks } from '../../../shared/bridgeApproaches.ts';
import { sampleStreetTerrain } from '../../../shared/streetGround.ts';
import { decodeHeight } from '../../../shared/tileCodec.ts';
import { deckTerrain, fitDecks } from '../../../web/src/engine/bridgeDecks.ts';
import { Traversal } from '../../../web/src/game/traversal.ts';

it.runIf(tilesCity() === 'leuven')('returns identical road and upper deck heights through both worker transfers', () => {
  const read = (file: string) => Uint8Array.from(gunzipSync(readFileSync(join(tilesDir(), file + '.bin.gz')))).buffer;
  const meta = JSON.parse(readFileSync(join(tilesDir(), 'meta.json'), 'utf8'));
  const heights = Float32Array.from(decodeHeight(read('height'), meta.gw, meta.gh), (q) => q / 16);
  const input = deckTerrain(meta, heights);
  expect(input).not.toHaveProperty('tiles');
  const grid = structuredClone(input, { transfer: [input.heights.buffer] });
  expect(input.heights.length).toBe(0);
  expect(heights.length).toBe(meta.gw * meta.gh);
  const result = fitDecks(read('bridge-decks'), grid);
  const { road, ring } = structuredClone(result, { transfer: [result.road.buffer, result.ring.buffer] });
  const upper: number[] = [];
  const server = leuvenDecks(new Float32Array(read('bridge-decks')), (x, z) => sampleStreetTerrain(meta, heights, x, z), upper);
  expect(upper.length).toBeGreaterThan(0);
  expect(Buffer.compare(Buffer.from(road.buffer), Buffer.from(server.buffer, server.byteOffset, server.byteLength))).toBe(0);
  expect(Buffer.compare(Buffer.from(ring.buffer), Buffer.from(Float32Array.from(upper).buffer))).toBe(0);
});

it('ignores a late reply on a cancelled visit and still installs it on the next visit', async () => {
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', () => Promise.reject(new Error('offline')));
  try {
    const decks = Promise.resolve({ road: new Float32Array(9), ring: new Float32Array(9) });
    const first = new AbortController();
    const previous = new Traversal('one', first.signal, {}, () => 0, decks);
    first.abort();
    const current = new Traversal('one', new AbortController().signal, {}, () => 0, decks);
    await decks;
    expect([previous.heightRevision, current.heightRevision]).toEqual([0, 1]);
  } finally {
    vi.unstubAllGlobals();
  }
});
