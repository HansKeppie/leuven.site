import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { quay, warehousePoint as warehouse } from '../../../shared/vaartkom.ts';

await streetWalk('north-quay', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = () => window.scene?.getObjectByName('H_Noord') && window.scene?.getObjectByName('H_Entrepot');
  for (const [front, centre, door, wall, lane, spread] of [
    ['entrepot', 1, 3.08, 0.53, 8.9, 10.63],
    ['hop', -84.55, -82.19, -18.03, -11.08, 9.02],
    ['axon', -18.33, -14.51, -16.42, -10.97, 8.46],
    ['noordoever', 19.23, 22.56, -16.39, -10.81, 10.51],
    ['unizo', 66.46, 68.6, -15.96, -10.51, 8.17],
  ]) {
    if (process.env.FRONT && !process.env.FRONT.split(',').includes(front)) continue;
    const at = front === 'entrepot' ? warehouse : quay;
    const target = at(centre, wall);
    const left = at(centre - spread, lane);
    const right = at(centre + spread, lane);
    console.log(front, at(door, lane));
    await arrive(left, target, ready, process.env.SMALL === '1');
    await look(front + '-left', target, 0.224);
    await walk(at(centre, lane));
    await look(front + '-front', target, 0.216);
    await walk(right);
    await look(front + '-right', target, 0.207);
    await walk(at(door, lane));
    const entrance = at(door, wall);
    await look(front + '-window', entrance, 0.16);
    await walk(at(door, wall + (front === 'entrepot' ? 2.45 : 1.83)));
    await look(front + '-door', entrance, 0.003);
    await look(front + '-ground', entrance, -0.55);
    const p = await position();
    assert.ok(Math.hypot(p.x - entrance.x, p.z - entrance.z) < (front === 'entrepot' ? 2.8 : 2.18));
    await walk(at(door, lane));
    await walk(left);
    const counts = await page.evaluate(() => {
      const names = ['Entrepot', 'HOP Gastrobar', 'Uniglobe Axon Travel', 'Noordoever', 'Nagelmackers', 'UNIZO'];
      return [...names.map((n) => 'Vaartkom · ' + n), 'H_Entrepot', 'H_Noord'].map(
        (n) => window.scene.getObjectsByProperty('name', n).length,
      );
    });
    console.log(front, counts);
    if (!process.env.BASELINE) assert.deepEqual(counts, [0, 0, 0, 0, 0, 0, 1, 1]);
  }
  await overhead(quay(-12, -14), 179);
});
