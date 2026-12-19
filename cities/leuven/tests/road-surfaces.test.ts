import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { stationJunction } from '../../../shared/martelarenplein.ts';
import { drapeOverlay } from '../../../web/src/engine/drapeOverlay.ts';

type Triangles = {
  positions: Int16Array | Float32Array;
  attributes: Uint8Array;
  indices: Uint16Array | Uint32Array;
  surfaces?: Uint8Array;
  scale: number;
};

function surfaceAt(mesh: Triangles, x: number, z: number, material: number) {
  const { positions, attributes, indices, surfaces, scale } = mesh;
  // Later triangles paint over earlier ones in the same overlay.
  for (let i = indices.length - 3; i >= 0; i -= 3) {
    const a = 4 * indices[i], b = 4 * indices[i + 1], c = 4 * indices[i + 2];
    if (attributes[a] !== material) continue;
    const ax = positions[a] * scale, az = positions[a + 2] * scale;
    const bx = positions[b] * scale - ax, bz = positions[b + 2] * scale - az;
    const cx = positions[c] * scale - ax, cz = positions[c + 2] * scale - az;
    const det = bx * cz - bz * cx;
    if (Math.abs(det) < .001) continue;
    const u = ((x - ax) * cz - (z - az) * cx) / det;
    const v = (bx * (z - az) - bz * (x - ax)) / det;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const across = (1 - u - v) * attributes[a + 1] + u * attributes[b + 1] + v * attributes[c + 1];
    const packed = surfaces?.[indices[i]] ?? 0;
    return across <= 127.5 ? packed & 15 : packed >> 4;
  }
}

const overlays = new Map<string, Triangles>();
function wearingCourse(x: number, z: number, material: number, far = false) {
  const size = far ? 4000 : 1000;
  const tx = Math.floor(x / size), ty = Math.floor(-z / size);
  const name = `${far ? 'f' : 'g'}/${tx}_${ty}.bin.gz`;
  let mesh = overlays.get(name);
  if (!mesh) {
    const archive = gunzipSync(readFileSync(join(tilesDir(), name)));
    const { s } = decodeTile(Uint8Array.from(archive).buffer);
    if (far) {
      mesh = { positions: s.op, attributes: s.oa, indices: s.oi, surfaces: s.osurface, scale: 1 / 16 };
    } else {
      const draped = drapeOverlay(s)!;
      mesh = { positions: draped.qp, attributes: draped.qa, indices: draped.qi, surfaces: draped.qsurface, scale: 32767 / 16 };
    }
    overlays.set(name, mesh);
  }
  return surfaceAt(mesh, x - (tx + .5) * size, z + (ty + .5) * size, material);
}

describe.skipIf(tilesCity() !== 'leuven')('Leuven road surface data', () => {
  const asphalt = 1, pavers = 2, setts = 3, concrete = 4, gravel = 5, dirt = 6, inferred = 0;
  it('carries asphalt and the mapped sidewalk materials through all seven Bondgenotenlaan ways', () => {
    // OSM extract of 7 December 2026. Sample the centreline and both sidewalk strips.
    const probes = [
      [289.284, 32.226, 1.113, 4.412, inferred],
      [423.802, -2.147, 1.131, 4.407, inferred], // Left sidewalk crosses the tile boundary at z = 0.
      [500.052, -21.726, 1.198, 4.390, asphalt],
      [538.410, -32.089, 1.173, 4.396, pavers],
      [573.458, -41.445, 1.174, 4.396, asphalt],
      [630.712, -56.726, 1.173, 4.396, pavers],
      [832.041, -109.452, 1.129, 4.408, pavers],
    ];
    for (const [x, z, dx, dz, sidewalk] of probes) {
      expect(wearingCourse(x, z, 30), `carriageway near x=${x}`).toBe(asphalt);
      expect(wearingCourse(x + dx, z + dz, 27), `left sidewalk near x=${x}`).toBe(sidewalk);
      expect(wearingCourse(x - dx, z - dz, 27), `right sidewalk near x=${x}`).toBe(sidewalk);
    }
  });

  it('keeps the three road ribbons at Martelarenplein distinct from the paved plaza', () => {
    // Both concrete legs need the station asphalt finish. They straddle
    // the x=1000 tile seam. The western approach already carries asphalt.
    const road = (east: number, south: number) => wearingCourse(
      stationJunction.x + 0.968 * east + 0.251 * south,
      stationJunction.z - 0.251 * east + 0.968 * south,
      30,
    );
    for (const south of [-61, -32, -9, 9, 16, 25, 45]) {
      for (const east of [-2.4, 0, 2.4]) expect(road(east, south)).toBe(concrete);
      for (const east of [-6.2, 6.2]) expect(road(east, south)).toBeUndefined();
    }
    for (const east of [-36, -22, -9]) {
      expect(road(east, 0)).toBe(asphalt);
      for (const south of [-6.2, 6.2]) expect(road(east, south)).toBeUndefined();
    }
    expect(road(6, 0)).toBeUndefined();
  });

  it('preserves different materials on opposite sidewalks of Vaartstraat', () => {
    expect(wearingCourse(67.189 - 3.467, -735.645 - 2.947, 27)).toBe(pavers);
    expect(wearingCourse(67.189 + 3.467, -735.645 + 2.947, 27)).toBe(asphalt);
  });

  it('preserves setts, concrete and loose aggregate on separately mapped paths', () => {
    expect(wearingCourse(-5.039, 29.858, 17)).toBe(setts); // Mechelsestraat
    expect(wearingCourse(-351.011, 359.279, 28)).toBe(concrete); // Boghe
    expect(wearingCourse(-296.975, -640.926, 28)).toBe(gravel); // Jaartallenpad
  });

  it('uses mapped finishes for plazas and surveyed traffic islands', () => {
    expect(wearingCourse(405.469, 267.079, 17)).toBe(pavers); // Herbert Hooverplein
    expect(wearingCourse(-728.522, -167.548, 17)).toBe(dirt); // OSM way 301569164
  });

  it('retains the asphalt surface in arterial overview tiles', () => {
    expect(wearingCourse(-671.386, 255.711, 30, true)).toBe(asphalt); // Kapucijnenvoer
  });
});

it('shares only identical vertices while painting coincident surfaces in order', () => {
  const quad = [0, 0, 0, 0, 0, 0, 16, 0, 16, 0, 16, 0, 16, 0, 0, 0];
  const triangles = [0, 1, 2, 0, 2, 3];
  const road = [30, 0, 24, 1, 30, 0, 24, 1, 30, 255, 24, 1, 30, 255, 24, 1];
  const { qp, qi, qsurface, qBounds } = drapeOverlay({
    bp: quad, ba: quad.map(() => 0), bi: triangles,
    op: [...quad, ...quad], oa: [...road, ...road],
    oi: [...triangles, ...triangles.map((i) => i + 4)],
    osurface: [17, 17, 17, 17, 34, 34, 34, 34],
  })!;
  expect(qp.length / 4).toBe(8);
  expect([...qBounds]).toEqual([0, 0, 0, Math.fround(16 / 32767), 0, Math.fround(16 / 32767)]);
  expect([...qi].map((i) => qsurface![i])).toEqual([17, 17, 17, 17, 17, 17, 34, 34, 34, 34, 34, 34]);
});
