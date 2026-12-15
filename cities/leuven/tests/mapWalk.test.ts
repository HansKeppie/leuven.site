import { expect, it } from 'vitest';
import { mapMarker, shopMarker } from '../../../web/src/game/guide.ts';
import { venues } from '../../../web/src/game/venues.ts';
import { churchArrival } from '../../../shared/sintMichiel.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid();
it('routes from an aerial church selection to the public steps', () => {
  const centre = { x: 36, z: 392, name: 'Sint-Michielskerk' };
  const marker = mapMarker(nav, centre);
  expect(marker).toMatchObject({ name: centre.name, x: churchArrival.x, z: churchArrival.z });
  expect(nav.positionOpen(marker)).toBe(true);
  expect(centre).toEqual({ x: 36, z: 392, name: 'Sint-Michielskerk' });
});
it('uses the actual doorway for a shop and only matches the same branch', () => {
  for (const venue of venues) {
    expect(mapMarker(nav, venue)).toEqual(shopMarker(venue));
    const point = { x: 95, z: 73, name: venue.name };
    expect(mapMarker(nav, point)).toMatchObject(point);
  }
});
it('routes a building centre to open ground without changing the map selection', () => {
  const centre = { x: 61, z: 120, name: 'Stadhuis' };
  const marker = mapMarker(nav, centre);
  expect(nav.positionOpen(marker)).toBe(true);
  expect(marker.name).toBe(centre.name);
  expect(Math.hypot(marker.x - centre.x, marker.z - centre.z)).toBeLessThan(30);
});
