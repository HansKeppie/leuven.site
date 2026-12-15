import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { breweryPoint as at, cafeDoor, breweryLocal } from '../../../shared/deHoorn.ts';
import { grandCafe } from '../../../shared/hoornVisit.ts';

await streetWalk('dehoorn-cafe', async ({ page, arrive, walk, position, look, shot, syncAim }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () => window.scene.getObjectByName('De Hoorn')?.getObjectByName('Cafe')?.visible;
  const entrance = at(cafeDoor, -5.24),
    inside = at(cafeDoor, 3.8);
  const door = (open) =>
    page.waitForFunction(
      (open) => {
        const l = window.scene.getObjectByName('DeurLinks').position.x,
          r = window.scene.getObjectByName('DeurRechts').position.x;
        return open ? l < -0.95 && r > 0.95 : l === 0 && r === 0;
      },
      open,
      { timeout: 3500 },
    );
  await arrive(entrance, inside, ready, process.env.LOW === '1');
  await door(false);
  await look('terrace', at(-17, 0), -0.004);
  await page.evaluate(() => {
    const { e, U } = window.lb;
    const render = e.post.render;
    window.samples = [];
    e.post.render = function (scene, cam, ...args) {
      const { x, y, z } = U.uTorch.value;
      window.samples.push({ x, y: y - 1.43, z });
      return render.call(this, scene, cam, ...args);
    };
  });
  await walk(at(cafeDoor, -1.92));
  await door(true);
  await look('open', inside, 0.017);
  await walk(inside);
  await door(false);
  await look('bar', at(-10.52, 6.21), -0.052);
  await walk(at(-12.15, 4.26));
  await look('taps', at(-12.22, 7.36), -0.11);
  await look('window', at(-14.35, 0), -0.134);
  await walk(inside);
  await look('tables', at(-25.52, 6.21), -0.13);
  await walk(at(-19.79, 6.012));
  await look('bench', at(-21.29, 5.86), -0.32);
  const seat = at(-21.29, 6.042),
    standing = await position();
  for (const [p, label] of [
    [seat, 'sit'],
    [standing, 'stand'],
  ]) {
    await page.keyboard.press('e');
    await page.waitForFunction(
      ({ x, z }) => Math.hypot(window.lb.U.uTorch.value.x - x, window.lb.U.uTorch.value.z - z) < 0.1,
      p,
      { timeout: 4000 },
    );
    await syncAim();
    await page.waitForTimeout(540);
    await shot(label);
    const y = await page.evaluate(() => window.lb.U.uTorch.value.y - 1.43);
    assert.ok(Math.abs(y - grandCafe.y + (label === 'sit' ? 0.49 : 0)) < 0.002, String(y));
  }
  await walk(inside);
  await look('exit', entrance, 0);
  await walk(entrance);
  await door(false);
  const crossing = (await page.evaluate(() => window.samples)).filter((p) => {
    const { u, d } = breweryLocal(p);
    return Math.abs(u - cafeDoor) < 0.62 && d > -1.72 && d < 0;
  });
  assert.ok(crossing.length > 8);
  let error = 0;
  for (const p of crossing) {
    const { d } = breweryLocal(p);
    const height = grandCafe.y + 0.205 * Math.min(0, (d - 0.109) / 1.886);
    error = Math.max(error, Math.abs(height - p.y));
  }
  console.log({ samples: crossing.length, thresholdError: error });
  assert.ok(error < 0.011);
  await page.getByLabel('Street lighting').selectOption('dusk', { force: true });
  await page.waitForFunction(() => window.lb.U.uLamps.value > 0.8);
  await look('dusk', at(-14.9, 1.44), -0.024);
  await walk(at(-10.68, -5.29));
  await look('lights', at(-10.34, 2.1), -0.019);
});
