import assert from 'node:assert/strict';
import source from '../static/game/buses.json' with { type: 'json' };
import { streetWalk } from './streetWalk.mjs';
import { Path } from '../../../web/src/game/routes.ts';
import { BusTrip, streetRoute } from '../../../web/src/game/busTrip.ts';
import { terrainMesh } from './roadMesh.ts';
import { playableGrid } from '../tests/playableGrid.ts';

const grid = playableGrid();
const ground = terrainMesh();
await streetWalk('bus-clearance', async ({ page, arrive, walk, shot, position, syncAim }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const panel = page.locator('.bus-planner');
  const status = page.locator('.street-head');
  await arrive({ x: 1013, z: -142 }, { x: 1000, z: -130 }, () => !document.querySelector('.bus-planner').hidden, true);
  await page.keyboard.press('h');
  for (const [sign, stop] of [
    ['Kessel-Lo Sparrenboslaan', 'Tessenstraat'],
    ['Kessel-Lo Sparrenboslaan', 'Kessel-Lo L.Ruelensstraat'],
    ['Leuven Engels Plein', 'OPEK'],
    ['Wijgmaal Wijveld', 'Heverlee Abdij van Park'],
    ['Wijgmaal Wijveld', 'Heverlee Paul Van Ostaijenlaan'],
    ['Wijgmaal Wijveld', 'Wilsele Sint-Martinuskerk'],
    ['Pellenberg Kliniek', 'Mechelsepoort'],
  ]) {
    const route = streetRoute(source.find((r) => r.destination === sign));
    const i = route.stops.findIndex(([, s]) => s === stop);
    const bus = new BusTrip(route, new Path(route.points), 0);
    bus.arrive(i);
    const out = bus.exit((q) => grid.positionOpen(q));
    await page.locator('.explore').click();
    if (!(await panel.evaluate((el) => el.open))) await panel.locator('summary').click();
    const line = panel.getByLabel('Line and direction');
    const option = await line.locator('option').filter({ hasText: sign }).textContent();
    await line.selectOption({ label: option.replace(/ +/g, ' ') });
    await panel.getByLabel('Boarding stop').selectOption({ label: route.stops[i - 1][1] });
    await panel.getByRole('button', { name: 'Board at this stop' }).click();
    await status.filter({ hasText: route.stops[i - 1][1] }).waitFor();
    await page.keyboard.press('z');
    await status.filter({ hasText: 'At ' + stop }).waitFor();
    await page.waitForFunction(() =>
      window.lb.e.city.pending === 0 &&
      window.scene.getObjectByName('Passengers')?.parent.getObjectByName('DoorBack').position.z > 0.6,
    );
    const wheels = await page.evaluate(() => {
      const bus = window.scene.getObjectByName('Passengers').parent;
      return ['FrontLeft', 'FrontRight', 'RearLeft', 'RearRight'].map((side) =>
        bus.getObjectByName('Tyre' + side).getWorldPosition(bus.position.clone()).toArray(),
      );
    });
    const error = Math.max(...wheels.map(([x, y, z]) => Math.abs(y - 0.49 - ground(x, z))));
    assert.ok(error < 0.002, stop + ' tyre error ' + error);
    await page.keyboard.press('e');
    await status.filter({ hasText: 'Free roam' }).waitFor();
    const start = await position();
    const feet = await page.evaluate(() => window.lb.U.uTorch.value.y - 1.43);
    const landing = Math.abs(feet - ground(start.x, start.z));
    console.log(stop, { start, error, landing });
    assert.ok(landing < 0.0001, stop + ' landing error ' + landing);
    assert.ok(Math.hypot(start.x - out.x, start.z - out.z) < 0.15);
    await syncAim();
    await shot('exit-' + stop);
    // Choose a clear six-metre line with room to steer either way.
    function clear(angle) {
      let p;
      for (let j = 1; j <= 120; j++) {
        p = { x: start.x + (Math.sin(angle) * j) / 20, z: start.z + (Math.cos(angle) * j) / 20 };
        if (!grid.positionOpen(p) || bus.covers(p)) return;
      }
      return p;
    }
    const headings = [
      bus.position.heading,
      bus.position.heading + Math.PI,
      ...Array.from({ length: 180 }, (_, i) => (i * Math.PI) / 90),
    ];
    const angle = headings.find((a) => clear(a) && clear(a - 0.012) && clear(a + 0.012));
    assert.ok(angle !== undefined, stop);
    await walk(clear(angle));
    const finish = await position();
    assert.ok(Math.hypot(finish.x - start.x, finish.z - start.z) >= 5.55);
    await shot('walk-' + stop);
  }
});
