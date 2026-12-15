import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boardingPoint, streetRoute } from '../../../web/src/game/busTrip.ts';
import { footprints } from '../../../shared/livingCity.ts';
import { iceView, lightPosts, marketEntrance, marketStands, remy, squarePlantings } from '../../../shared/beckerRemy.ts';
import { playableGrid } from '../tests/playableGrid.ts';
import { streetWalk } from './streetWalk.mjs';

const nav = playableGrid().withFixtures([...squarePlantings.flatMap(footprints), ...lightPosts]);
const route = JSON.parse(readFileSync('cities/leuven/static/game/buses.json'))
  .map(streetRoute).find(r => r.line === '1' && r.destination === 'Kessel-Lo Sparrenboslaan');
const index = route.stops.findIndex(([, name]) => name === 'Kessel-Lo De Becker Remypl.');
const stop = boardingPoint({ route, index }, p => nav.positionOpen(p));
assert.ok(stop);
const junction = remy(-23.37, 0), turn = remy(-23.37, 19.5);

await streetWalk('remy', async ({ page, arrive, walk, aim, position, shot, overhead }) => {
  await page.setViewportSize({ width: 1032, height: 652 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const button = name => page.getByRole('button', { name, exact: true });
  const key = name => page.keyboard.press(name);
  const ready = () => window.scene?.getObjectByName('De Becker Remyplein')?.visible &&
    window.scene.getObjectByName('Bloemen');
  async function check(market) {
    const state = await page.evaluate(names => {
      const { children } = window.scene.getObjectByName('De Becker Remyplein');
      const count = labels => children.filter(obj => obj.visible && labels.includes(obj.name)).length;
      return {
        stands: count(names),
        people: count(['Marktkramer', 'Shopper', 'Market walk']),
        fixed: count(['Ramen', 'Pleinwand', 'Gevelsteen', 'Parasol', 'Wilg']),
      };
    }, marketStands.map(([name]) => name));
    console.log(market ? 'Market' : 'Ordinary', state);
    assert.equal(state.stands, market ? 16 : 0);
    assert.equal(state.people > 0, market);
    assert.equal(state.fixed, 7);
  }
  // Two real entries at the same line 1 door. Only the day changes.
  for (const [market, day] of [[false, '07'], [true, '08']]) {
    await page.clock.setFixedTime(new Date('2026-07-' + day + 'T14:00:00Z'));
    await arrive(stop, junction, ready, true);
    await check(market);
    await aim(turn, -.043);
    await shot(market ? 'wednesday' : 'ordinary');
    if (!market) {
      // The coffee van is absent. Its floor must be clear as well.
      await walk(remy(-23.37, -7.69));
      await walk(remy(-16.39, -7.69));
      await walk(remy(-23.37, -7.69));
    }
    await walk(turn);
    await walk(iceView);
    await aim(remy(-37, 39));
    await shot(market ? 'shop-market' : 'shop-ordinary');
    if (market) break;
    await key('h');
    await button('Flower market (E)').click();
    await button('Make bouquet (E)').waitFor();
    await check(true);
    await button('Explore').click();
    await button('Ordinary square · Kessel-Lo').click();
    await button('Flower market (E)').waitFor();
    await check(false);
  }
  await walk(turn);
  await walk(junction);
  await walk(marketEntrance);
  console.log('Arrived for flowers', await position());
  await key('h');
  await button('Make bouquet (E)').click();
  await button('Daisy').waitFor();
  for (const k of ['1', '3', '5', 'Enter']) await key(k);
  await button('Give flowers (F)').waitFor();
  await key('f');
  await page.waitForFunction(() => {
    const gift = window.scene.getObjectByName('Gift bouquet');
    if (!gift?.visible || window.scene.getObjectByName('My bouquet')) return false;
    const market = window.scene.getObjectByName('De Becker Remyplein');
    return market.children.some(person => {
      if (!person.visible || !['Market walk', 'Shopper'].includes(person.name)) return false;
      const hand = person.getObjectByName('f1R');
      return hand && gift.position.distanceTo(hand.getWorldPosition(gift.position.clone())) < .01;
    });
  });
  await page.getByText('Dank je wel!', { exact: true }).first().waitFor();
  await page.waitForTimeout(320);
  await shot('gift');
  await key('h');
  await overhead(remy(-15, 4), 103, -.39);
});
