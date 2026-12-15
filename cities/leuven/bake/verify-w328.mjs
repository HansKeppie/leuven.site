import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { shop84 } from '../../../shared/hoegaard.ts';

const baseline = process.env.BASELINE === '1';
const p = shop84.point;
await streetWalk('w328', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Philipslaan · Voeding Karine')
    : () => window.scene?.getObjectByName('Philipslaan 84')?.getObjectByName('Philipslaan · street plate');
  await arrive(p(-11.8, 8.5), shop84, ready, process.env.SMALL === '1');
  await look('west', shop84, 0.134);
  await walk(p(0.24, 11.5));
  await look('front', shop84, 0.149);
  await walk(p(11.7, 7.6));
  await look('east', shop84, 0.143);
  await walk(p(5.55, 2.26));
  await walk(p(-4.48, 2.26));
  await look('door', p(-4.15, 0), 0.053);
  await walk(p(-4.48, 1.15));
  await walk(p(-8.28, 1.98));
  await look('corner', p(-4.51, -2.35), 0.326);
  await walk(p(5.9, 1.925));
  const counts = await page.evaluate(() =>
    ['Philipslaan 84', 'Philipslaan · Voeding Karine', 'Philipslaan · street plate'].map(
      (name) => window.scene.getObjectsByProperty('name', name).length,
    ),
  );
  assert.deepEqual(counts, baseline ? [1, 1, 0] : [1, 0, 1]);
  await overhead(p(0, -3.4), 69, -shop84.angle);
});
