import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import { rondX, rondZ } from '../../../shared/rondelaan.ts';

await streetWalk('rondelaan', async ({ page, arrive, look, shot, overhead }) => {
  const ready = () => window.scene.getObjectByName('Rondelaan · Oudebaan')?.children.length === 3;
  const p = (x, z) => ({ x: rondX + x, z: rondZ + z });
  const west = [
    [-24, 11.12],
    [-15, 7.37],
    [-8, 4.52],
    [-5, 3],
    [-3.22, 0.93],
    [-2.65, -2.77],
    [-3.24, -9.6],
    [-4.71, -19.7],
    [-5.22, -29.3],
  ];
  const east = [
    [21, -5.66],
    [12, -3.33],
    [6, -1.34],
    [2.5, -0.88],
    [-0.42, -1.76],
    [-2.49, -4.65],
    [-3.24, -9.6],
    [-4.71, -19.7],
    [-5.22, -29.3],
  ];
  async function ride(line, name, mini = false) {
    const points = line.map(([x, z]) => p(x, z));
    await arrive(points[0], points[1], ready, mini);
    await page.keyboard.press('v');
    await page.keyboard.press('c');
    await page.waitForFunction(() => window.scene.getObjectByName('Leuven · city bike')?.getObjectByName('Kader'));
    // Use the ordinary A/D and W inputs to follow the turn. Record both
    // wheel hubs from the rendered bike, including steering and lean.
    await page.evaluate((points) => {
      const bike = window.scene.getObjectByName('Leuven · city bike');
      const hubs = bike.getObjectsByProperty('name', 'Wiel');
      const press = (code, on) =>
        document.activeElement.dispatchEvent(
          new KeyboardEvent(on ? 'keydown' : 'keyup', {
            bubbles: true,
            cancelable: true,
            code,
            key: code[3].toLowerCase(),
          }),
        );
      const keys = new Set();
      function set(code, on) {
        if (keys.has(code) === on) return;
        if (on) keys.add(code);
        else keys.delete(code);
        press(code, on);
      }
      window.rideLog = { rows: [], index: 1, done: false };
      const log = window.rideLog;
      const start = performance.now();
      let previous = bike.position.clone(),
        t0 = window.lb.e.time;
      function frame() {
        const pos = bike.position;
        const to = points[log.index],
          dx = pos.x - to.x,
          dz = pos.z - to.z;
        const delta = Math.atan2(dx, dz) - (bike.rotation.y - Math.PI);
        const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
        const elapsed = window.lb.e.time - t0;
        const speed = elapsed > 0 ? pos.distanceTo(previous) / elapsed : 0;
        previous.copy(pos);
        t0 = window.lb.e.time;
        log.rows.push(
          hubs.map((hub) => {
            const { x, y, z } = hub.getWorldPosition(pos.clone());
            return [x, z, y - window.lb.e.city.height(x, z)];
          }),
        );
        if (Math.hypot(dx, dz) < (log.index === points.length - 1 ? 0.74 : 2.33)) log.index++;
        if (log.index === points.length || performance.now() - start > 44000) {
          for (const k of [...keys]) set(k, false);
          log.done = true;
          return;
        }
        set('KeyA', turn > 0.041);
        set('KeyD', turn < -0.041);
        set('KeyW', speed < 3.92);
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }, points);
    await page.waitForFunction(() => window.rideLog.index >= 4 || window.rideLog.done, null, { timeout: 49000 });
    await shot(name);
    await page.waitForFunction(() => window.rideLog.done, null, { timeout: 49000 });
    const { index, rows } = await page.evaluate(() => window.rideLog);
    assert.equal(index, points.length, name + ': ' + rows.at(-1));
    assert.equal(rows[0].length, 2);
    const off = rows.flat().filter(([x, z]) => oudebaanSurface(x, z) !== 'street');
    const heights = rows.flat().map((r) => r[2]);
    console.log(
      name,
      rows.length,
      'frames, hubs above street',
      Math.min(...heights),
      Math.max(...heights),
      'off street',
      off.length,
    );
    assert.equal(off.length, 0, String(off[0]));
    assert.ok(heights.every((h) => h > 0.31 && h < 0.38));
  }
  await ride(west, 'from-west');
  await ride([...east].reverse(), 'to-east', true);
  await arrive(p(-0.11, -0.27), p(-5, -22), ready);
  await look('mouth', p(-5, -22), 0.05);
  await arrive(p(-12, 8), p(-19, -9), ready);
  await look('64', p(-19, -9), 0.139);
  await arrive(p(7, -0.6), p(7, -18), ready);
  await look('2a', p(7, -18), 0.155);
  await arrive(p(-8.5, 2.4), p(-7.33, -0.52), ready);
  await look('cover', p(-7.33, -0.52), -0.46);
  await look('drain', p(-10.38, 2.02), -0.66);
  await overhead(p(-2, -7), 90);
});
