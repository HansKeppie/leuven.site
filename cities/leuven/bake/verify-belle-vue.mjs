import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { belleVue, frontPoint } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const { left, doorU, doorD, pole } = belleVue;
const at = (u, d) => frontPoint(belleVue, u, d);
const entrance = at(doorU, doorD);

await streetWalk('belle-vue', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Willem Coosemansstraat · Belle-Vue Shop')
    : () => window.scene.getObjectByName('BelleVue_Lettering');
  await arrive(at(-6.12, -13.21), entrance, ready, process.env.SMALL === '1');
  const ground = await page.evaluate(() => (window.scene.getObjectByName('BelleVue') ??
    window.scene.getObjectByName('Willem Coosemansstraat · Belle-Vue Shop')).position.y);
  console.log('Paving level', ground);
  await look('karel', entrance, 0.151);
  await walk(at(-5.28, -7.41));
  await look('side', at(left, -5.768), 0.124);
  await walk(at(-5.64, -3.59));
  await look('return', entrance, 0.147);
  await walk(at(-5.1, 1.52));
  await look('door', entrance, 0.144);
  if (!baseline) {
    await walk(at(-3.29, -0.139));
    const p = await position();
    assert.ok(Math.hypot(p.x - entrance.x, p.z - entrance.z) < 1.25, 'reach angled threshold');
    await look('close', entrance, -0.249);
    await walk(at(-5.1, 1.52));
  }
  await walk(at(-1.88, 2.1));
  await look('blade', entrance, 0.36);
  await walk(at(0.22, 2.413));
  await look('display', at(0.22, 0), 0.032);
  await walk(at(3.92, 1.695));
  await walk(at(pole, 1.48));
  await walk(at(7, 1.22));
  await look('gate', at(6.754, 0), 0.038);
  await walk(at(10.22, 1.8));
  await look('join', at(5.1, 0), 0.17);
  await walk(at(13.62, -0.35));
  await look('willem', at(7.8, -0.23), 0.254);
  await walk(at(10.92, 1.47));
  await walk(at(6.71, 4.53));
  await look('flat', at(1.718, 0), 0.179);
  await walk(at(2.43, 8.85));
  await look('front', at(2.43, 0), 0.218);
  await walk(at(-3.08, 6.81));
  await look('shop', entrance, 0.207);
  await walk(at(-7.46, 4.74));
  await look('corner', entrance, 0.269);
  await walk(at(-8.23, -1.52));
  await look('sign', entrance, 0.211);
  await walk(at(-6.52, -10.51));
  if (!baseline) {
    const count = await page.evaluate(() => ['Willem Coosemansstraat · Belle-Vue Shop', 'BelleVue',
      'BelleVue_Lettering', 'BelleVue_Door'].map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 1, 1, 1]);
  }
  await overhead(at(2.8, -3.8), ground + 34, -belleVue.yaw);
});
