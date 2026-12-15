import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { quay } from '../../../shared/vaartkom.ts';

await streetWalk('quay-shops', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = () => window.scene?.getObjectByName('H_Hungaria') && window.scene?.getObjectByName('H_Vaes');
  for (const [front, centre, door, wall, lane, spread] of [
    ['madmum', 136.81, 138.02, -15.43, -11.77, 9.84],
    ['florida', 189.24, 192.01, -16.12, -9.83, 12.26],
  ]) {
    const target = quay(centre, wall);
    const mini = process.env.SMALL === '1';
    const lanePoint = (u) => quay(u, lane);
    const west = lanePoint(centre - spread);
    const east = lanePoint(centre + spread);
    await arrive(west, target, ready, mini);
    await look(front + '-west', target, 0.225);
    await walk(lanePoint(centre));
    await look(front + '-front', target, 0.21);
    await walk(east);
    await look(front + '-east', target, 0.21);
    await walk(lanePoint(door));
    const entrance = quay(door, wall);
    await look(front + '-sign', entrance, 0.304);
    await walk(quay(door, wall + 1.77));
    await look(front + '-door', entrance, 0.041);
    await look(front + '-threshold', entrance, -0.56);
    const p = await position();
    assert.ok(Math.hypot(p.x - entrance.x, p.z - entrance.z) < 2.12);
    await walk(lanePoint(door));
    await walk(west);
    const counts = await page.evaluate(() =>
      ['Vaartkom · Madmum', 'Vaartkom · Florida Food Bar', 'H_Hungaria', 'H_Vaes'].map(
        (name) => window.scene.getObjectsByProperty('name', name).length,
      ),
    );
    console.log(front, counts);
    if (!process.env.BASELINE) assert.deepEqual(counts, [0, 0, 1, 1]);
  }
  await overhead(quay(167, -10), 104);
});
