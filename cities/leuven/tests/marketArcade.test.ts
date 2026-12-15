import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Box3, Mesh } from 'three';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { clearPath } from '../../../shared/game.ts';
import {
  brusselsestraat as gallery,
  storefrontPoint as point,
  type StreetDetails,
} from '../../../shared/streetDetails.ts';
import { drapeOverlay } from '../../../web/src/engine/drapeOverlay.ts';
import { roadMesh } from '../bake/roadMesh.ts';
import { arcadeDatum, arcadeLevels as levels, coveredGallery } from '../../../web/src/game/marketArcade.ts';
import { playableGrid } from './playableGrid.ts';

const fixtures: StreetDetails = JSON.parse(readFileSync('cities/leuven/static/game/street-details.json', 'utf8'));
const front = fixtures.centralStorefronts!.find((s) => s.id === 'lottery-shop')!,
  side = front.corner!;
const nav = playableGrid();
it('aligns the bevel between the market window and the arcade on Brusselsestraat', () => {
  for (const [a, b] of [
    [front, side],
    [side, gallery],
  ]) {
    const l = point(a, a.width / 2, 0),
      r = point(b, -b.width / 2, 0);
    expect(Math.hypot(l.x - r.x, l.z - r.z)).toBeLessThan(0.1);
  }
  expect(levels.windows[0][0]).toBeGreaterThan(levels.head);
  expect(levels.windows[1][0]).toBeGreaterThan(levels.windows[0][0] + levels.windows[0][1] + 0.9);
  expect(levels.windows[1][0] + levels.windows[1][1]).toBeLessThan(levels.top);
});
it('keeps the covered footway and all three exits clear between solid piers', () => {
  const path = [
    point(front, -1.7, 1.56),
    point(front, 1.9, 1.56),
    point(side, -1.37, 1.68),
    point(side, 1.33, 1.68),
    point(gallery, -4.88, 1.62),
    point(gallery, 4.92, 1.62),
  ];
  for (let i = 1; i < path.length; i++) expect(clearPath(nav, path[i - 1], path[i])).toBe(true);
  for (const x of gallery.piers) expect(nav.positionOpen(point(gallery, x, gallery.depth))).toBe(false);
  for (const x of [-3.04, 0, 3.04]) expect(clearPath(nav, point(gallery, x, 1.62), point(gallery, x, 4.7))).toBe(true);
  for (const wall of [side, front]) expect(nav.positionOpen(point(wall, 0, 0.52))).toBe(false);
});
it.runIf(tilesCity() === 'leuven' && existsSync(join(tilesDir(), 'g/-1_-1.bin.gz')))(
  'seats all 16 base corners on the rendered triangles and keeps the roof at 44.75 m',
  () => {
    const height = readStreetGround(tilesDir());
    const paving = roadMesh([-500], [500], false, drapeOverlay);
    const model = coveredGallery(height);
    model.position.y = arcadeDatum;
    expect(new Box3().setFromObject(model).max.y).toBeCloseTo(44.75, 5);
    const feet = new Set<string>();
    for (const mesh of model.children) {
      if (!(mesh instanceof Mesh)) continue;
      const v = mesh.geometry.getAttribute('position');
      for (let i = 0; i < v.count; i++) {
        if (v.getY(i) >= 0 || v.getZ(i) < 2) continue;
        const p = point(gallery, v.getX(i), v.getZ(i));
        expect(arcadeDatum + v.getY(i)).toBeCloseTo(paving.elevation(p.x, p.z)!, 4);
        feet.add(v.getX(i).toFixed(3) + ',' + v.getZ(i).toFixed(3));
      }
    }
    for (const x of gallery.piers) {
      for (const a of [-0.325, 0.325]) for (const d of [-0.33, 0.33])
        expect(feet.has((x + a).toFixed(3) + ',' + (gallery.depth + d).toFixed(3))).toBe(true);
    }

    // Include both arch thresholds and cross the terrain diagonal near the middle.
    for (const direction of [-1, 1]) {
      let last = 0;
      for (let i = -107; i <= 107; i++) {
        const p = point(gallery, direction * i * 0.05, 1.62);
        const y = height(p.x, p.z);
        expect(nav.positionOpen(p)).toBe(true);
        expect(y).toBeCloseTo(paving.elevation(p.x, p.z)!, 4);
        if (last) {
          expect((last - y) * direction).toBeGreaterThan(0);
          expect(Math.abs(last - y)).toBeLessThan(0.002);
        }
        last = y;
      }
    }
  },
);
