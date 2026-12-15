import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { marketEntrance } from '../../../shared/beckerRemy.ts';

const [origin = 'http://127.0.0.1:8797', output = 'shots/bouquet-cue'] = process.argv.slice(2);
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(origin).hostname));
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 900, height: 600 } });
const issues = [];
page.on('pageerror', (err) => issues.push(err.message));
const button = (name) => page.getByRole('button', { name, exact: true });
const press = (key) => page.keyboard.press(key);
const cue = page.locator('.bouquet-cue');
const give = button('Give flowers (F)');
const shot = (name) => page.screenshot({ path: join(output, name + '.jpg'), quality: 90 });
async function wrap() {
  await button('Make bouquet (E)').click();
  await button('Daisy').waitFor();
  for (const key of ['1', '2', '3', 'Enter']) await press(key);
  await page.waitForFunction(() => window.scene?.getObjectByName('My bouquet')?.visible);
  await page.locator('.street-ui.making-flowers').waitFor({ state: 'detached' });
}
async function handoff(kind) {
  await page.waitForFunction((kind) => window.marked()?.name === kind, kind);
  await give.waitFor();
  await page.evaluate(() => { window.recipient = window.marked(); });
  await press('f');
  await page.waitForFunction(() => {
    const hand = window.recipient.getObjectByName('f1R');
    const p = hand.getWorldPosition(hand.position.clone());
    return window.scene.children.some((c) => c.name === 'Gift bouquet' && c.visible && c.position.distanceTo(p) < 0.01);
  });
  assert.ok(await cue.isHidden() && await give.isHidden());
  console.log('Bouquet reached the marked ' + kind);
}

try {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const { x, z, yaw } = marketEntrance;
  await page.goto(origin + '/?roam=' + [x, z, yaw].join(','), { waitUntil: 'domcontentloaded' });
  await button('Make bouquet (E)').waitFor();
  await page.evaluate(() => {
    const post = window.lb.e.post;
    const render = post.render;
    post.render = function (scene, cam, ...args) {
      window.scene = scene;
      window.camera = cam;
      return render.call(this, scene, cam, ...args);
    };
    // Read the rendered tip independently of the action. Match it against the
    // world positions of people the game actually rendered on this frame.
    window.marked = () => {
      const cue = document.querySelector('.bouquet-cue');
      if (!cue || cue.hidden) return;
      const r = cue.getBoundingClientRect();
      const market = window.scene.getObjectByName('De Becker Remyplein');
      return [...market.children, ...window.scene.children].find((c) => {
        if (!c.visible || !c.parent.visible || !['Market walk', 'Shopper', 'walking'].includes(c.name)) return false;
        const p = c.position.clone();
        p.y += 1.96;
        p.project(window.camera);
        const dx = (p.x + 1) * innerWidth / 2 - r.x - r.width / 2;
        const dy = (1 - p.y) * innerHeight / 2 - r.y - r.height / 2 - 23;
        return Math.hypot(dx, dy) < 2;
      });
    };
  });
  assert.ok(await cue.isHidden());
  await wrap();
  await cue.waitFor();
  await shot('shopper');
  await press('v');
  await page.setViewportSize({ width: 360, height: 680 });
  await page.waitForFunction(() => {
    const r = document.querySelector('.bouquet-cue').getBoundingClientRect();
    return r.left >= 6 && r.right < innerWidth - 6 && r.top >= 6 && r.bottom < innerHeight - 6;
  });
  await shot('portrait');
  await page.setViewportSize({ width: 900, height: 600 });
  await press('v');
  await handoff('Shopper');
  await wrap();
  assert.ok(await cue.isHidden() && await give.isHidden());
  await press('f');
  assert.ok(await page.evaluate(() => window.scene.getObjectByName('My bouquet')?.visible));
  console.log('Already carrying flowers, no second handoff');
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => window.camera.rotation.y < -2.7);
  await page.keyboard.up('ArrowRight');
  await page.waitForFunction(() => {
    const actor = window.marked();
    if (actor?.name !== 'Market walk') return false;
    if (actor !== window.moving) {
      window.moving = actor;
      window.start = actor.position.clone();
    }
    return actor.position.distanceTo(window.start) > 0.28;
  }, undefined, { timeout: 50000 });
  await shot('moving');
  await handoff('Market walk');
  await wrap();
  await press('m');
  await page.locator('.roam-places').getByRole('button', { name: 'Diestsestraat', exact: true }).click();
  await page.waitForFunction(() => !window.scene.getObjectByName('De Becker Remyplein').visible);
  await page.keyboard.down('w');
  try {
    await page.waitForFunction(() => {
      const actor = window.marked();
      const p = window.lb.U.uTorch.value;
      return actor?.name === 'walking' && Math.hypot(actor.position.x - p.x, actor.position.z - p.z) < 2.85;
    });
  } finally {
    await page.keyboard.up('w');
  }
  await shot('diestsestraat');
  await handoff('walking');
  assert.deepEqual(issues, []);
} catch (error) {
  await shot('failed');
  throw error;
} finally {
  await browser.close();
}
