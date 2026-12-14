import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { STREET_EYE_HEIGHT } from '../../../shared/game.ts';
import { portal, portalPoint, portalHeight } from '../../../shared/pieterskerk.ts';

const [origin = 'http://localhost:8787', out = '/tmp/leuven-pieterskerk'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (m) => {
    if (/shader error|webgl.*invalid|Sint-Pieterskerk portal unavailable/i.test(m.text())) errors.push(m.text());
  });
  const shot = async (name) => {
    await page.waitForTimeout(380);
    await page.screenshot({ path: join(out, name + '.jpg'), quality: 94 });
  };
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', window.name === 'small' ? '"mini"' : '"medium"');
  });
  async function arrive(u, d) {
    const start = portalPoint(u, d);
    await page.goto(origin + '/?roam=' + [start.x, start.z, portal.yaw], { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.street-head span:text("Free roam")');
    await page.evaluate(({ x, z, yaw }) => {
      const post = window.lb.e.post,
        draw = post.render;
      post.render = function (scene, cam, ...args) {
        window.portal = scene.getObjectByName('Sint-Pieterskerk · south portal and Jacquemart');
        window.pitch = cam.rotation.x;
        const p = cam.position;
        window.distance = (p.x - x) * Math.sin(yaw) + (p.z - z) * Math.cos(yaw);
        window.portalFrames?.push([window.distance, p.x, p.y, p.z]);
        return draw.call(this, scene, cam, ...args);
      };
    }, portal);
    await page.waitForFunction(
      () =>
        window.portal?.visible &&
        ['Dorpels', 'Zuidportaal', 'Uurwerk', 'Meester_Jan', 'Eiken_deuren', 'Maaswerkglas'].every((n) =>
          window.portal.getObjectByName(n),
        ) &&
        window.lb.e.city.pending === 0,
    );
    await page.keyboard.press('v');
    await page.keyboard.press('h');
    await page.waitForTimeout(600);
  }
  async function look(height) {
    const dy = Math.round((height - (await page.evaluate(() => window.pitch))) / 0.0036);
    await page.mouse.move(720, 440);
    await page.mouse.down();
    await page.mouse.move(720, 440 - dy);
    await page.mouse.up();
  }
  async function walk(key, d) {
    const forward = key === 'w';
    await page.evaluate(() => {
      window.portalFrames = [];
    });
    await page.keyboard.down(key);
    try {
      await page.waitForFunction(
        ({ forward, d }) => (forward ? window.distance <= d : window.distance >= d),
        { forward, d },
        { timeout: 27000 },
      );
    } finally {
      await page.keyboard.up(key);
    }
    const frames = await page.evaluate(() => {
      const frames = window.portalFrames;
      window.portalFrames = undefined;
      return frames;
    });
    const [end] = frames.at(-1);
    assert.ok(Math.abs(end - d) < 0.45, JSON.stringify({ d, end }));
    if (d > 8) return;
    const steps = frames.filter(([v]) => v <= 6.5);
    assert.ok(steps.length >= 14);
    let largest = 0;
    for (const [i, [v, x, y, z]] of steps.entries()) {
      if (i) largest = Math.max(largest, Math.abs(y - steps[i - 1][2]));
      const h = portalHeight(x, z);
      if (h !== undefined) assert.ok(Math.abs(y - STREET_EYE_HEIGHT - h) < 0.013, JSON.stringify({ v, y, h }));
    }
    const rise = Math.abs(steps.at(-1)[2] - steps[0][2]);
    assert.ok(rise > 0.22 && rise < 0.42, 'rise ' + rise);
    assert.ok(largest < 0.055, 'camera jump ' + largest);
    console.log(key, steps.length, 'frames, rise', rise.toFixed(3), 'm, largest change', largest.toFixed(3), 'm');
  }
  await arrive(-1.04, 29);
  await look(0.42);
  await shot('square');
  await look(0.804);
  await shot('clock');
  await look(0.284);
  await walk('w', 9.75);
  await shot('portal');
  await look(-0.056);
  await shot('approach');
  await walk('w', 1.22);
  await shot('left');
  await walk('s', 7.4);
  await page.evaluate(() => {
    window.name = 'small';
  });
  await arrive(1.04, 9.75);
  await look(-0.12);
  await shot('right-approach');
  await walk('w', 1.22);
  await shot('right');
  await walk('s', 7.4);
  await page.evaluate(() => {
    const post = window.lb.e.post,
      draw = post.render;
    post.render = function (scene, cam, ...args) {
      const o = cam.clone();
      o.position.set(40, 87, 52);
      o.up.set(0.5615, 0, -0.82747);
      o.lookAt(40, 27, 52);
      o.updateMatrixWorld(true);
      return draw.call(this, scene, o, ...args);
    };
  });
  await shot('roof');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
