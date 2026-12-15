import { expect, it } from 'vitest';
import { guideDirections, shopMarker } from '../../../web/src/game/guide.ts';
import { doorstep, localPos, nearVenue, shopWalk, shopWorld, venues } from '../../../web/src/game/venues.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid();

it.each(venues)('leads from across the street through the actual opening at $name', (venue) => {
  const marker = shopMarker(venue);
  const local = localPos(venue, marker);
  expect(local.u).toBeCloseTo(venue.door, 5);
  expect(local.d).toBeCloseTo(0, 5);
  expect(localPos(venue, doorstep(venue)).d).toBeCloseTo(3.45);
  const directions = guideDirections();
  const player = shopWorld(venue, venue.door + 0.7, 9);
  let length = 0;
  let previous = Infinity;
  for (let frame = 0; frame < 110 && !nearVenue(player)?.inside; frame++) {
    const route = directions(nav, player, marker)!;
    expect(route.path.at(-1)).toEqual(marker);
    expect(route.metres).toBeLessThan(previous);
    previous = route.metres;
    const next = route.path[route.next];
    const dx = next.x - player.x, dz = next.z - player.z;
    const step = Math.min(1, 0.1 / Math.hypot(dx, dz));
    shopWalk(nav, player, dx * step, dz * step);
    length += Math.hypot(dx, dz) * step;
  }
  const arrival = nearVenue(player)!;
  expect(arrival.inside).toBe(true);
  expect(arrival.v).toBe(venue);
  expect(arrival.u).toBeCloseTo(venue.door, 1);
  expect(length).toBeGreaterThan(8.5);
  expect(length).toBeLessThan(9.2);
});

it('guides a walker beside the display window back to the pavement before turning in', () => {
  const venue = venues[0];
  const player = shopWorld(venue, venue.door - 1.77, 1);
  const marker = shopMarker(venue);
  const route = guideDirections()(nav, player, marker)!;
  expect(route.path[route.next]).toEqual(marker.entrance!.approach);
  expect(route.metres).toBeGreaterThan(Math.hypot(player.x - marker.x, player.z - marker.z));
});
