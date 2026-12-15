import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, lama, lamaParijs } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(lama, u, d);
const side = (u, d) => frontPoint(lamaParijs, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';

await streetWalk('w313', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Minderbroedersstraat · Lama Nachtwinkel')
    : () => window.scene?.getObjectByName('Lama_Moon');
  const door = front(0.418, 0),
    mural = side(-2.086, 0);
  await arrive(front(9.71, 3.89), door, ready, small);
  await look('west', door, 0.179);
  await walk(front(0.418, 4.19));
  await look('front', door, 0.162);
  await look('top', door, 1.015);
  await walk(front(0.418, 2.049));
  await look('moon', door, 0.016);
  await walk(front(0.418, 1.173));
  await walk(front(1.628, 2.02));
  await walk(front(-7.614, 3.7));
  await look('east', door, 0.162);
  await look('bay', front(lama.left, 0), 0.913);
  await walk(side(-9.01, 3.75));
  await look('south', mural, 0.212);
  await walk(side(-2.086, 3.48));
  await look('side', mural, 0.155);
  await walk(side(-2.086, 1.856));
  await look('lama', mural, 0.023);
  await walk(side(-2.086, 1.211));
  await walk(front(-5.058, 2.748));
  await look('corner', front(lama.left, 0), 0.289);
  await walk(front(8.494, 2.51));
  if (!baseline) {
    for (const name of ['Lama_Moon', 'Lama_Llama'])
      assert.equal(await page.evaluate((n) => window.scene.getObjectsByProperty('name', n).length, name), 1);
    assert.equal(
      await page.evaluate(
        () => window.scene.getObjectsByProperty('name', 'Minderbroedersstraat · Lama Nachtwinkel').length,
      ),
      0,
    );
  }
  await overhead(front(0, -1.882), 48.28, -lama.yaw);
});
