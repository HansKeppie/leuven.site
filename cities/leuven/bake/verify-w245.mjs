import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, nobelberg } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(nobelberg, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
await streetWalk('w245', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Nobelberg · Frituur J&S')
    : () => window.scene?.getObjectByName('Nobelberg_Notice');
  const door = front(nobelberg.door, -0.126);
  const sign = front(nobelberg.notice, 0.049);
  await arrive(front(-16.176, 12.64), sign, ready, small);
  await look('south', front(-6.19, 3.147), 0.111);
  await walk(front(-10.842, 10.317));
  await look('office', front(-8.762, 4.053), 0.178);
  await look('approach', door, 0.124);
  await walk(front(-6.901, 8.126));
  await look('shops', front(-3.743, 1.474), 0.155);
  await walk(front(-2.914, 9.237));
  await look('across', front(-1.274, 0.191), 0.134);
  await look('roof', front(-1.272, -0.613), 0.439);
  await walk(front(0.467, 7.226));
  await look('front', front(0.113, 0.323), 0.157);
  await walk(front(0.389, 3.925));
  await look('racks', front(1.154, 0.492), -0.206);
  await look('blade', front(2.784, 1.269), 0.565);
  await walk(front(-0.818, 2.728));
  await look('door', door, -0.051);
  await look('arrow', front(-1.086, 0.067), 0.524);
  await walk(front(-1.084, 1.968));
  await look('handle', front(-0.591, -0.128), -0.183);
  if (!baseline) {
    await walk(front(-0.91, 0.867));
    await look('threshold', front(-0.978, -0.096), -0.878);
    await walk(front(-1.084, 1.968));
  }
  await walk(front(-0.818, 2.728));
  await walk(front(-3.184, 3.421));
  await look('display', front(-4.187, 0.592), 0.077);
  await look('motors', front(-4.187, 0.687), 0.572);
  await look('side', front(-5.859, 2.648), -0.021);
  await walk(front(0.097, 3.396));
  await look('board', sign, 0.02);
  await look('balcony', front(1.429, 0.314), 0.612);
  await walk(front(2.81, 3.539));
  await look('join', front(-0.622, 0.128), 0.196);
  await walk(front(5.916, 1.874));
  await look('corner', front(2.642, -0.812), 0.184);
  await walk(front(6.984, -0.018));
  await look('return', front(3.018, -1.911), 0.147);
  await walk(front(10.215, -3.225));
  await look('lane', front(4.431, -3.308), 0.101);
  await look('northsign', front(6.497, -4.69), 0.491);
  await walk(front(10.027, -6.919));
  await look('window', front(6.49, -7.351), -0.036);
  await look('pipe', front(7.43, -9.408), 0.452);
  await walk(front(14.381, -6.541));
  await look('north', front(6.494, -5.261), 0.138);
  await walk(front(12.776, -1.262));
  await walk(front(8.524, 2.936));
  await look('back', front(0.259, 0.261), 0.122);
  await walk(front(4.63, 2.826));
  await walk(front(0.689, 2.792));
  await walk(front(-1.11, 1.866));
  if (!baseline) {
    for (const n of ['Nobelberg_Notice', 'Nobelberg_Door', 'Nobelberg_Return', 'Nobelberg_Blade'])
      assert.equal(await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length, n), 1);
    assert.equal(
      await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length,
        'Nobelberg · Frituur J&S'),
      0,
    );
  }
  await overhead(front(-1.882, -2.147), 76.242, nobelberg.yaw);
});
