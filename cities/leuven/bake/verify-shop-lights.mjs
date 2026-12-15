import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { streetWalk } from './streetWalk.mjs';

await streetWalk('shop-lights', async ({ page, arrive }) => {
  await page.setViewportSize({ width: 1200, height: 650 });
  await page.clock.setFixedTime(new Date('2026-11-25T10:00:00Z'));
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await arrive({ x: 272.33, z: -53.12 }, { x: 271, z: -61.72 }, () =>
    window.scene?.getObjectByName('DiestEast_Frame')?.visible);
  await page.keyboard.press('t');
  for (const light of ['dusk', 'night', 'day']) {
    await page.keyboard.press('h');
    const settings = page.locator('.roam-options > summary');
    await settings.click();
    await page.getByLabel('Street lighting').selectOption(light);
    await settings.click();
    await page.keyboard.press('h');
    await page.waitForTimeout(1000);
    const lamps = await page.evaluate(() => {
      const { U } = window.lb;
      const sources = U.uStreetLampLights.value.slice(0, U.uStreetLampCount.value);
      return {
        torch: U.uTorch.value.w,
        level: U.uLamps.value,
        row: sources.filter(l => l.x > 264 && l.x < 279 && l.z > -63 && l.z < -60).map(l => l.w).sort((a,b) => a-b),
      };
    });
    console.log(light, lamps);
    assert.equal(lamps.torch, 0);
    if (light === 'day') {
      assert.equal(lamps.level, 0);
      assert.deepEqual(lamps.row, []);
      continue;
    }
    assert.equal(lamps.row.length, 6);
    assert.ok(lamps.row[1] < lamps.row[2] && lamps.row[3] < lamps.row[4]);
    assert.equal(lamps.level, light === 'dusk' ? .83 : 1);
    // Sample one unmodified frame. Use medians across the panes and paving
    // strips to avoid shelves, stone joints and passing pedestrians.
    const { image, windows, signs, paving } = await page.evaluate(async () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 650;
      const ctx = canvas.getContext('2d');
      const { e } = window.lb;
      await new Promise(resolve => {
        const post = e.post, render = post.render;
        post.render = function (...args) {
          post.render = render;
          const result = render.apply(this, args);
          ctx.drawImage(e.canvas, 0, 0, canvas.width, canvas.height);
          resolve();
          return result;
        };
      });
      function sample(x, y, w, h) {
        const data = ctx.getImageData(x, y, w, h).data;
        const luma = [];
        for (let i = 0; i < data.length; i += 4)
          luma.push(.2126 * data[i] + .7152 * data[i + 1] + .0722 * data[i + 2]);
        luma.sort((a, b) => a - b);
        const p = fraction => luma[Math.floor(w * h * fraction)];
        return { median: Math.round(p(.5)), contrast: Math.round(p(.95) - p(.05)) };
      }
      return {
        image: canvas.toDataURL('image/jpeg', .83),
        windows: [[209, 229], [476, 246], [758, 273]].map(([x, w]) => sample(x, 303, w, 46).median),
        // Both Orange signs are above the lettering on the glazed transom next door.
        signs: [[209, 218, 227], [477, 221, 175], [783, 243, 226]].map(([x, y, w]) => sample(x, y, w, 39).contrast),
        // Follow the left shoe display out into the street.
        paving: [[778, 465], [832, 503], [917, 560]].map(([x, y]) => sample(x, y, 117, 18).median),
      };
    });
    console.log(light, { windows, signs, paving });
    await writeFile(join(process.argv[3] ?? '/tmp/leuven-shop-lights', light + '.jpg'),
      Buffer.from(image.split(',')[1], 'base64'));
    assert.ok(windows[1] < windows[0] - 15 && windows[0] < windows[2] - 15);
    assert.ok(signs.every(contrast => contrast > 40));
    assert.ok(paving[0] > paving[1] && paving[1] > paving[2] && paving[0] > paving[2] + 10);
  }
});
