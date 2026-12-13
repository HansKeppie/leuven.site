import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { tilesDir } from '../../../server/src/core/load.ts';
import { readWalkGrid } from '../../../server/src/game/walkGrid.ts';
import { readStreetFixtures, readStreetLayouts } from '../../../server/src/game/streetFixtures.ts';

const city = 'cities/leuven/static';
const navFile = join(tilesDir(), 'game-nav.json');
const { mechelsestraat } = readStreetLayouts(city).details!;
const { shops, channel } = mechelsestraat!;

it('gives each surveyed storefront a named layout and source', () => {
  const identities = shops!.map(({ address, name }) => address + ':' + name);
  expect(new Set(identities).size).toBe(identities.length);
  for (const shop of shops!) {
    expect(shop.width).toBeGreaterThan(2);
    expect(shop.bearing).toBeGreaterThanOrEqual(0);
    expect(shop.bearing).toBeLessThan(360);
    expect(shop.source).toMatch(/^https?:\/\//);
  }
  expect(shops!.map(s => s.address)).toEqual(expect.arrayContaining(['2', '17', '26', '47', '73', '125', '177']));
});

it('retains the corrected shop sequence and facings around BEAUSI', () => {
  const row = new Map(shops!.map(shop => [shop.address, shop]));
  const streetRows = [
    [[16, 'LIV'], [18, 'Les Soeurs'], [20, 'Classix'], [22, 'Barba'], [26, 'Mertens Schoenen'],
      [28, 'Floris van Bommel'], [30, 'Les Tartes de Françoise'], [32, 'De Kapstok'], [34, 'Gigi'], [36, 'Elsen Kaasambacht']],
    [[17, 'Animaux Spéciaux'], [21, 'Rheine'], [23, 'De Walvis'], [25, 'Zoff'], [27, 'Toop'],
      [29, 'Nathalie Bladt'], [31, 'Ray'], [33, 'Picarto Inlijstingen']],
  ] as const;
  for (const [side, sequence] of streetRows.entries()) {
    let lastZ = Infinity;
    for (const [address, name] of sequence) {
      const shop = row.get(String(address))!;
      expect(shop.name).toBe(name);
      expect(Math.abs(shop.bearing - (side === 0 ? 225 : 45))).toBeLessThan(12);
      expect(shop.z).toBeLessThan(lastZ);
      lastZ = shop.z;
    }
  }
  expect(row.get('24A')?.name).toBe('The Grasshopper');
  expect(row.has('35')).toBe(false);
});

it.skipIf(!existsSync(navFile))('blocks entry through the shop windows and leaves a view from the street', () => {
  const nav = readWalkGrid(navFile, readStreetFixtures(city));
  for (const { x, z, width, bearing, style, name } of shops!) {
    const a = bearing * Math.PI / 180;
    const nx = Math.sin(a), nz = -Math.cos(a);
    const depth = style === 'modern' ? .69 : .77;
    expect(nav.positionOpen({ x: x + depth * nx, z: z + depth * nz }), name).toBe(false);
    const viewingSpots = [2.9, 3.4, 3.8, 4.1, 4.6, 5.1].flatMap(d =>
      [0, -.5, .5, -1.15, 1.15, -1.8, 1.8].filter(t => Math.abs(t) < width).map(t => ({
        x: x + nx * d - nz * t,
        z: z + nz * d + nx * t,
      })),
    );
    expect(viewingSpots.some(p => nav.positionOpen(p)), name).toBe(true);
  }
  for (let i = 1; i < channel.length; i++) {
    const [x, z] = channel[i - 1], [ex, ez] = channel[i];
    for (let step = 2; step < 49; step++) {
      const t = step / 50;
      expect(nav.positionOpen({ x: x + (ex - x) * t, z: z + (ez - z) * t })).toBe(true);
    }
  }
});
