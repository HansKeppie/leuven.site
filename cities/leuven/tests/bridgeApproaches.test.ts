import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { decodeHeight, decodeTile } from '../../../shared/tileCodec.ts';
import { sampleStreetTerrain, SurfaceTriangles } from '../../../shared/streetGround.ts';
import { approachDecks, approachTile, bridgePath } from '../../../shared/bridgeApproaches.ts';
import { bankPaths, bridgeSurvey } from '../../../shared/bridgeSurvey.ts';
import { TrafficTile } from '../../../web/src/engine/trafficRoads.ts';
import { playableGrid } from './playableGrid.ts';

describe.runIf(tilesCity() === 'leuven')('Approaches above water', () => {
  const read = (name: string) => Uint8Array.from(gunzipSync(readFileSync(join(tilesDir(), name + '.bin.gz')))).buffer;
  function ground() {
    const meta = JSON.parse(readFileSync(join(tilesDir(), 'meta.json'), 'utf8'));
    const heights = Float32Array.from(decodeHeight(read('height'), meta.gw, meta.gh), (q) => q / 16);
    const terrain = (x: number, z: number) => sampleStreetTerrain(meta, heights, x, z);
    return { terrain, meta };
  }
  it('sends identical approach triangles to WebGL and walking physics, changing only the underside of the Rechtestraat bridge', () => {
    const { meta, terrain } = ground();
    const points: number[] = [];
    for (const [tx, ty] of meta.tiles.g) {
      const { s } = decodeTile(read('g/' + tx + '_' + ty));
      if (!s.si) continue;
      const p = s.sp.slice(),
        i = s.si,
        cx = 1000 * tx + 500,
        cz = -1000 * ty - 500;
      approachTile(s, cx, cz, terrain);
      if (tx === -1 && ty === -1) {
        const bottom = new Set([
          '-260.5625,897.5625,22.25',
          '-261.125,900.125,22.25',
          '-256.1875,898.625,22.3125',
          '-256.8125,901.125,22.3125',
        ]);
        let moved = 0;
        for (let j = 0; j < p.length; j += 4) {
          if (!bottom.has([cx + p[j] / 16, cz + p[j + 2] / 16, p[j + 1] / 16].join(','))) continue;
          p[j + 1] += 6;
          moved++;
        }
        expect(moved).toBe(8);
      }
      expect(s.sp.subarray(0, p.length)).toEqual(p);
      expect(s.si.subarray(0, i.length)).toEqual(i);
      if (s.si === i) continue;
      expect(s.sp.length).toBe(s.sa.length);
      expect(s.ssurface.length * 4).toBe(s.sp.length);
      for (const index of s.si.subarray(i.length)) {
        const k = index * 4;
        if (s.sa[k] === 38 || s.sa[k] === 21) continue;
        points.push(cx + s.sp[k] / 16, cz + s.sp[k + 2] / 16, s.sp[k + 1] / 16);
      }
    }
    const original = new Float32Array(read('bridge-decks')),
      rendered = approachDecks(original, terrain);
    const extra = rendered.subarray(original.length);
    expect(extra.length).toBe((557 + 2) * 18); // Both wings beside the narrow Rechtestraat ramp.
    expect(points.length).toBe(extra.length);
    function triangles(p: number[] | Float32Array) {
      const triangles: string[] = [];
      for (let i = 0; i < p.length; i += 9) triangles.push(p.slice(i, i + 9).join(','));
      return triangles.sort();
    }
    expect(triangles(extra)).toEqual(triangles(points));
    expect(rendered.subarray(0, original.length)).toEqual(original);
  });
  it('carries the west landing to both sides of Rechtestraat without a step at the front door', () => {
    const { terrain } = ground();
    const { s } = decodeTile(read('g/-1_-1'));
    approachTile(s, -500, 500, terrain);
    const mesh = new TrafficTile(-500, 500, { ...s, op: undefined, oi: undefined });
    const floor = readStreetGround(tilesDir());
    const nav = playableGrid();
    expect(floor(-261.67, 900.24)).toBeCloseTo(22.81, 2);
    expect(nav.positionOpen({ x: -262.24, z: 899.88 })).toBe(true);
    let largestStep = 0,
      gap = 0;
    for (let i = 0; i <= 86; i++) {
      const along = 0.66 + 0.04 * i;
      let previous: number | undefined;
      // From the oak door across both kerbs to the opposite garden wall.
      for (let j = 0; j <= 135; j++) {
        const across = j * 0.025 - 1.71;
        const x = -260.84375 - along * 0.974 + across * 0.224;
        const z = 898.875 - along * 0.224 - across * 0.974;
        const y = floor(x, z);
        gap = Math.max(gap, Math.abs(y - mesh.elevation(x, z, true)!));
        if (previous !== undefined) largestStep = Math.max(largestStep, Math.abs(y - previous));
        previous = y;
      }
    }
    expect(gap).toBeLessThan(0.0001);
    expect(largestStep).toBeLessThan(0.001);
  });
  it('samples each road or path end and its complete approach at 5 cm intervals', () => {
    const { terrain } = ground();
    const original = new Float32Array(read('bridge-decks'));
    const before = new SurfaceTriangles(original),
      after = readStreetGround(tilesDir());
    const rows = new Map(bridgeSurvey.map((row) => [row.slice(0, 3).join(','), row]));
    let ramps = 0,
      joints = 0,
      oldJump = 0,
      worst = 0;
    for (let k = 0; k + 17 < original.length; k += 18) {
      const row = rows.get(original.subarray(k + 6, k + 9).join(','));
      if (!row) continue;
      const [, , , n, , start, end] = row;
      for (const first of [true, false]) {
        const run = first ? start : end;
        if (run) ramps++;
        else joints++;
        const j = first ? k : k + (n - 2) * 18;
        // First edge B,A. Last edge D,C. Use the local tangent at bends.
        const mid = (off: number, back: boolean) =>
          back
            ? (original[j + off] + original[j + 6 + off]) * 0.5
            : (original[j + 3 + off] + original[j + 15 + off]) * 0.5;
        const x = mid(0, first),
          z = mid(1, first);
        const dx = x - mid(0, !first),
          dz = z - mid(1, !first);
        const norm = Math.hypot(dx, dz);
        let last = 0,
          old = 0;
        for (let i = -6; i <= run * 20 + 5; i++) {
          const a = x + (i * 0.05 * dx) / norm,
            b = z + (i * 0.05 * dz) / norm;
          const g = terrain(a, b),
            y = after(a, b),
            was = Math.max(g, before.elevation(a, b) ?? g);
          if (i > -6) {
            worst = Math.max(worst, Math.abs(y - last));
            if (i <= 2) oldJump = Math.max(oldJump, Math.abs(was - old));
          }
          last = y;
          old = was;
        }
      }
    }
    expect(joints).toBe(18);
    expect(ramps).toBe(486);
    expect(oldJump).toBeGreaterThan(0.68);
    expect(worst).toBeLessThan(0.015);
  });
  it('opens only the supported strip over the southern pond landing', () => {
    const { terrain } = ground();
    const { s } = decodeTile(read('g/2_-3'));
    approachTile(s, 2500, 2500, terrain);
    const drawn = new TrafficTile(2500, 2500, { ...s, op: undefined, oi: undefined });
    const floor = readStreetGround(tilesDir());
    const nav = playableGrid();
    const at = (d: number, l: number) => ({
      x: 2771.53125 + 0.04757 * d + 0.99887 * l,
      z: 2309.09375 + 0.99887 * d - 0.04757 * l,
    });
    let worst = 0;
    for (let i = -19; i <= 115; i++) {
      for (const l of [-0.55, 0, 0.55]) {
        const p = at(i / 20, l);
        expect(nav.positionOpen(p), JSON.stringify(p)).toBe(true);
        const deck = drawn.elevation(p.x, p.z, true)!;
        worst = Math.max(worst, Math.abs(floor(p.x, p.z) - deck));
      }
    }
    expect(worst).toBeLessThan(0.0001);
    for (const l of [-0.6, 0.6]) expect(nav.positionOpen(at(2, l))).toBe(false);
  });
  it('allows the short links over water cells without opening the whole bank', () => {
    const nav = playableGrid();
    expect(bankPaths.length).toBe(45);
    for (const [x, z, c, s, reach] of bankPaths) {
      for (let d = -0.32; d < reach; d += 0.05) {
        const p = { x: x + c * d, z: z + s * d };
        expect(nav.positionOpen(p), JSON.stringify(p)).toBe(true);
      }
    }
    expect(bridgePath({ x: -355.06, z: 192.6 })).toBe(true);
    expect(bridgePath({ x: -353.06, z: 192.6 })).toBe(false);
  });
});
