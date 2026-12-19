import { fitCoarseBuildings, type CoarseTile } from './coarseBuildings.ts';
/** Fetches and decodes tiles off the main thread. */
import { fitDecks, type DeckTerrain } from './bridgeDecks.ts';
import { decodeTile } from './codec.ts';
import { drapeOverlay } from './drapeOverlay.ts';
import { streetBlocks } from './streetBlocks.ts';
import { roofNormals } from './roofNormals.ts';
const post = postMessage as unknown as (m: unknown, t?: Transferable[]) => void;
onmessage = async (e: MessageEvent<{ coarse?: CoarseTile; trace?: boolean; id: number; url: string; decks?: DeckTerrain; streetOverlay?: boolean; blockTileSize?: number; roofs?: 'render' | 'collision' }>) => {
  const { id, url, streetOverlay, roofs } = e.data;
  try {
    const request = e.data.trace ? performance.now() : 0;
    const r = await fetch(url);
    if (!r.ok) throw new Error(String(r.status));
    if (e.data.decks) {
      const s = fitDecks(await r.arrayBuffer(), e.data.decks);
      post({ id, s }, [s.road.buffer, s.ring.buffer]);
      return;
    }
    const data = await r.arrayBuffer();
    const decode = e.data.trace ? performance.now() : 0;
    const { head, s } = decodeTile(data, !!roofs);
    if (e.data.coarse) fitCoarseBuildings(s, e.data.coarse);
    if (streetOverlay) Object.assign(s, drapeOverlay(s));
    if (roofs === 'render') {
      const normal = roofNormals(s.p, s.a, s.i);
      if (normal) s.roofNormals = normal;
    }
    if (e.data.blockTileSize) {
      // Ground overlays paint land use, then sidewalks, then the carriageway.
      // Regrouping triangles by bounds changes that order across block edges.
      for (const prefix of ['', 'b']) {
        const indices = s[prefix + 'i'];
        if (!indices) continue;
        const bounds = streetBlocks(s[prefix + 'p'], indices, e.data.blockTileSize);
        if (bounds) s[prefix + 'Blocks'] = bounds;
      }
    }
    delete s.mapDy;
    let bytes = 0;
    const buffers = Object.values(s).map((a: ArrayBufferView) => {
      bytes += a.byteLength;
      return a.buffer as ArrayBuffer;
    });
    const timing = e.data.trace ? { origin: performance.timeOrigin, request, decode, done: performance.now() } : undefined;
    post({ id, head, s, bytes, timing }, buffers);
  } catch (err) {
    post({ id, error: String(err) });
  }
};
