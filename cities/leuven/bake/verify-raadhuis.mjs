import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { hallPoint as point } from '../../../shared/stadhuis.ts';

const [origin = 'http://localhost:8787', out = '/tmp/leuven-raadhuis'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (m) => {
    if (/shader error|webgl.*invalid|town hall ornament unavailable|stonework unavailable/i.test(m.text()))
      errors.push(m.text());
  });
  const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 94 });
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', '"medium"');
  });
  const bearing = (p, q) => Math.atan2(p.x - q.x, p.z - q.z);
  const start = point(-10, -12);
  let yaw = bearing(start, point(-17, -12));
  await page.goto(origin + '/?roam=' + [start.x, start.z, yaw], { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.street-head span:text("Free roam")');
  await page.evaluate(() => {
    const post = window.lb.e.post,
      draw = post.render;
    post.render = function (scene, cam, ...args) {
      window.scene = scene;
      window.cam = cam;
      return draw.call(this, scene, cam, ...args);
    };
  });
  await page.waitForFunction(
    () =>
      window.scene?.getObjectByName('Naamsestraat')?.getObjectByName('Kelder') &&
      window.scene.getObjectByName('Nissen')?.count === 76 &&
      window.scene.getObjectByName('Maaswerk')?.count === 39 &&
      window.lb.e.city.pending === 0,
  );
  await page.keyboard.press('v');
  await page.keyboard.press('h');
  await page.waitForTimeout(500);
  let pitch = await page.evaluate(() => window.cam.rotation.x);
  const position = () =>
    page.evaluate(() => {
      const { x, z } = window.lb.U.uTorch.value;
      return { x, z };
    });
  async function aim(to, height = 0) {
    const delta = bearing(await position(), to) - yaw;
    const dx = Math.round(Math.atan2(Math.sin(delta), Math.cos(delta)) / 0.004),
      dy = Math.round((height - pitch) / 0.0036);
    const x = 720 + Math.round(dx / 2),
      y = 440 + Math.round(dy / 2);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - dx, y - dy);
    await page.mouse.up();
    yaw += dx * 0.004;
    pitch += dy * 0.0036;
  }
  async function walk(to) {
    await aim(to);
    await page.keyboard.down('w');
    try {
      await page.waitForFunction(
        ({ x, z }) => {
          const p = window.lb.U.uTorch.value;
          return Math.hypot(p.x - x, p.z - z) < 0.25;
        },
        to,
        { timeout: 15000 },
      );
    } finally {
      await page.keyboard.up('w');
    }
    const p = await position();
    assert.ok(Math.hypot(p.x - to.x, p.z - to.z) < 0.44, JSON.stringify(p));
    console.log('walked to', p.x.toFixed(2), p.z.toFixed(2));
  }
  async function look(name, to, height) {
    await aim(to, height);
    await page.waitForTimeout(450);
    await shot(name);
  }
  await walk(point(-17, -12));
  await look('corner', point(-17, -5.86), 0.51);
  await walk(point(-20.8, -11));
  await walk(point(-21.45, -7));
  await walk(point(-24.8, 0));
  await look('cellar', point(-18.38, 0), 0.04);
  await look('windows', point(-18.38, 0), 0.79);
  await walk(point(-24, 12));
  await look('side', point(-17, 2), 0.59);
  const framing = () => page.evaluate(() => window.cam.matrixWorld.toArray());
  const before = await framing();
  const light = page.locator('select[aria-label="Street lighting"]');
  assert.equal(await light.inputValue(), 'day');
  await page.keyboard.press('l');
  await page.waitForTimeout(1200);
  assert.equal(await light.inputValue(), 'dusk');
  const after = await framing();
  assert.ok(after.every((v, i) => Math.abs(v - before[i]) < 0.01));
  await shot('dusk');
  await walk(point(-21.45, 0));
  await look('door', point(-18.38, 0), 0.02);
  await walk(point(-21.45, -7));
  await walk(point(-20.8, -11));
  await walk(point(-17, -12));
  await look('corner-dusk', point(-17, -5.86), 0.51);
  await walk(start);
  await page.keyboard.press('l');
  await page.keyboard.press('l');
  await page.keyboard.press('l');
  assert.equal(await light.inputValue(), 'day');
  await page.evaluate(() => {
    const post = window.lb.e.post,
      draw = post.render;
    post.render = function (scene, cam, ...args) {
      const o = cam.clone();
      o.position.set(44, 109, 96);
      o.up.set(0, 0, -1);
      o.lookAt(44, 36, 96);
      o.updateMatrixWorld(true);
      return draw.call(this, scene, o, ...args);
    };
  });
  await page.waitForTimeout(700);
  await shot('roof');
  assert.deepEqual(errors, []);
  console.log('Grote Markt to Naamsestraat and back at dusk');
} finally {
  await browser.close();
}
