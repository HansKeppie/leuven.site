import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const [origin = 'http://localhost:5173', out = 'shots/longboard'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  for (const touch of [false, true]) {
    const page = await browser.newPage({
      viewport: touch ? { width: 390, height: 844 } : { width: 1440, height: 810 },
      hasTouch: touch,
      isMobile: touch,
    });
    page.setDefaultTimeout(45000);
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => {
      if (r.status() >= 400 && new URL(r.url()).pathname.startsWith('/game/')) errors.push(r.url());
    });
    await page.addInitScript(() => {
      sessionStorage.setItem('lb.force', '1');
      localStorage.setItem('lb.quality', '"medium"');
    });
    await page.goto(origin + '/?roam=419,122,1.82', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.street-head span:text("Free roam")');
    await page.evaluate(() => {
      const post = window.lb.e.post,
        draw = post.render;
      post.render = function (scene, cam, ...args) {
        window.board = scene.getObjectByName('Leuven · electric longboard');
        window.boardCam = cam;
        return draw.call(this, scene, cam, ...args);
      };
    });
    const mount = () =>
      touch ? page.getByRole('button', { name: 'Ride board', exact: true }).tap() : page.keyboard.press('b');
    const dismount = () =>
      touch ? page.getByRole('button', { name: 'Dismount', exact: true }).tap() : page.keyboard.press('b');
    const ready = () => page.waitForFunction(() => window.board?.visible && window.board.getObjectByName('Wheel'));
    await mount();
    await ready();
    await page.waitForTimeout(720);
    const start = await page.evaluate(() => {
      const wheels = [];
      const board = window.board;
      board.traverse((o) => {
        if (o.name === 'Wheel') wheels.push(o);
      });
      const screens = wheels.map((o) => o.getWorldPosition(o.position.clone()).project(window.boardCam).toArray());
      return {
        screens,
        angle: wheels[0].rotation.x,
        x: board.position.x,
        parts: board.getObjectsByProperty('isMesh', true).length,
      };
    });
    assert.equal(start.parts, 9);
    assert.equal(start.screens.length, 4);
    assert.ok(
      start.screens.every(([x, y, z]) => Math.abs(x) < 1 && Math.abs(y) < 1 && Math.abs(z) < 1),
      JSON.stringify(start.screens),
    );
    if (!touch) {
      const help = await page.locator('.street-help').boundingBox();
      assert.ok(help && start.screens.every(([, y]) => ((1 - y) * page.viewportSize().height) / 2 < help.y - 12));
    }
    await page.screenshot({ path: join(out, touch ? 'phone.jpg' : 'deck.jpg'), quality: 94 });
    if (!touch) {
      await page.keyboard.down('w');
      await page.waitForFunction(
        ({ x, angle }) =>
          window.board.position.x < x - 4 && Math.abs(window.board.getObjectByName('Wheel').rotation.x - angle) > 0.05,
        start,
      );
      await page.keyboard.up('w');
      await page.mouse.move(840, 380);
      await page.mouse.down();
      await page.mouse.move(910, 425, { steps: 4 });
      await page.mouse.up();
      await page.waitForTimeout(800);
      const rest = await page.evaluate(() => window.board.getObjectByName('Wheel').rotation.x);
      await page.waitForTimeout(300);
      assert.equal(await page.evaluate(() => window.board.getObjectByName('Wheel').rotation.x), rest);
      await page.keyboard.press('v');
      await page.waitForFunction(() => !window.board.visible);
      await page.keyboard.press('v');
      await ready();
    }
    await dismount();
    await page.waitForFunction(() => !window.board.visible);
    await mount();
    await ready();
    assert.equal(await page.evaluate(() => window.board.getObjectsByProperty('name', 'Wheel').length), 4);
    await dismount();
    await page.waitForSelector('.street-head span:text("Free roam")');
    console.log(
      touch
        ? 'Touch mount, framing and dismount passed'
        : 'Desktop ride, wheel motion, stop, camera and remount passed',
    );
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
