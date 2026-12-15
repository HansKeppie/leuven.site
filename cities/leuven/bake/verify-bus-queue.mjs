import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

// Board through Explore and let the normal seven-second stop run.
// Follow the same two vehicles from the approach until both pull away.
await streetWalk('bus-queue', async ({ page, arrive, shot }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const panel = page.locator('.bus-planner');
  for (const [destination, label] of [['Heverlee Toverberg', 'west'], ['Kessel-Lo Sparrenboslaan', 'east']]) {
    await arrive({ x: 1013, z: -142 }, { x: 1000, z: -130 }, () => !document.querySelector('.bus-planner').hidden, true);
    await page.keyboard.press('h');
    await page.locator('.explore').click();
    if (!(await panel.evaluate((p) => p.open))) await panel.locator('summary').click();
    const line = panel.getByLabel('Line and direction');
    const option = await line.locator('option').filter({ hasText: destination }).textContent();
    await line.selectOption({ label: option.replace(/ +/g, ' ') });
    await panel.getByLabel('Boarding stop').selectOption({ label: 'J.Stasstraat' });
    await panel.getByRole('button', { name: 'Board at this stop' }).click();
    await page.locator('.street-head').filter({ hasText: 'J.Stasstraat' }).waitFor();
    await page.waitForFunction(() => window.lb.e.city.pending === 0 && window.scene.getObjectByName('Passengers')?.parent);
    await page.evaluate(() => {
      const engine = window.lb.e, post = engine.post, render = post.render;
      engine.manual = true;
      window.clock = performance.now();
      window.bus = window.scene.getObjectByName('Passengers').parent;
      post.render = function (scene, camera, ...args) {
        if (!window.capture) return;
        const { x, y, z } = window.bus.position;
        const side = camera.clone(), sign = Math.sign(Math.sin(window.bus.rotation.y));
        side.position.set(x + 4 * sign, y + 22, z + 6 * sign);
        side.lookAt(x + 7 * sign, y, z - 2 * sign);
        side.updateMatrixWorld(true);
        return render.call(this, scene, side, ...args);
      };
    });
    const samples = [];
    for (const [stage, count] of [['waiting', 45], ['moving', 65], ['clear', 45]]) {
      samples.push(...await page.evaluate((count) => {
        const rows = [];
        const pose = (actor) => ({
          id: actor.id, x: actor.position.x, z: actor.position.z, visible: actor.visible,
          heading: actor.rotation.y + (actor === window.bus ? Math.PI : Math.PI / 2),
        });
        for (let i = 0; i < count; i++) {
          window.capture = i === count - 1;
          window.lb.e.frame(0.1, window.clock += 100);
          const cars = window.scene.children.filter((a) => a.name === 'driving').map(pose);
          rows.push({ bus: pose(window.bus), cars });
        }
        return rows;
      }, count));
      await shot(label + '-' + stage);
    }
    const start = samples[0].bus;
    const along = (p) => (start.x - p.x) * Math.sin(start.heading) + (start.z - p.z) * Math.cos(start.heading);
    const across = (p) => (start.x - p.x) * Math.cos(start.heading) - (start.z - p.z) * Math.sin(start.heading);
    const ids = samples[0].cars.filter((p) =>
      along(p) > 0 && Math.abs(across(p)) < 2 && Math.cos(p.heading - start.heading) > 0.96,
    ).sort((a, b) => along(a) - along(b)).slice(0, 2).map((p) => p.id);
    assert.equal(ids.length, 2);
    const extent = (p, bus) => (bus ? 6.15 : 2.5) * Math.abs(Math.cos(p.heading - start.heading)) +
      (bus ? 1.32 : 1.06) * Math.abs(Math.sin(p.heading - start.heading));
    const gap = [Infinity, Infinity], frames = [];
    let held = 0;
    for (const { bus, cars } of samples) {
      const lane = [bus, ...ids.map((id) => cars.find((p) => p.id === id))];
      assert.ok(lane.every((p) => p?.visible), 'An actor disappeared');
      const d = lane.map(along), prev = frames.at(-1);
      for (let j = 0; j < 2; j++) {
        const margin = d[j + 1] - d[j] - extent(lane[j], !j) - extent(lane[j + 1], false);
        gap[j] = Math.min(gap[j], margin);
      }
      if (prev) {
        const steps = d.map((s, j) => prev[j] - s);
        assert.ok(steps.every((step) => step > -0.01 && step < 1));
        if (d[2] < 18 && steps.every((step) => step < 0.001)) held++;
      }
      frames.push(d);
    }
    const departure = frames.findIndex(([s]) => s < -0.02);
    const stopped = frames[departure - 1], last = frames.at(-1);
    console.log(label, { held, gap, stopped, last });
    assert.ok(held >= 5 && gap.every((metres) => metres > 1.3));
    for (const j of [1, 2]) {
      assert.ok(frames[0][j] > stopped[j] + 1);
      assert.ok(stopped[j] > last[j] + 8);
    }
  }
});
