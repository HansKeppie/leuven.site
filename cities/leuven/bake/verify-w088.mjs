import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { goedhuys, frontPoint } from '../../../shared/fittedFronts.ts';
const point = (u, d) => frontPoint(goedhuys, u, d);
const baseline = process.env.BASELINE === '1';

await streetWalk('w088', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Jan-Pieter Minckelersstraat · Goedhuys Ladders')
    : () => window.scene?.getObjectByName('Goedhuys_Letters');
  const gate = point(0, 0);
  await arrive(point(-6.31, 8.43), gate, ready, process.env.SMALL === '1');
  await look('southeast', gate, 0.229);
  await walk(point(-0.15, 10.36));
  await look('upper', gate, 0.358);
  await walk(point(7.85, 7.79));
  await look('northwest', gate, 0.235);
  await walk(point(0, 5.64));
  await look('front', gate, 0.14);
  await walk(point(-1.23, 3.43));
  await look('sign', gate, 0.61);
  await walk(point(0.59, 2.53));
  await look('boxes', point(2.46, 0), -0.035);
  await walk(point(0.94, 1.24));
  await look('gate', gate, 0.014);
  await walk(point(1.47, 2.64));
  await walk(point(-5.41, 2.64));
  await walk(point(6.39, 2.64));
  if (!baseline) {
    assert.equal(
      await page.evaluate(
        () => window.scene.getObjectsByProperty('name', 'Jan-Pieter Minckelersstraat · Goedhuys Ladders').length,
      ),
      0,
    );
    assert.equal(await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Goedhuys_Letters').length), 1);
  }
  await overhead(point(0, -3.2), 47, -goedhuys.yaw);
});
