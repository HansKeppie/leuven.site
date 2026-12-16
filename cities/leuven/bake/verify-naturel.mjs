import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, naturel } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const at = (u, d) => frontPoint(naturel, u, d);
const entry = at(naturel.door, 0);

await streetWalk('naturel', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Pleinstraat · Naturel')
    : () => window.scene.getObjectByName('Naturel_Door');
  await arrive(at(-14.241, 10.832), entry, ready, process.env.SMALL === '1');
  const h = await page.evaluate(() => (window.scene.getObjectByName('Naturel') ??
    window.scene.getObjectByName('Pleinstraat · Naturel')).position.y);
  console.log('Ground level', h);
  await look('north', entry, 0.089);
  await walk(at(-10.552, 10.713));
  await look('gate', at(-8.21, 7.451), -0.054);
  await walk(at(-7.225, 10.602));
  await look('open', entry, 0.108);
  await walk(at(-3.485, 10.595));
  await look('drive', at(0.221, 0), 0.096);
  await walk(at(0.023, 10.431));
  await look('front', at(0, 0), 0.076);
  await walk(at(3.847, 10.389));
  await look('pair', at(4.186, 0), 0.177);
  await walk(at(6.963, 10.35));
  await look('tree', at(1.09, 0), 0.159);
  await walk(at(10.938, 10.194));
  await look('reverse', at(-2.39, 0), 0.114);
  await walk(at(15.24, 10.176));
  await look('south', entry, 0.11);
  if (!baseline) await walk(at(14.916, 8.883));
  await walk(at(16.633, 6.372));
  await look('lane', entry, 0.11);
  await walk(at(13.884, 4.893));
  await look('side', entry, 0.167);
  await walk(at(9.351, 4.504));
  await look('house', at(9.741, 0.65), 0.297);
  await walk(at(6.981, 4.162));
  await look('gable', at(9.741, 0.65), 0.813);
  await walk(at(4.663, 3.988));
  await look('path', at(1.442, 0), 0.147);
  await walk(at(2.074, 5.388));
  await look('canopy', at(0, 0), 0.293);
  await walk(at(-1.95, 4.936));
  await look('gravel', at(0, 0), -0.064);
  await walk(at(-3.834, 3.224));
  await look('left', at(-1.22, 0), 0.067);
  await walk(at(-2.973, 2.95));
  await look('edge', at(-1.61, 0), 0.11);
  await walk(at(-0.699, 2.721));
  await look('poster', at(-0.285, 0), -0.16);
  await walk(at(0.611, 1.695));
  await look('glass', at(0.925, 0), -0.138);
  await walk(at(2.451, 1.744));
  await look('door', entry, -0.174);
  if (!baseline) {
    await walk(at(naturel.door, 0.815));
    const p = await position();
    assert.ok(Math.hypot(p.x - entry.x, p.z - entry.z) < 1.095, 'reach the salon door');
    await look('threshold', entry, -0.665);
    await walk(at(-0.187, 0.908));
    await walk(at(-3.124, 0.938));
    await look('clear', at(2.339, 0.363), -0.185);
    const count = await page.evaluate(() => ['Pleinstraat · Naturel', 'Naturel', 'Naturel_Door',
      'Naturel_Poster', 'Naturel_Topiary'].map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 1, 1, 1, 1]);
  }
  await overhead(at(4.187, -1.126), h + 30, -naturel.yaw);
});
