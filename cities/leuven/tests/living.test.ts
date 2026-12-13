import { streetDetail } from '../../../web/src/game/livingDetails.ts';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { readWalkGrid } from '../../../server/src/game/walkGrid.ts';
import { readStreetFixtures, readStreetLayouts } from '../../../server/src/game/streetFixtures.ts';
import { tilesDir } from '../../../server/src/core/load.ts';
import { footprints, dimensions, Neighbourhood } from '../../../shared/livingCity.ts';
import { furniture } from '../../../web/src/game/livingCity.ts';

const root = 'cities/leuven/static';
const sites = readStreetLayouts(root).living!;
const navFile = join(tilesDir(), 'game-nav.json');
it('covers the market, Bondgenotenlaan and Kessel-Lo with separated fixtures', () => {
  const index = new Neighbourhood<ReturnType<typeof footprints>[number]>();
  for (const site of sites) {
    const parts = footprints(site);
    for (const f of parts)
      for (const p of index.near(f.x, f.z, 4))
        if (Math.hypot(f.x - p.x, f.z - p.z) < f.radius + p.radius) throw Error('overlap ' + site);
    for (const f of parts) index.add(f.x, f.z, f);
  }
  for (const [x, z, r] of [
    [-85, 195, 103],
    [517, -20, 85],
    [1250, -280, 135],
  ])
    expect(
      sites.some(([, a, b]) => Math.hypot(a - x, b - z) < r),
      String(x),
    ).toBe(true);
});
it('renders each fixture variant with finite geometry', () => {
  for (const kind of Object.keys(dimensions) as (keyof typeof dimensions)[])
    for (const i of kind === 'car' ? [0, 1, 2, 3] : [0, 1]) {
      const model = furniture(kind, i);
      model.computeBoundingSphere();
      expect(model.boundingSphere!.radius).toBeGreaterThan(0);
      model.dispose();
    }
});
it.skipIf(!existsSync(navFile))('blocks solids and keeps a walking strip behind them', () => {
  const nav = readWalkGrid(navFile, readStreetFixtures(root));
  for (const [kind, x, z, yaw] of sites) {
    const offset = dimensions[kind][1] / 2 + 0.72;
    if (
      nav.positionOpen({ x, z }) ||
      !nav.positionOpen({ x: x - offset * Math.sin(yaw), z: z - offset * Math.cos(yaw) })
    )
      throw Error('clearance ' + [kind, x, z]);
  }
});

it('includes every furniture family in the playable area', () => {
  expect([...new Set(sites.map((s) => s[0]))].sort()).toEqual(Object.keys(dimensions).sort());
});

it('merges street furniture and mixed triangle lists in every district', () => {
  for (const kind of ['ends', 'scraps', 'hardware', 'leaves', 'toy', 'bags', 'bank', 'river',
    'lantern', 'dock', 'suitcase', 'niche', 'paving', 'wall', 'crossing', 'bump', 'signal', 'tree'] as const)
    for (let variant = 0; variant < 4; variant++) {
      const g = streetDetail(kind, variant);
      for (const key of ['normal', 'position']) expect(g.getAttribute(key).array.every(Number.isFinite)).toBe(true);
      g.dispose();
    }
});

it('locates local furniture within the corresponding districts', async () => {
  const { district } = await import('../../../shared/livingCity.ts');
  for (const [kind, area] of [
    ['stack', 'oude'],
    ['picnic', 'arenberg'],
    ['hedge', 'kessel'],
    ['taxi', 'station'],
  ]) {
    expect(
      sites.some(([k, x, z]) => k === kind && district(x, z) === area),
      kind,
    ).toBe(true);
  }
  expect(district(517, -20)).toBe('bond');
  expect(district(350, 290)).toBe('tiense');
  expect(district(32, 42)).toBe('grote');
  expect(district(220, -885)).toBe('vaart');
});

it('keeps detailed vehicles grounded and limits geometry at street distance', () => {
  for (const kind of ['car', 'bike', 'van', 'taxi', 'cargo', 'fallen', 'rack'] as const) {
    for (const variant of kind === 'car' ? [0, 1, 2, 3] : [0, 1]) {
      const near = furniture(kind, variant, true);
      const far = furniture(kind, variant, false);
      for (const model of [near, far]) {
        model.computeBoundingBox();
        expect(Math.abs(model.boundingBox!.min.y), kind).toBeLessThan(0.015);
        for (const key of ['normal', 'position', 'finishKind'])
          expect(model.getAttribute(key).array.every(Number.isFinite), kind).toBe(true);
        expect(model.getAttribute('finishKind').count).toBe(model.getAttribute('position').count);
        expect(model.index!.array.every((i) => i < model.getAttribute('position').count)).toBe(true);
      }
      expect(near.index!.count / 3, kind).toBeLessThan(24000);
      expect(far.index!.count, kind).toBeLessThan(near.index!.count * 0.5);
      near.dispose();
      far.dispose();
    }
  }
});
