import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { crossings, wilseleRoad } from './wilseleRoad.ts';

// Ride from the preceding stop without skipping. Observe the actual
// chassis at the crossing with a high camera outside the passenger cabin.
await streetWalk('wilsele', async ({ page, arrive, shot }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const planner = page.locator('.bus-planner');
  const rides = [
    ['Bierbeek De Borre', 'Wilsele Pleinstraat', crossings[0]],
    ['Bierbeek De Borre', 'Wilsele Viaduct', crossings[1]],
    ['Wijgmaal Wijveld', 'Wilsele Gemeentehuis', crossings[0]],
    ['Wijgmaal Wijveld', 'Wilsele Tunnelweg', crossings[1]],
  ].filter(([, from]) => !process.argv[4] || process.argv[4] === from);
  assert.ok(rides.length, 'Unknown boarding stop');
  for (const [direction, from, crossing] of rides) {
    const { after } = wilseleRoad(crossing);
    await arrive({ x: 1013, z: -142 }, { x: 1000, z: -130 }, () => !document.querySelector('.bus-planner').hidden, true);
    await page.keyboard.press('h');
    await page.locator('.explore').click();
    if (!(await planner.evaluate((p) => p.open))) await planner.locator('summary').click();
    const line = planner.getByLabel('Line and direction');
    const label = await line.locator('option').filter({ hasText: direction }).textContent();
    await line.selectOption({ label: label.replace(/ +/g, ' ') });
    await planner.getByLabel('Boarding stop').selectOption({ label: from });
    await planner.getByRole('button', { name: 'Board at this stop' }).click();
    await page.locator('.street-head').filter({ hasText: from }).waitFor();
    await page.evaluate(({ x, z }) => {
      const post = window.lb.e.post, draw = post.render;
      window.samples = [];
      post.render = function (scene, camera, ...args) {
        const bus = scene.getObjectByName('Passengers')?.parent;
        if (!bus || Math.hypot(bus.position.x - x, bus.position.z - z) > 27)
          return draw.call(this, scene, camera, ...args);
        const wheels = ['FrontLeft', 'FrontRight', 'RearLeft', 'RearRight'].map((side) =>
          bus.getObjectByName('Tyre' + side).getWorldPosition(bus.position.clone()).toArray(),
        );
        window.samples.push({ x: bus.position.x, z: bus.position.z, wheels });
        const side = camera.clone();
        side.position.set(x + 13, bus.position.y + 16, z + 10);
        side.lookAt(x, bus.position.y, z);
        side.updateMatrixWorld(true);
        return draw.call(this, scene, side, ...args);
      };
    }, crossing);
    // The northbound deck runs 6.03 m from the survey centre between bridges.
    await page.waitForFunction(({ x, z }) =>
      window.samples.some((s) => Math.hypot(s.x - x, s.z - z) < 7.5), crossing, { timeout: 240000 });
    await shot(from);
    await page.waitForFunction(() => {
      const a = window.samples[0], b = window.samples.at(-1);
      return Math.hypot(b.x - a.x, b.z - a.z) > 50;
    });
    const samples = await page.evaluate(() => window.samples);
    let error = 0;
    for (const sample of samples) {
      for (const [x, y, z] of sample.wheels)
        error = Math.max(error, Math.abs(y - 0.49 - after.elevation(x, z, true)));
    }
    console.log(direction, crossing.name, samples.length, 'frames, peak wheel error', error);
    assert.ok(error < 0.002);
  }
});
