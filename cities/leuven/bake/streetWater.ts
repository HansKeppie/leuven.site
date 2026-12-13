import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { SurfaceTriangles } from '../../../shared/streetGround.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import type { Detail } from '../../../shared/livingCity.ts';
import type { WalkGrid } from '../../../shared/game.ts';

export type StreetProp = [string, number, number, number];

// The 1.5 m walk grid can put both sides of a quay in the same cell.
// Use the actual water faces and the same walkable bridge decks as Traversal.
export function readStreetWater(directory: string) {
  const ground = join(directory, 'g');
  const points: number[] = [];
  const decks = gunzipSync(readFileSync(join(directory, 'bridge-decks.bin.gz')));
  const supports = Array.from(new Float32Array(Uint8Array.from(decks).buffer));
  for (const file of readdirSync(ground)) {
    const tile = /^(-?\d+)_(-?\d+)\.bin\.gz$/.exec(file);
    if (!tile) continue;
    const cx = Number(tile[1]) * 1000 + 500, cz = -Number(tile[2]) * 1000 - 500;
    const { s } = decodeTile(Uint8Array.from(gunzipSync(readFileSync(join(ground, file)))).buffer);
    // Material 20 is the pier top. Seawall faces do not support props.
    for (let j = 0; j < (s.bi?.length ?? 0); j += 3) {
      if (s.ba[4 * s.bi[j]] !== 20) continue;
      for (let k = j; k < j + 3; k++) {
        const i = s.bi[k] * 4;
        supports.push(cx + s.bp[i] / 16, cz + s.bp[i + 2] / 16, s.bp[i + 1] / 16);
      }
    }
    for (const vertex of s.wi ?? []) {
      const i = vertex * 4;
      points.push(cx + s.wp[i] / 16, cz + s.wp[i + 2] / 16, s.wp[i + 1] / 16);
    }
  }
  return streetSupport(new SurfaceTriangles(new Float32Array(points)), new SurfaceTriangles(new Float32Array(supports)));
}

export function streetSupport(water: SurfaceTriangles, decks: SurfaceTriangles) {
  function dry(x: number, z: number) {
    const level = water.elevation(x, z);
    return level === undefined || (decks.elevation(x, z) ?? -Infinity) > level;
  }

  // Local X follows the frame. Check each contact, even when the centre is dry.
  function supported(x: number, z: number, yaw: number, along: number, out: number) {
    return dry(x + along * Math.cos(yaw) + out * Math.sin(yaw), z - along * Math.sin(yaw) + out * Math.cos(yaw));
  }
  function prop([kind, x, z, degrees]: StreetProp) {
    if (kind === 'wall-lamp') return true; // Supported by surveyed masonry.
    const yaw = degrees * Math.PI / 180;
    if (!dry(x, z)) return false;
    if (kind === 'bike') {
      return supported(x, z, yaw, -.55, 0) && supported(x, z, yaw, .56, 0) && supported(x, z, yaw, -.223, .19);
    }
    if (kind === 'barrier') return [-.61, .61].every(u => [-.27, 0, .27].every(v => supported(x, z, yaw, u, v)));
    return true;
  }
  function detail([kind, x, z, yaw, seed]: Detail) {
    if (kind === 'river') return true; // Water birds and ripples.
    if (!dry(x, z)) return false;
    if (kind === 'bank') return [-.96, 0, .96].every(u => supported(x, z, yaw, u, -.24));
    if (kind === 'paving') return supported(x, z, yaw, 0, [.68, 0, -.47, -.81][seed % 4]);
    return true;
  }
  return { dry, prop, detail };
}

export function groundDetails(rows: Detail[], support: ReturnType<typeof streetSupport>, nav: WalkGrid) {
  const result: Detail[] = [];
  const round = (n: number) => Math.round(n * 100) / 100;
  for (const row of rows) {
    if (support.detail(row)) {
      result.push(row);
      continue;
    }
    const [kind, x, z, yaw, seed] = row;
    if (kind !== 'bank') continue;
    // The survey transect points inland. Only adjust within one walk cell.
    for (let d = .25; d <= 1.5; d += .25) {
      const px = round(x + d * Math.sin(yaw)), pz = round(z + d * Math.cos(yaw));
      const moved: Detail = [kind, px, pz, yaw, seed];
      if (!nav.positionOpen({ x: px, z: pz }) || !support.detail(moved)) continue;
      result.push(moved);
      break;
    }
  }
  return result;
}
