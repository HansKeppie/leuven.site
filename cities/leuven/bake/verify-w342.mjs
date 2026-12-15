import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { artBarber, frontPoint } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(artBarber, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
await streetWalk('w342', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Tessenstraat - Fonteinstraat · Barber ARJ')
    : () => window.scene?.getObjectByName('ArtBarber_Door');
  const door = front(artBarber.door, 0),
    sign = front(1.157, -0.094);

  await arrive(front(-13.163, 2.611), door, ready, small);
  await look('south', front(-4.633, 0), 0.163);
  await walk(front(-5.964, 3.737));
  await look('arcade', front(-1.532, 0), 0.069);
  await look('balcony', front(-1.682, 0), 0.476);
  await walk(front(-0.979, 9.317));
  await look('front', front(-0.88, 0), 0.244);
  await look('upper', front(-1.26, 0), 0.81);
  await walk(front(-0.129, 4.236));
  await look('entry', front(-0.064, 0), 0.011);
  await look('awning', front(-0.429, 0), 0.393);
  await walk(front(artBarber.door, 2.171));
  // Leave time for the passer-by to clear the left pillar.
  await page.waitForTimeout(2950);
  await look('door', door, -0.096);
  if (!baseline) {
    await walk(front(artBarber.door, 1.243));
    await look('letters', front(-0.046, 0), -0.187);
  }
  await walk(front(1.026, 1.978));
  await look('bench', sign, -0.195);
  await look('glass', sign, 0.127);
  await walk(front(4.816, 2.561));
  await look('pole', front(1.027, 0), 0.036);
  await walk(front(10.289, 4.113));
  await look('north', front(1.888, 0), 0.22);
  await walk(front(4.043, 1.822));
  await walk(front(-4.806, 1.853));
  await walk(front(-11.336, 2.442));
  if (!baseline) {
    for (const n of ['ArtBarber_Posters', 'ArtBarber_Door', 'ArtBarber_Bench'])
      assert.equal(await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length, n), 1);
    assert.equal(
      await page.evaluate(
        () => window.scene.getObjectsByProperty('name', 'Tessenstraat - Fonteinstraat · Barber ARJ').length,
      ),
      0,
    );
  }
  await overhead(front(0, -2.16), 55.7, artBarber.yaw);
});
