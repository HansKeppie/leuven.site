import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { churchPoint } from '../../../shared/sintMichiel.ts';

const [base = 'http://localhost:8787', out = '/tmp/leuven-gamepad'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.setDefaultTimeout(45000);
  page.on('pageerror', (err) => errors.push(err.message));
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.walkTips.v1', 'seen');
    localStorage.setItem('lb.quality', '"mini"');
    // Simulate only the browser device boundary. All gameplay, collisions,
    // prompts, focus and camera updates run in the production bundle.
    window.pad = {
      connected: true,
      index: 0,
      mapping: 'standard',
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 16 }, () => ({ pressed: false })),
    };
    Object.defineProperty(navigator, 'getGamepads', { value: () => [window.pad.connected ? window.pad : null] });
  });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const sample = () =>
    page.evaluate(() => {
      const { x, z } = window.lb.U.uTorch.value;
      const { x: dx, y: dy, z: dz } = window.lb.U.uTorchDir.value;
      return { x, z, dx, dy, dz };
    });
  const settle = () =>
    page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))),
        ),
    );
  const push = async (i) => {
    await page.evaluate((i) => (window.pad.buttons[i].pressed = true), i);
    await settle();
    await page.evaluate((i) => (window.pad.buttons[i].pressed = false), i);
    await settle();
  };
  const { x, z, yaw } = churchPoint(0, 12.5);
  await page.goto(base + '/?roam=' + [x, z, yaw], { waitUntil: 'domcontentloaded' });
  await page.locator('.boot').waitFor({ state: 'detached', timeout: 90000 });
  await button('Enter church (E)').waitFor();
  await settle();
  const start = await sample();
  await page.evaluate(() => (window.pad.axes = [0, -1, 0.65, -0.36]));
  await page.waitForFunction(
    ({ x, z }) => {
      const p = window.lb.U.uTorch.value;
      return Math.hypot(p.x - x, p.z - z) > 1.4;
    },
    start,
    { timeout: 6000 },
  );
  await button('Enter church (A)').waitFor();
  await page.evaluate(() => (window.pad.connected = false));
  await settle();
  const unplugged = await sample();
  assert.ok(Math.abs(start.dy - unplugged.dy) > 0.02);
  assert.ok(Math.abs(start.dz - unplugged.dz) > 0.1);
  await page.waitForTimeout(500);
  assert.deepEqual(await sample(), unplugged);
  await button('Enter church (E)').waitFor();
  await page.keyboard.down('s');
  await page.waitForFunction(({ x, z }) => {
    const p = window.lb.U.uTorch.value;
    return Math.hypot(p.x - x, p.z - z) > 0.65;
  }, unplugged);
  await page.keyboard.up('s');
  await page.evaluate(() => {
    window.pad.connected = true;
    window.pad.axes.fill(0);
  });
  await settle();
  await push(3);
  await button('Third person').waitFor();
  await push(0);
  await button('Exit church (B)').waitFor();
  await page.screenshot({ path: join(out, 'church.png') });
  await push(1);
  await button('Enter church (A)').waitFor();
  await push(9);
  await page.locator('.roam-guide[open]').waitFor();
  await push(13);
  await page.locator('.guide-tabs button:first-child:focus').waitFor({ timeout: 5000 });
  await push(1);
  await page.locator('.roam-guide').waitFor({ state: 'hidden' });
  await push(8);
  await page.locator('.street-ui').waitFor({ state: 'detached' });
  console.log('Both sticks, unplug mid-turn, keyboard recovery, camera, church, Explore, D-pad and map passed');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
