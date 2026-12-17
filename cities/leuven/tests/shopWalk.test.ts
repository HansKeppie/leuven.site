import { expect, it } from 'vitest';
import { PerspectiveCamera } from 'three';
import { STREET_EYE_HEIGHT } from '../../../shared/game.ts';
import { shopProgress, riverProgress, riverWalk } from '../../../web/src/game/postcards.ts';
import { framedShop, nearbyShop, shopWalk } from '../../../web/src/game/shopWalk.ts';
import { dutchNavigation } from '../../../web/src/game/navigationLanguage.ts';
import { playableGrid } from './playableGrid.ts';

const grid = playableGrid();
it.each(shopWalk)('frames $name on foot on a wide or narrow screen', site => {
  expect(grid.positionOpen(site)).toBe(true);
  expect(dutchNavigation(site.detail)).not.toBe(site.detail);
  const height = (file: string) => file === site.file ? 37 : undefined;
  for (const aspect of [0.47, 1.8]) {
    const cam = new PerspectiveCamera(72, aspect, 0.06, 2300);
    cam.position.set(site.x, 37 + STREET_EYE_HEIGHT, site.z);
    cam.rotation.set(site.pitch, site.yaw, 0, 'YXZ');
    cam.updateMatrixWorld();
    expect(framedShop(site, cam, height)).toBe(site);
    expect(framedShop(site, cam, () => undefined)).toBeUndefined();
    expect(framedShop({ ...site, x: site.x + 4 }, cam, height)).toBeUndefined();
    cam.rotation.y += Math.PI;
    cam.updateMatrixWorld();
    expect(framedShop(site, cam, height)).toBeUndefined();
  }
});

it('offers a retry only beside the corresponding view, without awarding a photograph', () => {
  const walk = shopProgress({ getItem: () => null, setItem: () => { throw Error('Unexpected save'); } });
  for (const site of shopWalk) {
    expect(nearbyShop({ x: site.x, z: site.z + 3.49 })).toBe(site);
    expect(nearbyShop({ x: site.x, z: site.z + 3.51 })).toBeUndefined();
  }
  expect(nearbyShop({ x: 581.14, z: 430.04 })?.id).toBe('acco');
  expect(nearbyShop({ x: 1013, z: -142 })).toBeUndefined();
  expect(dutchNavigation('Frame this detail')).toBe('Breng dit detail in beeld');
  expect(walk.count()).toBe('0 / 5');
});

it('keeps the original order when retaking a saved photo after a reload', () => {
  let saved = '["acco","filosofia"]';
  const walk = shopProgress({ getItem: () => saved, setItem: (_, value) => { saved = value; } });
  walk.capture(shopWalk[2]);
  expect(saved).toBe('["acco","filosofia"]');
  expect(walk.count()).toBe('2 / 5');
});

it('collects each shop once in any order, with independent saves', () => {
  const values = new Map([
    ['leuven.dijle.v1', '["banmolen"]'],
    ['leuven.postcards', '["Rechtestraat"]'],
    ['leuven.shopfronts.v1', '["acco","unknown","acco","filos'],
  ]);
  const store = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  };
  const walk = shopProgress(store);
  walk.capture(riverWalk[0]);
  walk.capture(shopWalk[2]);
  expect(walk.count()).toBe('1 / 5');
  for (const stop of [...shopWalk].reverse()) walk.capture(stop);
  expect(shopProgress(store).next()).toBeUndefined();
  expect(riverProgress(store).count()).toBe('1 / 3');
  expect(values.get('leuven.postcards')).toBe('["Rechtestraat"]');
});
