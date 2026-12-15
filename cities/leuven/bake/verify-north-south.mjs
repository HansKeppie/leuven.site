import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { northSouthRide as points, rideControls } from './northSouthRide.ts';

await streetWalk('north-south', async ({ page, arrive, shot }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await arrive(points[0], points[1], undefined, true);
  await page.keyboard.press('v');
  await page.keyboard.press('h');
  await page.keyboard.press('c');
  await page.waitForSelector('.street-head span:text("Cycling")');
  await page.waitForFunction(() => window.scene.getObjectByName('Leuven · city bike')?.getObjectByName('Kader'));
  await shot('Vaartkom');

  const steer = await page.evaluateHandle(rideControls);
  await page.evaluate(({ points, steer }) => {
    const bike = window.scene.getObjectByName('Leuven · city bike');
    const keys = new Set();
    function key(code, on) {
      if (keys.has(code) === on) return;
      if (on) keys.add(code);
      else keys.delete(code);
      document.activeElement.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', {
        bubbles: true, cancelable: true, code, key: code === 'ShiftLeft' ? 'Shift' : code[3].toLowerCase(),
      }));
    }
    const ride = window.ride = { index: 1, metres: 0, error: '', done: false };
    let last = { ...points[0] }, t = window.lb.e.time, reached = t;
    function frame() {
      const { x, z } = bike.position;
      const dt = window.lb.e.time - t;
      t = window.lb.e.time;
      const d = Math.hypot(x - last.x, z - last.z);
      ride.metres += d;
      if (!bike.visible || d > 12.5 * dt + 0.1 || t - reached > 30) {
        ride.error = 'Ride interrupted at ' + [x, z] + ' towards ' + JSON.stringify(points[ride.index]);
      }
      last = { x, z };
      const speed = dt > 0 ? d / dt : 0;
      let input;
      while (ride.index < points.length) {
        input = steer(points, ride.index, x, z, bike.rotation.y - Math.PI, speed);
        if (!input.passed) break;
        ride.index++;
        reached = t;
      }
      if (ride.error || ride.index === points.length) {
        for (const code of [...keys]) key(code, false);
        key('KeyS', true);
        ride.done = true;
        return;
      }
      key('KeyA', input.strafe < 0);
      key('KeyD', input.strafe > 0);
      key('ShiftLeft', input.sprint);
      key('KeyW', input.forward > 0);
      key('KeyS', input.forward < 0);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }, { points, steer });

  for (const [i, { name }] of points.entries()) {
    if (!i || !name) continue;
    await page.waitForFunction((i) => window.ride.index > i || window.ride.done, i, { timeout: 500000 });
    const ride = await page.evaluate(() => window.ride);
    if (ride.error) await shot('blocked');
    assert.equal(ride.error, '');
    assert.ok(ride.index > i);
    console.log(name, Math.round(ride.metres), 'm');
    await shot(name);
  }
  await page.getByText('Cycling · 0 km/h', { exact: true }).waitFor();
  await page.keyboard.up('s');
});
