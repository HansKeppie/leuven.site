import { expect, it } from 'vitest';
import { launch, libraryRoof } from '../../../shared/bibliotheek.ts';
import { localGallery, roofOpen } from '../../../shared/kunsten.ts';
import { localQuay, onLookout, waterline } from '../../../shared/vaartkom.ts';
import { sunsetViews } from '../../../web/src/game/sunset.ts';

it('keeps the sunset cameras over the library deck, museum roof and Vaartkom lookout', () => {
  const [tower, museum, basin] = sunsetViews;
  expect(sunsetViews).toHaveLength(3);
  expect(tower).toMatchObject(launch);
  expect(tower.y).toBeGreaterThan(libraryRoof(tower.x, tower.z));
  const roof = localGallery(museum);
  expect(roofOpen(roof.u, roof.d)).toBe(true);
  const pier = localQuay(basin.x, basin.z);
  expect(onLookout(pier.u, pier.d)).toBe(true);
  expect(basin.y).toBeGreaterThan(waterline);
});
