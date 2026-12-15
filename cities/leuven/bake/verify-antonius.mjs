import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { antonius, frontPoint } from '../../../shared/fittedFronts.ts';

const at = (u, d) => frontPoint(antonius, u, d);
const baseline = process.env.BASELINE === '1';

await streetWalk('antonius', async ({ page, arrive, walk, look, position, overhead, shot }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Redingenstraat · De Reynaertghesellen')
    : () => window.scene.getObjectByName('Antonius_Arch');
  await arrive(at(8.5, 3.8), at(-1, 0), ready, process.env.SMALL === '1');
  const ground = await page.evaluate(() =>
    (window.scene.getObjectByName('Antonius') ?? window.scene.getObjectByName('Redingenstraat · De Reynaertghesellen')).position.y);
  console.log('Paving level', ground);
  await look('east', at(-1, 0), 0.285);
  await walk(at(-3.6, 5.7));
  await look('front', at(-2, 0), 0.273);
  await look('gable', at(-8, 0), 0.633);
  await walk(at(-16.2, 3.8));
  await look('west', at(-9.45, 0), 0.447);
  await walk(at(-0.15, 2.67));
  await look('door', at(antonius.door, 0), 0.128);
  // Give pedestrians in the narrow street time to clear the threshold.
  await page.waitForTimeout(1650);
  await shot('door');
  const approach = at(antonius.door, 0.994);
  await walk(approach);
  const p = await position();
  assert.ok(Math.hypot(p.x - approach.x, p.z - approach.z) < 0.45);
  await walk(at(-11, 1.52));
  await walk(at(4, 1.52));
  if (!baseline) {
    const names = await page.evaluate(() => ['Redingenstraat · De Reynaertghesellen', 'Antonius',
      'Antonius_Brick', 'Antonius_Arch'].map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(names, [0, 1, 1, 1]);
  }
  await overhead(at(-5.4, -6), ground + 33, antonius.yaw);
});
