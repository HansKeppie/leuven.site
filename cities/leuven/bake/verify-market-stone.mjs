import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [origin = 'http://127.0.0.1:8787', out = 'shots/market-stone', baseline] = process.argv.slice(2);
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(origin).hostname));
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 1000, height: 750 } });
page.setDefaultTimeout(45000);
const errors = [];
page.on('pageerror', e => errors.push(e.message));
try {
  await page.clock.setFixedTime(new Date('2026-11-25T10:00:00Z'));
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.goto(origin + '/?roam=0.375,54.65,1.368&pitch=0.34&camera=first&torch=off',
    { waitUntil: 'domcontentloaded' });
  await page.locator('.explore:enabled').waitFor();
  await page.evaluate(() => {
    const post = window.lb.e.post, render = post.render;
    post.render = function (scene, cam, ...args) {
      window.square = scene;
      return render.call(this, scene, cam, ...args);
    };
  });
  await page.waitForFunction(() => window.square?.getObjectByName('Grote Markt 16 · display') &&
    window.square.getObjectByName('Brusselsestraat · gallery') && window.lb.e.city.pending === 0);
  const settings = page.locator('.roam-options > summary');
  for (const light of ['day', 'dusk']) {
    await settings.click();
    await page.getByLabel('Street lighting').selectOption(light);
    await settings.click();
    await page.keyboard.press('h');
    await page.waitForTimeout(600);
    const frame = await page.evaluate(async () => {
      const { e, U } = window.lb;
      const copy = document.createElement('canvas');
      copy.width = 1000;
      copy.height = 750;
      const ctx = copy.getContext('2d');
      await new Promise(resolve => {
        const post = e.post, render = post.render;
        post.render = function (...args) {
          post.render = render;
          const result = render.apply(this, args);
          ctx.drawImage(e.canvas, 0, 0, copy.width, copy.height);
          resolve();
          return result;
        };
      });
      function sample(x, y, w, h) {
        const bytes = ctx.getImageData(x, y, w, h).data;
        const values = [[], [], [], []];
        for (let i = 0; i < bytes.length; i += 4) {
          for (let c = 0; c < 3; c++) values[c].push(bytes[i+c]);
          values[3].push(.2126*bytes[i] + .7152*bytes[i+1] + .0722*bytes[i+2]);
        }
        const percentile = (channel, fraction) => values[channel].sort((a,b) => a-b)[Math.floor(w*h*fraction)];
        return {
          rgb: [0,1,2].map(c => percentile(c, .5)),
          contrast: percentile(3, .95) - percentile(3, .05),
        };
      }
      return {
        image: copy.toDataURL('image/jpeg', .84),
        stone: sample(246, 222, 14, 122),
        lottery: sample(284, 499, 64, 15),
        bank: sample(782, 548, 41, 14),
        sun: U.uSunDir.value.y,
      };
    });
    const { image, stone, lottery, bank, sun } = frame;
    console.log(light, { stone, lottery, bank, sun });
    await writeFile(join(out, light + '.jpg'), Buffer.from(image.split(',')[1], 'base64'));
    assert.ok(light === 'day' ? sun > .7 : sun < .1);
    if (baseline !== 'baseline') {
      const [r, g, b] = stone.rgb;
      assert.ok(r > g && g > b && b > 95);
      assert.ok(lottery.contrast > 44 && bank.contrast > 40);
    }
    await page.keyboard.press('h');
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
