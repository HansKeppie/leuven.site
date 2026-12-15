import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, alma } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const p = (u, d) => frontPoint(alma, u, d);
const centre = p(0, 0);
await streetWalk('alma', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Edward Van Evenstraat · Alma 2')
    : () => window.scene?.getObjectByName('Alma_Led');
  await arrive({ x: 188.6, z: 639.44 }, { x: 190.41, z: 643.01 }, ready, process.env.SMALL === '1');
  await look('street', { x: 190.41, z: 643.01 }, 0.083);
  await walk(p(-24.6, -1.53));
  await walk(p(-16, 1.16));
  await look('west', centre, 0.166);
  await walk(p(-7.12, 1.18));
  await look('side', p(alma.left, -1.1), 0.094);
  await walk(p(-6.07, -1.1));
  await walk(p(-6.26, 1.94));
  await walk(p(-1.07, 1.87));
  await look('door', centre, 0.024);
  await walk(p(1.09, 1.24));
  await walk(p(0.42, 7.98));
  await look('front', centre, 0.136);
  await look('building', centre, 0.526);
  await walk(p(5.7, 15.83));
  await look('park', centre, 0.177);
  await walk(p(0.37, 10.1));
  await walk(p(-5.1, 10.1));
  await look('ramp', centre, 0.123);
  await walk(p(-5.1, 5.86));
  await walk(p(-2.32, 5.86));
  await walk(p(0, 1.25));
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    ['Edward Van Evenstraat · Alma 2', 'Alma_Led', 'Alma_Doors', 'Alma_Brick'],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0] : [0, 1, 1, 1]);
  await overhead(p(-3.2, 1.25), 75, -alma.yaw);
});
