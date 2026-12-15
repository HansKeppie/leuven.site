import { portalHeight } from '../../../shared/pieterskerk.ts';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { chapelHeight } from '../../../shared/kapel.ts';
import { denayerHeight } from '../../../shared/denayer.ts';
import { bankHeight } from '../../../shared/sportpleinpark.ts';
import { vaartstraatDeck } from '../../../shared/vaartstraatBridge.ts';
import { cycleBridgeDecks } from '../../../shared/railBridges.ts';
import { decodeHeight } from '../../../shared/tileCodec.ts';
import { PEDESTRIAN_GRADES_FILE, SurfaceTriangles, decodeFooting, footingAt, groundFinish, sampleStreetTerrain, walkingElevation, type HeightGrid } from '../../../shared/streetGround.ts';

function readAsset(path: string) {
  let bytes: Buffer;
  try {
    bytes = gunzipSync(readFileSync(path + '.gz'));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    bytes = readFileSync(path);
  }
  return Uint8Array.from(bytes).buffer;
}

export function readGroundFinish(root: string) {
  let grid: ReturnType<typeof decodeFooting>;
  try {
    grid = decodeFooting(readAsset(join(root, 'footing.bin')));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  return (x: number, z: number) => {
    const footing = footingAt(grid, x, z);
    return footing && groundFinish(footing);
  };
}

function readTriangles(root: string, name: string, leuvenBridges = false) {
  try {
    const points = new Float32Array(readAsset(join(root, name)));
    return new SurfaceTriangles(leuvenBridges ? vaartstraatDeck(cycleBridgeDecks(points)) : points);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
}

export function readStreetGround(root: string) {
  const meta: HeightGrid & { city?: string; pedestrianGrades?: boolean } = JSON.parse(readFileSync(join(root, 'meta.json'), 'utf8'));
  const elevation = Float32Array.from(
    decodeHeight(readAsset(join(root, 'height.bin')), meta.gw, meta.gh), (height) => height / 16,
  );
  const decks = readTriangles(root, 'bridge-decks.bin', meta.city === 'leuven');
  const grades = meta.pedestrianGrades ? readTriangles(root, PEDESTRIAN_GRADES_FILE) : undefined;
  return (x: number, z: number) => {
    const floor = walkingElevation(x, z, sampleStreetTerrain(meta, elevation, x, z), grades, decks);
    if (meta.city !== 'leuven') return floor;
    return portalHeight(x, z) ?? chapelHeight(x, z) ?? denayerHeight(x, z) ?? floor + bankHeight(x, z);
  };
}
