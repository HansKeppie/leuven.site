import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { forecourt } from '../../../shared/denDreef.ts';

const [origin = 'http://127.0.0.1:8797', output = 'shots/penalty-marker'] = process.argv.slice(2);
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(origin).hostname));
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 900, height: 600 } });
const issues = [];
page.on('pageerror', (err) => issues.push(err.message));
const button = (name) => page.getByRole('button', { name, exact: true });
const status = (text) => page.locator('.street-head span').filter({ hasText: text }).waitFor();
async function capture(time, symbol, shot) {
  await page.waitForFunction((name) => window.aim?.visible && window.aim.getObjectByName(name), symbol);
  const clip = await page.evaluate(() => {
    const p = window.aim.getWorldPosition(window.aim.position.clone()).project(window.camera);
    return { x: Math.round((1 + p.x) * innerWidth / 2) - 16, y: Math.round((1 - p.y) * innerHeight / 2) - 16,
      width: 32, height: 32 };
  });
  const image = await page.screenshot({ path: join(output, time + '-' + shot + '-' + symbol + '.png'), clip });
  // Compare rendered luminance, independent of the chosen hues.
  const separation = await page.evaluate(async (data) => {
    const bitmap = await createImageBitmap(new Blob([new Uint8Array(data)], { type: 'image/png' }));
    const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d');
    ctx.drawImage(bitmap, 0, 0);
    const pixels = ctx.getImageData(0, 0, bitmap.width, bitmap.height).data;
    const values = [];
    for (let i = 0; i < pixels.length; i += 4) {
      const x = (i / 4) % bitmap.width, y = Math.floor(i / 4 / bitmap.width);
      if (Math.hypot(x - 15.5, y - 15.5) > 11.5) continue;
      values.push(pixels[i] * 0.2126 + pixels[i + 1] * 0.7152 + pixels[i + 2] * 0.0722);
    }
    values.sort((a, b) => a - b);
    return Math.round(values.at(-25) - values[24]);
  }, [...image]);
  console.log(time, symbol, 'luminance spread', separation);
  assert.ok(separation > 130);
}
async function round(time, hour) {
  await page.waitForFunction((hour) => window.lb.U.uHour.value === hour, hour);
  let goals = 0;
  for (const [i, dx] of [0, 81, -82, 0, 0].entries()) {
    await status('Penalty ' + (i + 1) + ' / 5');
    await button('Kick (E)').waitFor();
    if (dx) {
      await page.mouse.move(440, 310);
      await page.mouse.down();
      await page.mouse.move(440 + dx, 276, { steps: 5 });
      await page.mouse.up();
    }
    await page.waitForFunction((d) => Math.abs(window.aim.position.z - d) < 0.05, dx * 0.04);
    await capture(time, 'Ring', i + 1);
    if (i === 1) await page.screenshot({ path: join(output, time + '.jpg'), quality: 90 });
    await page.keyboard.press('e');
    // The keeper varies their dive across replays, even for the same shot.
    await status(/^(Goal|Saved) ·/);
    const scored = (await page.locator('.street-head span').textContent()).startsWith('Goal');
    if (scored) goals++;
    await capture(time, scored ? 'Check' : 'Cross', i + 1);
  }
  await button('Play again (E)').waitFor();
  assert.ok(goals > 0 && goals < 5);
  await status(goals + ' / 5 goals');
  assert.equal(await page.evaluate(() => window.aim.visible), false);
}
try {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"low"');
  });
  // July in Leuven is UTC+2. The live preview uses local time, whereas
  // selecting the daylight preset shows the middle of the afternoon.
  await page.clock.setFixedTime(new Date('2026-07-12T10:00:00Z'));
  const { x, z, yaw } = forecourt;
  await page.goto(origin + '/?roam=' + [x, z, yaw].join(',') + '&light=live', { waitUntil: 'domcontentloaded' });
  await button('Five penalties (Z)').waitFor();
  await page.evaluate(() => {
    const post = window.lb.e.post;
    const render = post.render;
    post.render = function (scene, cam, ...args) {
      window.camera = cam;
      window.aim ??= scene.getObjectByName('Aim');
      return render.call(this, scene, cam, ...args);
    };
  });
  await button('Five penalties (Z)').click();
  await round('noon', 12);
  await page.clock.setFixedTime(new Date('2026-07-12T22:00:00Z'));
  await button('Play again (E)').click();
  await round('midnight', 0);
  assert.deepEqual(issues, []);
} catch (error) {
  console.error(await page.locator('.street-head').innerText());
  await page.screenshot({ path: join(output, 'failed.jpg') });
  throw error;
} finally {
  await browser.close();
}
