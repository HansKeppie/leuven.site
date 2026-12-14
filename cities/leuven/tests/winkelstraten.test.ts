import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { Mesh } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir, tilesCity } from '../../../server/src/core/load.ts';
import { readStreetFixtures } from '../../../server/src/game/streetFixtures.ts';
import { cityGrid, WalkGrid, clearPath } from '../../../shared/game.ts';

import { elevation, type StreetWall } from '../../../web/src/game/winkelstraten.ts';
import { innoView } from '../../../web/src/game/wardrobe.ts';

const base = 'cities/leuven/static';
const { grid, bits } = cityGrid(Uint8Array.from(gunzipSync(readFileSync(base + '/game/leuven.bin.gz'))).buffer);
const walls = join(tilesDir(), 'walk-clearance.bin.gz');
const live = tilesCity() === 'leuven' && existsSync(walls);
const nav = new WalkGrid(
  grid,
  bits,
  readStreetFixtures(base),
  live ? gunzipSync(readFileSync(walls)) : undefined,
  live ? JSON.parse(readFileSync(join(tilesDir(), 'game-nav.json'), 'utf8')) : grid,
);

const rows: Record<string, StreetWall[]> = JSON.parse(readFileSync(base + '/game/winkelstraten.json', 'utf8'));
const wallsByStreet = Object.values(rows).flat();

it('fits continuous upper storeys along the shopping streets and their connecting corners', () => {
  expect(Object.keys(rows)).toHaveLength(11);
  expect(wallsByStreet.reduce((len, w) => len + w[3], 0)).toBeGreaterThan(7500);
  expect(new Set(wallsByStreet.map(([x, z, a]) => [x, z, a].join(','))).size).toBe(wallsByStreet.length);
  const corner = rows.Diestsestraat.filter((q) => q[5] === 'curve');
  const stores = rows.Diestsestraat.filter((q) => q[5].startsWith('Inno'));
  expect(corner.length).toBe(4);
  expect(stores.map((q) => q[5])).toEqual(['InnoWest', 'InnoEntrance', 'InnoEast']);
  function end([x, z, a, w]: StreetWall, sign: number) {
    return { x: x + sign * w * 0.5 * Math.cos(a), z: z - sign * w * 0.5 * Math.sin(a) };
  }
  for (const block of [corner, stores]) {
    for (let i = 1; i < block.length; i++) {
      const left = end(block[i - 1], 1),
        right = end(block[i], -1);
      const direct = Math.hypot(left.x - right.x, left.z - right.z);
      const reverseL = end(block[i - 1], -1),
        reverseR = end(block[i], 1);
      expect(Math.min(direct, Math.hypot(reverseL.x - reverseR.x, reverseL.z - reverseR.z))).toBeLessThan(0.002);
    }
  }
  const [x, z, a, w] = stores[1];
  const door = { x: x - w * 0.25 * Math.cos(a), z: z + w * 0.25 * Math.sin(a) };
  expect(Math.hypot(innoView.x - door.x, innoView.z - door.z)).toBeCloseTo(3.77, 1);
  expect(Math.atan2(innoView.x - door.x, innoView.z - door.z)).toBeCloseTo(innoView.yaw, 2);
  expect(nav.positionOpen(innoView)).toBe(true);
  expect(clearPath(nav, innoView, { x: door.x + Math.sin(a) * 2, z: door.z + Math.cos(a) * 2 })).toBe(true);
});
it('uses only available Blender modules and leaves the shop windows clear', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(base + '/game/Winkelstraten.glb')).buffer,
    '',
  );
  const used = new Set<string>();
  for (const row of wallsByStreet) {
    const height = 12;
    const parts: string[] = [];
    elevation(row, row[4] - height, (name, u, y, sx = 1, sy = 1) => {
      parts.push(name);
      used.add(name === 'Pleisterwerk' || name === 'Baksteen' ? 'Muur' : name);
      if (![u, y, sx, sy].every(Number.isFinite) || sx <= 0 || sy <= 0) throw Error('Bad transform for ' + row);
    });
    if (!row[6]) expect(parts).not.toContain('Huisdeur');
    if (row[5].startsWith('Inno')) expect(parts).toEqual([row[5], row[5] + 'Glas']);
  }
  for (const name of [...used, 'Paskamer']) {
    const part = scene.getObjectByName(name) as Mesh;
    expect(part?.isMesh, name).toBe(true);
    expect(part.geometry.getAttribute('color').count).toBe(part.geometry.getAttribute('position').count);
  }
  for (const part of ['Erker', 'Dakkapel', 'Klokgevel', 'Trapgevel', 'Galerij', 'Balkon'])
    expect(used.has(part), part).toBe(true);
});
