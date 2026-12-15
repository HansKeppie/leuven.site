import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { Mesh } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import {
  abbeySeats,
  abbeySites,
  abbeyView,
  abbeyTower,
  dyke,
  dykeTrees,
  pondSites,
  pondFooting,
  shade,
} from '../../../shared/parkabdij.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { SurfaceTriangles } from '../../../shared/streetGround.ts';
import { landmarks } from '../../../web/src/game/guide.ts';
import { roofClearance } from '../../../web/src/game/roofClearance.ts';
import { Path } from '../../../web/src/game/routes.ts';
import { playableGrid } from './playableGrid.ts';

it('reaches the viewpoint along the public pond walk from both the railway and the abbey drive', () => {
  const nav = playableGrid();
  // Follow the outer route in the abbey's walking guide (6 to 8).
  // The dykes across the ponds are not needed to reach the marker.
  const path = new Path([
    [955.62, 1724.01],
    [955.05, 1736.17],
    [954.22, 1742.5],
    [952.07, 1758.28],
    [934.33, 1844.14],
    [919.52, 1926.82],
    [923.31, 1941.22],
    [937.95, 1950.34],
    ...dyke,
    [1509.66, 1918.04],
    [1585.69, 1913.99],
    [1607.41, 1913.68],
    [1739.24, 1881.43],
    [1764.58, 1872.95],
    [1766.67, 1869.34],
    [1736.09, 1830.13],
    [1702.65, 1791.54],
    [1690.49, 1775.61],
    [1677.11, 1758.91],
    [1675.76, 1756.52],
    [1670.34, 1748.62],
    [1669.03, 1741.72],
    [1666.34, 1728.66],
  ]);
  expect(path.length).toBeGreaterThan(1249);
  for (let d = 0; d < path.length; d += 0.1)
    for (const side of [-0.4, 0, 0.4]) {
      const p = path.at(d, side);
      if (!nav.positionOpen(p)) throw Error('Blocked at ' + [d, p.x, p.z]);
    }
  const destination = landmarks.find(([name]) => name === 'Abdij van Park');
  expect(destination?.slice(1, 4)).toEqual([abbeyView.x, abbeyView.z, abbeyView.yaw]);
  expect(pondFooting(abbeyView.x, abbeyView.z)).toBe('path');
  expect(pondFooting(abbeyView.x, abbeyView.z - 3)).toBe('grass');
  expect(nav.positionOpen({ x: 1180, z: 1925 })).toBe(false);
  for (const seat of abbeySeats.filter((s) => s.reserved)) {
    expect(nav.positionOpen(seat)).toBe(false);
    expect(nav.positionOpen({ x: seat.x + Math.sin(seat.yaw) * 1.53, z: seat.z + Math.cos(seat.yaw) * 1.53 })).toBe(
      true,
    );
  }
});

it.runIf(tilesCity() === 'leuven')(
  'plants the dyke on dry ground and roots each reed and lily patch in the correct pond',
  () => {
    const dir = tilesDir();
    const floor = readStreetGround(dir);
    const { s } = decodeTile(Uint8Array.from(gunzipSync(readFileSync(join(dir, 'g/1_-2.bin.gz')))).buffer);
    const xyz = [];
    for (const i of s.wi) xyz.push(1500 + s.wp[4 * i] / 16, 1500 + s.wp[4 * i + 2] / 16, s.wp[4 * i + 1] / 16);
    const water = new SurfaceTriangles(Float32Array.from(xyz));
    const trees = dykeTrees(new Int16Array(0), floor);
    expect(trees.length).toBe(shade.length * 4);
    for (let i = 0; i < trees.length; i += 4) {
      const x = 1500 + trees[i] / 16,
        z = 1500 + trees[i + 2] / 16;
      expect(water.elevation(x, z)).toBeUndefined();
      expect(Math.abs(floor(x, z) - trees[i + 1] / 16)).toBeLessThan(0.041);
    }
    const wet = new Set<number>();
    for (const site of [...abbeySites(floor), ...pondSites(floor)]) {
      if (site.name === 'Parkabdij') continue;
      const level = water.elevation(site.x, site.z);
      if ('y' in site && (site.name === 'Waterlelie' || site.name === 'Rietkraag')) {
        expect(level, [site.x, site.z].join(' ')).toBe(site.y);
        wet.add(site.y);
      } else expect(level).toBeUndefined();
    }
    expect([...wet].sort()).toEqual([26.875, 28.375]);
  },
);

it('follows the lantern, pavilion and brick garden wing for gliding while leaving the court and pond clear', async () => {
  const data = readFileSync('cities/leuven/static/game/Parkabdij.glb');
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, '');
  for (const { name } of [...abbeySites(() => 0), ...pondSites(() => 0)])
    expect(scene.getObjectByName(name)).toBeInstanceOf(Mesh);
  const cover = roofClearance();
  cover.add((scene.getObjectByName('Parkabdij') as Mesh).geometry);
  const y = cover.finish();
  expect(y(abbeyTower.x, abbeyTower.z)).toBeCloseTo(92.824, 2);
  expect(y(1216, 1716)).toBeGreaterThan(53);
  expect(y(1185, 1750)).toBeGreaterThan(44);
  expect(y(1196, 1693)).toBe(-Infinity);
  expect(y(abbeyView.x, abbeyView.z)).toBe(-Infinity);
});
