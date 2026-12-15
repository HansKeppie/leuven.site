import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const [base = 'http://localhost:8787', out = '/tmp/leuven-travel-motion'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  let storageState;
  for (const first of [true, false]) {
    const page = await browser.newPage({
      viewport: { width: 980, height: 680 },
      reducedMotion: 'no-preference',
      storageState,
    });
    page.setDefaultTimeout(45000);
    page.on('pageerror', (err) => errors.push(err.message));
    await page.addInitScript(() => {
      sessionStorage.setItem('lb.force', '1');
      localStorage.setItem('leuven.multiplayer', 'off');
      localStorage.setItem('leuven.walkTips.v1', 'seen');
      localStorage.setItem('lb.quality', '"mini"');
    });
    const button = (name) => page.getByRole('button', { name, exact: true });
    const options = page.locator('.roam-options > summary');
    const control = page.getByLabel('Travel motion');
    const set = async (value) => {
      await options.click();
      await control.selectOption(value);
      await options.click();
    };
    await page.goto(base + '/?roam=979,-127,2.04', { waitUntil: 'domcontentloaded' });
    await page.locator('.boot').waitFor({ state: 'detached', timeout: 90000 });
    await page.locator('.explore:enabled').waitFor();
    assert.equal(await control.inputValue(), first ? 'system' : 'reduced');
    await page.evaluate(() => {
      window.framesSeen = [];
      const post = window.lb.e.post;
      const draw = post.render;
      post.render = function (scene, cam, ...args) {
        const { x, z } = window.lb.U.uTorch.value;
        const yaw = cam.rotation.y;
        const bike = scene.getObjectByName('Leuven · city bike');
        window.framesSeen.push({
          yaw,
          pitch: cam.rotation.x,
          fov: cam.fov,
          x,
          z,
          side: (cam.position.x - x) * Math.cos(yaw) - (cam.position.z - z) * Math.sin(yaw),
          bank: bike?.visible ? bike.rotation.z : null,
        });
        return draw.call(this, scene, cam, ...args);
      };
    });
    const begin = () =>
      page.evaluate(() => {
        window.framesSeen = [];
      });
    const samples = () => page.evaluate(() => window.framesSeen);
    const range = (rows, field) => Math.max(...rows.map((p) => p[field])) - Math.min(...rows.map((p) => p[field]));
    if (first) {
      await set('reduced');
      storageState = await page.context().storageState();
      await set('full');
      await page.emulateMedia({ reducedMotion: 'reduce' });
    }
    await page.waitForTimeout(1000);
    await begin();
    await page.keyboard.down('Shift');
    await page.keyboard.down('w');
    await page.waitForFunction(
      () =>
        window.framesSeen.length > 15 &&
        Math.hypot(
          window.framesSeen[0].x - window.framesSeen.at(-1).x,
          window.framesSeen[0].z - window.framesSeen.at(-1).z,
        ) > 2,
    );
    await page.keyboard.up('w');
    await page.keyboard.up('Shift');
    const walking = await samples();
    console.log(first ? 'Full' : 'Reduced', 'bob span', range(walking, 'side'), 'FOV span', range(walking, 'fov'));
    assert.equal(range(walking, 'side') > 0.003, first);
    assert.equal(range(walking, 'fov') > 0.1, first);
    await page.keyboard.press('c');
    await button('Dismount').waitFor();
    await page.keyboard.down('w');
    await page.waitForTimeout(800);
    await begin();
    await page.keyboard.down('d');
    await page.waitForFunction(
      () => window.framesSeen.length >= 5 && Math.abs(window.framesSeen[0].yaw - window.framesSeen.at(-1).yaw) > 0.3,
    );
    await page.keyboard.up('d');
    await page.keyboard.up('w');
    const cycling = (await samples()).filter((p) => p.bank !== null);
    assert.ok(cycling.length >= 4);
    const lean = Math.max(...cycling.map((p) => Math.abs(p.bank)));
    console.log('bike turn', range(cycling, 'yaw'), 'lean', lean);
    assert.equal(lean > 0.01, first);
    await page.screenshot({ path: join(out, first ? 'full.png' : 'reduced.png') });
    if (!first) {
      await button('Explore').click();
      await button('Sint-Michielskerk').click();
      await button('Enter church (E)').waitFor();
      await begin();
      await page.keyboard.down('w');
      await page.waitForFunction(
        () =>
          window.framesSeen.length > 5 &&
          Math.hypot(
            window.framesSeen[0].x - window.framesSeen.at(-1).x,
            window.framesSeen[0].z - window.framesSeen.at(-1).z,
          ) > 3,
      );
      await page.keyboard.up('w');
      const approach = await samples();
      assert.ok(range(approach, 'pitch') < 0.0001);
      console.log('steady church approach', approach.at(-1).pitch);
      await set('system');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.keyboard.down('ArrowLeft');
      await page.waitForTimeout(400);
      await page.keyboard.up('ArrowLeft');
      assert.ok(range(await samples(), 'yaw') > 0.1);
    }
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
