import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { craquele, frontPoint } from '../../../shared/fittedFronts.ts';
const side = (u, d) => frontPoint(craquele, u, d),
  front = (u, d) => frontPoint(craquele.end, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
await streetWalk('craquele', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Vissersstraat · Mine de Rien')
    : () => window.scene?.getObjectByName('Craquele_Signs');
  await arrive(side(-13.89, 3.8), side(-0.77, 0), ready, small);
  await look('east', side(-0.77, 0), 0.248);
  await walk(side(-1.3, 5.09));
  await look('studio', side(-0.77, 0), 0.254);
  await walk(side(3.43, 3.84));
  await look('windows', side(-0.7, 0), 0.13);
  await walk(front(-6, 4.2));
  await look('corner', front(-1.78, 0), 0.31);
  await walk(front(0, 6.42));
  await look('front', front(0, 0), 0.204);
  await look('upper', front(0, 0), 0.815);
  await walk(front(7.68, 3.77));
  await look('alley', front(0.78, 0), 0.222);
  await walk(front(2.27, 2.2));
  await look('pottery', front(2.18, 0), 0.139);
  await walk(front(0.02, 1.45));
  await look('door', front(0, 0), 0.145);
  await walk(front(0, 2.15));
  await walk(front(-4.52, 2.55));
  await walk(side(0, 1.94));
  if (!baseline) {
    assert.equal(
      await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Vissersstraat · Mine de Rien').length),
      0,
    );
    assert.equal(await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Craquele_Signs').length), 1);
  }
  await overhead(front(0, -3.3), 45.97, -craquele.end.yaw);
});
