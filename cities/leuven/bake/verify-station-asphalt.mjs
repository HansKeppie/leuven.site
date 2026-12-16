import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { stationJunction } from '../../../shared/martelarenplein.ts';

await streetWalk('station-asphalt', async ({ page, arrive, walk, look, overhead, syncAim }) => {
  await page.setViewportSize({ width: 1360, height: 744 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = () => window.scene?.getObjectByName('Martelarenplein · Industriekoepel')?.count === 1;
  const avenue = { x: 954.3, z: -140.7 };
  await arrive({ x: 1005.32, z: -146.92 }, avenue, ready, process.env.SMALL === '1');
  await page.keyboard.press('v');
  await page.waitForTimeout(540);
  await syncAim();
  await look('monument', avenue, -0.216);
  await page.keyboard.press('v');
  await page.waitForTimeout(500);
  await syncAim();
  await look('avenue', avenue, -0.09);
  await walk({ x: 1002.17, z: -148.235 });
  await look('north', { x: 986, z: -189 }, -0.186);
  await look('south', { x: 1006, z: -109 }, -0.152);
  await walk({ x: 989.32, z: -144.3 });
  await look('crossing', stationJunction, -0.137);
  await overhead(stationJunction, 108, 0.254);
  // Compare the actual pixels on each leg with adjacent plaza stone.
  // Medians keep passing traffic and the dashed markings out of the result.
  const values = await page.evaluate(async (png) => {
    const source = new Image();
    source.src = 'data:image/png;base64,' + png;
    await source.decode();
    const canvas = document.createElement('canvas');
    const w = canvas.width = source.width, h = canvas.height = source.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(source, 0, 0);
    const pixels = ctx.getImageData(0, 0, w, h).data;
    const metres = h * 0.5 * window.cam.projectionMatrix.elements[5] / (108 - (window.lb.U.uTorch.value.y - 1.43));
    const angle = 0.254 + Math.atan2(0.251, 0.968);
    const c = metres * Math.cos(angle), s = metres * Math.sin(angle);
    const sample = (e, d) => {
      const i = 4 * (Math.round(w / 2 + e * c + d * s) + w * Math.round(h / 2 - e * s + d * c));
      return Math.round((pixels[i] + pixels[i + 1] + pixels[i + 2]) / 3);
    };
    return ['west', 'north', 'south'].map(leg => {
      const median = offset => Array.from({ length: 51 }, (_, n) => {
        const d = 10 + n * 0.46;
        return leg === 'west' ? sample(-d, offset) : sample(offset, leg === 'south' ? d : -d);
      }).sort((a, b) => a - b)[25];
      return { leg, asphalt: median(1.46), stone: median(11.5) };
    });
  }, (await page.screenshot()).toString('base64'));
  console.log(values);
  if (!process.env.BASELINE) {
    for (const { leg, asphalt, stone } of values)
      assert.ok(asphalt + 24 < stone, leg + ' must read as a road through the plaza');
  }
});
