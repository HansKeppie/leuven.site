import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { playableGrid } from '../tests/playableGrid.ts';

const [origin = 'http://127.0.0.1:8787', out = 'shots/minimap-edge'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const nav = playableGrid();
const east = nav.grid.x0 + nav.grid.width * nav.grid.step;
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
page.setDefaultTimeout(75000);
const errors = [];
page.on('pageerror', (err) => errors.push(err.message));
const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 92 });
const button = (name) => page.getByRole('button', { name, exact: true });
const edge = page.locator('.minimap-edge');
const active = page.locator('.roam-marker').filter({ hasText: /Gaston Roelants.*on foot/ });

async function check(name, near) {
  await active.waitFor();
  const result = await page.evaluate(() => {
    const { x, z } = window.lb.U.uTorch.value;
    const map = document.querySelector('.street-minimap');
    const canvas = map.querySelector('canvas');
    const { width, height } = canvas;
    const pixels = canvas.getContext('2d').getImageData(0, 0, width, height).data;
    // Find the bright dashes in the underlying map, independently of the label.
    const dashes = [];
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i] > 210 && pixels[i + 1] > 100) dashes.push((i / 4) % width);
    }
    const edge = map.querySelector('.minimap-edge');
    const line = map.querySelector('.minimap-route').getAttribute('points');
    return { x, z, width, label: map.getAttribute('aria-label'), text: edge.textContent, hidden: edge.hidden,
      line, count: dashes.length, column: dashes.reduce((a, b) => a + b, 0) / dashes.length };
  });
  const distance = east - result.x;
  assert.ok(nav.positionOpen(result));
  assert.ok(result.line.startsWith('0,0 '), 'Missing walking route');
  assert.equal(result.hidden, !near);
  if (near) {
    assert.ok(result.count > 30);
    assert.ok(Math.abs((result.column / result.width - 0.5) * 120 - distance) < 1);
    assert.ok(Math.abs(Number(result.text.match(/\d+/)?.[0] ?? 0) - distance) < 1);
    assert.ok(result.label.includes(result.text));
  } else {
    assert.equal(result.count, 0);
    assert.equal(result.label, 'North-up street map');
  }
  console.log(name, result.x.toFixed(2), result.z.toFixed(2), result.label);
  await shot(name);
}

try {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"mini"');
    sessionStorage.setItem('lb.force', '1');
  });
  await page.goto(origin + '/?roam=4927,-1102.52,-1.4482', { waitUntil: 'domcontentloaded' });
  await button('Explore').click();
  await page.getByLabel('How to explore').selectOption('mark');
  await button('Gaston Roelants').click();
  await active.waitFor();
  await page.keyboard.press('c');
  await page.waitForSelector('.street-head span:text("Cycling")');
  await check('start', false);
  await page.keyboard.down('Shift');
  await page.keyboard.down('w');
  await edge.waitFor();
  await page.waitForFunction(() => window.lb.U.uTorch.value.x > 4960);
  await check('approach', true);
  await page.waitForFunction((east) => window.lb.U.uTorch.value.x > east - 0.91, east);
  await page.keyboard.up('w');
  await page.keyboard.up('Shift');
  await check('limit', true);

  // Turn in place with the normal fork. The map stays north-up.
  await page.keyboard.down('a');
  await page.waitForFunction(() => document.querySelector('.minimap-self').transform.baseVal[0].angle < -93);
  await page.keyboard.up('a');
  await check('turn', true);
  await page.keyboard.down('Shift');
  await page.keyboard.down('w');
  await edge.waitFor({ state: 'hidden' });
  await page.waitForFunction(() => window.lb.U.uTorch.value.x < 4936);
  await page.keyboard.up('w');
  await page.keyboard.up('Shift');
  await check('return', false);
  assert.deepEqual(errors, []);
} catch (error) {
  console.error(await page.locator('.street-head').textContent(), await page.evaluate(() => window.lb.U.uTorch.value.toArray()));
  await shot('failure');
  throw error;
} finally {
  await browser.close();
}
