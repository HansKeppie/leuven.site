import assert from 'node:assert/strict';
import source from '../static/game/buses.json' with { type: 'json' };
import { streetWalk } from './streetWalk.mjs';
import { Path } from '../../../web/src/game/routes.ts';
import { BusTrip, streetRoute } from '../../../web/src/game/busTrip.ts';
import { playableGrid } from '../tests/playableGrid.ts';

const route = streetRoute(source.find((r) => r.line === '11'));
const bus = new BusTrip(route, new Path(route.points), 0);
const nav = playableGrid();
const realTime = process.argv.includes('--real-time');
await streetWalk('bus-ring', async ({ page, arrive, shot, position }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const panel = page.locator('.bus-planner');
  const label = page.locator('.bus-announcement');
  await arrive({ x: 1004, z: -290 }, { x: 1002, z: -294 }, () => !document.querySelector('.bus-planner').hidden, true);
  await page.keyboard.press('h');
  async function board(i) {
    await page.locator('.explore').click();
    if (!(await panel.evaluate((el) => el.open))) await panel.locator('summary').click();
    const line = panel.getByLabel('Line and direction');
    const option = await line.locator('option').filter({ hasText: 'Binnenringbus' }).textContent();
    await line.selectOption({ label: option.replace(/ +/g, ' ') });
    const stops = panel.getByLabel('Boarding stop');
    assert.deepEqual(
      await stops.locator('option').allTextContents(),
      route.stops.slice(0, -1).map((s) => s[1]),
    );
    await stops.selectOption({ label: route.stops[i][1] });
    if (i === 0) await shot('plan');
    await panel.getByRole('button', { name: 'Board at this stop' }).click();
    await label.filter({ hasText: 'Bus 11 · At ' + route.stops[i][1] }).waitFor({ state: 'attached' });
  }
  await board(0);
  const started = Date.now();
  for (const [i, [, name]] of route.stops.entries()) {
    if (i && !realTime) await page.keyboard.press('z');
    const end = i === route.stops.length - 1;
    const at = 'Bus 11 · ' + (end ? 'Terminus ' : 'At ') + name;
    await label.filter({ hasText: at }).waitFor({ state: 'attached', timeout: realTime ? 900000 : 30000 });
    bus.arrive(i);
    const parked = await page.evaluate(() => {
      const model = window.scene.getObjectByName('Passengers').parent;
      return { x: model.position.x, z: model.position.z, name: model.name };
    });
    const error = Math.hypot(parked.x - bus.position.x, parked.z - bus.position.z);
    assert.ok(error < 0.08, JSON.stringify({ name, parked, expected: bus.position }));
    assert.equal(parked.name, 'Bus 11 · Binnenringbus');
    console.log(new Date().toISOString(), i + 1, name, Math.round(bus.s), 'm');
    if (realTime || [0, 4, 10, 12].includes(i)) await shot('call-' + i);
    if (!realTime || end) {
      await page.keyboard.press('e');
      await page.locator('.street-head').filter({ hasText: 'Free roam' }).waitFor();
      const p = await position(),
        exit = bus.exit((q) => nav.positionOpen(q));
      assert.ok(Math.hypot(exit.x - p.x, exit.z - p.z) < 0.1, name + ' alighting');
      assert.ok(nav.positionOpen(p) && !bus.covers(p), name + ' kerb');
      if (!end) await board(i);
      else await shot('terminal');
    } else {
      await label
        .filter({ hasText: 'Next stop ' + route.stops[i + 1][1] })
        .waitFor({ state: 'attached', timeout: 90000 });
    }
  }
  const time = (Date.now() - started) / 1000;
  console.log('13 calls in', time, 'seconds');
  if (realTime) assert.ok(time >= bus.s / 9.4);
});
