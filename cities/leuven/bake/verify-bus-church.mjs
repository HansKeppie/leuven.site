import assert from 'node:assert/strict';
import { churchStops } from '../tests/fixtures/churchStops.ts';
import { streetWalk } from './streetWalk.mjs';
import { churchPoint, churchLocal } from '../../../shared/sintMichiel.ts';
import { toX, toZ } from '../../../shared/geo.ts';

await streetWalk('bus-church', async ({ page, arrive, walk, shot, position, syncAim }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const panel = page.locator('.bus-planner');
  const status = page.locator('.street-head');
  const button = (name) => page.getByRole('button', { name, exact: true });
  await arrive({ x: 1013, z: -142 }, { x: 1000, z: -130 }, () => !document.querySelector('.bus-planner').hidden, true);
  await page.keyboard.press('h');
  for (const { direction: sign, from, code, lat, lon } of churchStops) {
    await page.locator('.explore').click();
    if (!(await panel.evaluate((el) => el.open))) await panel.locator('summary').click();
    const line = panel.getByLabel('Line and direction');
    const option = await line.locator('option').filter({ hasText: sign }).textContent();
    await line.selectOption({ label: option.replace(/ +/g, ' ') });
    await panel.getByLabel('Boarding stop').selectOption({ label: from });
    await button('Board at this stop').click();
    await status.filter({ hasText: from }).waitFor();
    await page.keyboard.press('z');
    await status.filter({ hasText: 'At Sint-Michielskerk' }).waitFor();
    await page.waitForFunction(() => window.lb.e.city.pending === 0);
    // Keep a reference to this exact bus while it drives away.
    const bus = await page.evaluateHandle(() => window.scene.getObjectByName('Passengers').parent);
    assert.equal(await bus.evaluate((b) => b.name), 'Bus 2 · ' + sign);
    const parked = await bus.evaluate((b) => ({ x: b.position.x, z: b.position.z }));
    await page.keyboard.press('e');
    await status.filter({ hasText: 'Free roam' }).waitFor();
    const p = await position();
    const gap = Math.hypot(p.x - toX(lon), p.z - toZ(lat));
    console.log(code, 'drop', p, 'error (m)', gap);
    assert.ok(gap < 0.1);
    await shot('kerb-' + code);
    await page.waitForFunction(
      ({ bus, parked }) => Math.hypot(bus.position.x - parked.x, bus.position.z - parked.z) > 15,
      { bus, parked },
      { timeout: 60000 },
    );
    const still = await position();
    assert.ok(Math.hypot(still.x - p.x, still.z - p.z) < 0.1);
    await syncAim();
    await walk(churchPoint(0, 4));
    const { u, d } = churchLocal(await position());
    assert.ok(Math.abs(u) < 0.5 && Math.abs(d - 4) < 0.5);
    await button('Enter church (E)').waitFor();
    await shot('steps-' + code);
    await page.keyboard.press('e');
    await button('Exit church (Z)').waitFor();
    await page.keyboard.press('z');
    await button('Enter church (E)').waitFor();
    console.log(code, 'walked after departure and entered church');
    await bus.dispose();
  }
});
