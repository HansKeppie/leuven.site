import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { heverleeDoor, localRail } from '../../../shared/spoorlijn.ts';
import { atRamp, heightOnPlatform, rampTop } from '../../../shared/heverlee.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { tilesDir } from '../../../server/src/core/load.ts';

const floor = readStreetGround(tilesDir());
await streetWalk('heverlee', async ({ page, arrive, walk, look, syncAim, position, shot }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () => window.scene.getObjectByName('Naamsesteenweg · overweg')?.visible;
  const corner = { x: -331, z: 1925.71 };
  await arrive(heverleeDoor, { x: -368, z: 1937 }, ready);
  await look('door', { x: -326, z: 1917 }, -0.014);
  await page.keyboard.press('h');
  const ride = page.getByRole('button', { name: 'Ride to Leuven (E)', exact: true });
  await page.keyboard.press('e');
  await ride.waitFor();
  await page.waitForTimeout(500);
  await syncAim();
  await page.keyboard.press('h');
  await page.evaluate(() => {
    const { e, U } = window.lb;
    const render = e.post.render;
    window.heights = [];
    e.post.render = function (scene, cam, ...args) {
      const { x, y, z } = U.uTorch.value;
      window.heights.push({ x, y: y - 1.43, z });
      return render.call(this, scene, cam, ...args);
    };
  });
  const end = atRamp(-54.99);
  console.log('platform', await position());
  await look('platform', end, -0.047);
  await walk(atRamp(-37));
  await look('exit', end, -0.104);
  await walk(end);
  await look('south', { x: -325, z: 1962 }, 0.102);
  await look('north', corner, 0.065);
  await walk(corner);
  await look('corner', { x: -319, z: 1904 }, 0.186);
  await look('level', { x: -325, z: 1958 }, 0.041);
  await walk({ x: -332.1, z: 1919.93 });
  await look('kiosk', { x: -339.7, z: 1922.57 }, 0.034);
  await walk(corner);
  await walk(end);
  await look('return', atRamp(-35), 0.073);
  await walk(atRamp(-32));
  await page.keyboard.press('h');
  await ride.waitFor();
  await shot('back');
  const samples = await page.evaluate(() => window.heights);
  let dy = 0,
    step = 0;
  let previous = samples[0];
  for (const p of samples) {
    const { u, d } = localRail(1, p);
    const y = u >= rampTop && d < -2 && d > -6.5 ? heightOnPlatform : floor(p.x, p.z);
    dy = Math.max(dy, Math.abs(y - p.y));
    step = Math.max(step, Math.hypot(p.x - previous.x, p.z - previous.z));
    previous = p;
  }
  console.log('Heverlee', samples.length, 'frames, max height error', dy, 'max step', step);
  assert.ok(dy < 0.014 && step < 0.45);
});
