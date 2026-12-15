import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { superClean, frontPoint } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(superClean, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
await streetWalk('w261', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Andreas Vesaliusstraat · Super Clean')
    : () => window.scene?.getObjectByName('SuperClean_Sign');
  const door = front(superClean.door, -0.361),
    sign = front(0.673, 0.18);

  await arrive(front(-13.163, 2.611), door, ready, small);
  await look('south', front(-2.982, 0), 0.166);
  await walk(front(-5.964, 3.737));
  await look('side', front(-0.334, 0), 0.145);
  await look('blade', front(0.843, 0), 0.476);
  await walk(front(-0.179, 7.726));
  // Let the delivery van pass before photographing both entrances.
  await page.waitForTimeout(6740);
  await look('front', front(0.046, 0), 0.216);
  await look('upper', front(-0.031, 0), 0.746);
  await walk(front(-0.129, 4.236));
  await look('entry', front(0.157, 0), 0.103);
  await look('rails', front(0.192, 0), 0.694);
  await walk(front(superClean.lobby, 2.214));
  await look('lobby', front(-1.712, -0.164), -0.132);
  await walk(front(-0.672, 1.94));
  await look('mail', front(-0.366, 0), -0.037);
  await walk(front(superClean.door, 2.352));
  await look('door', door, -0.116);
  await look('name', sign, 0.581);
  await walk(front(1.037, 1.492));
  await look('machines', front(-0.221, -2.071), -0.118);
  await walk(front(2.435, 1.995));
  await look('panel', front(2.201, 0.052), -0.163);
  await walk(front(5.526, 2.767));
  await look('return', front(1.027, 0), 0.115);
  await walk(front(11.152, 2.362));
  await look('north', front(1.888, 0), 0.22);
  await walk(front(4.043, 1.822));
  await walk(front(-4.806, 1.853));
  await walk(front(-11.336, 2.442));
  if (!baseline) {
    for (const n of ['SuperClean_Sign', 'SuperClean_Door', 'SuperClean_Machines'])
      assert.equal(await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length, n), 1);
    assert.equal(
      await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Andreas Vesaliusstraat · Super Clean').length),
      0,
    );
  }
  await overhead(front(0, -2.16), 65.382, superClean.yaw);
});
