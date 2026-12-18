import { lightingWalk } from './lightingWalk.mjs';
import { rennesPoint as at, rennesLocal } from '../../../shared/rennes.ts';
import assert from 'node:assert/strict';
await lightingWalk('Ride under the bridge', async ({ page, arrive, shot, select }) => {
  for (const [name, upper, sign] of [
    ['uphill', false, 1],
    ['downhill', false, -1],
    ['northbound', true, 1],
    ['southbound', true, -1],
  ]) {
    const road = (t) => (upper ? at(t * sign, sign * 4) : at(sign * (1.59 - 0.066 * t) - 0.28, -t * sign));
    await arrive(road(-22), road(26));
    await select('Street lighting', sign > 0 ? 'night' : 'day');
    await select('Weather', sign > 0 ? 'clear' : 'rain');
    await page.keyboard.press('c');
    await page.waitForTimeout(410);
    await page.keyboard.down('w');
    const start = Date.now();
    let did = false;
    let mn = 999,
      mx = -999,
      here;
    try {
      while (Date.now() - start < 18000) {
        const { x, z, y } = await page.evaluate(() => ({
          x: window.lb.U.uTorch.value.x,
          z: window.lb.U.uTorch.value.z,
          y: window.cam.position.y,
        }));
        const { u, v } = rennesLocal(x, z);
        here = { x, z, u, v, y };
        const t = sign * (upper ? u : -v);
        if (t > -7 && t < 7) {
          mn = Math.min(mn, y);
          mx = Math.max(mx, y);
          if (!did && t > -1) {
            did = true;
            await shot(name);
          }
        }
        if (t > 18) break;
        await page.waitForTimeout(50);
      }
    } finally {
      await page.keyboard.up('w');
    }
    console.log(name, here, mn, mx, Date.now() - start);
    assert.ok(did && (upper ? mn > 53 && mx < 57 : mn > 46 && mx < 50.6));
    assert.ok(sign * (upper ? here.u : -here.v) > 18);
  }
});
