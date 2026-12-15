import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { front, libraryArrival, localLibrary, readingHall } from '../../../shared/bibliotheek.ts';

const [origin = 'http://127.0.0.1:8797', output = 'shots/library-return'] = process.argv.slice(2);
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(origin).hostname));
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 900, height: 600 } });
const issues = [];
page.on('pageerror', (err) => issues.push(err.message));
const button = (name) => page.getByRole('button', { name, exact: true });
const guide = page.locator('.hall-guide');
const shot = (name) => page.screenshot({ path: join(output, name + '.jpg'), quality: 90 });
async function position() {
  const [x, y, z] = await page.evaluate(() => window.lb.U.uTorch.value.toArray());
  return { ...localLibrary({ x, z }), y };
}
async function walk(key, limit, sprint = false) {
  if (sprint) await page.keyboard.down('Shift');
  await page.keyboard.down(key);
  try {
    await page.waitForFunction(({ f, key, limit }) => {
      const t = window.lb.U.uTorch.value;
      const x = t.x - f.x, z = t.z - f.z;
      const u = x * Math.cos(f.yaw) - z * Math.sin(f.yaw);
      const d = x * Math.sin(f.yaw) + z * Math.cos(f.yaw);
      return key === 'w' ? u < limit : key === 's' ? u > limit : key === 'a' ? d > limit : d < limit;
    }, { f: front, key, limit }, { timeout: 18000 });
  } finally {
    await page.keyboard.up(key);
    if (sprint) await page.keyboard.up('Shift');
  }
}
async function reachStair() {
  await walk('w', readingHall.stair + 2, true);
  await walk('w', readingHall.stair + 0.18);
  assert.ok(Math.abs((await position()).u - readingHall.stair) < 0.74);
}
async function arrow(label, x, y) {
  await guide.filter({ hasText: label }).waitFor();
  const vector = await guide.locator('svg').evaluate((el) => {
    const m = new DOMMatrix(getComputedStyle(el).transform);
    return [-m.c, -m.d];
  });
  assert.ok(x * vector[0] + y * vector[1] > 0.97, label + ' arrow points the wrong way ' + vector);
  console.log(await guide.textContent(), await position());
}
async function quiz() {
  const before = await position();
  const text = await guide.textContent();
  await page.keyboard.press('f');
  await page.locator('.picture-quiz[open]').waitFor();
  assert.ok(await guide.isHidden());
  await page.keyboard.press('a', { delay: 250 });
  await page.keyboard.press('e');
  assert.deepEqual(await position(), before);
  await page.keyboard.press('Escape');
  await guide.waitFor();
  assert.equal(await guide.textContent(), text);
}

try {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const { x, z, yaw } = libraryArrival;
  await page.goto(origin + '/?roam=' + [x, z, yaw].join(','), { waitUntil: 'domcontentloaded' });
  const door = button('Enter reading room (E)');
  await door.click();
  await button('Show entrance').waitFor();
  assert.equal(await page.locator('.street-head span').textContent(), 'Reading room');
  await reachStair();
  await walk('d', -11.42);
  await walk('s', 17, true);
  assert.ok((await position()).y > 47.57);
  await guide.click();
  await arrow('Stairs', 0, -1);
  await shot('gallery');
  await guide.click();
  await button('Show entrance').click();
  await guide.filter({ hasText: 'Stairs' }).waitFor();
  await quiz();
  await reachStair();
  await arrow('Downstairs', -1, 0);
  await walk('a', -7);
  const stair = await position();
  assert.ok(stair.y < 47 && stair.y > 44.5);
  await quiz();
  await shot('stair');
  await walk('a', -2.29);
  await arrow('Entrance', 0, 1);
  await walk('s', 25.9, true);
  await guide.filter({ hasText: 'Entrance · Exit (E)' }).waitFor();
  await page.setViewportSize({ width: 360, height: 690 });
  await shot('exit');
  await quiz();
  await page.keyboard.press('e');
  await door.waitFor();
  assert.ok(await guide.isHidden());
  await door.click();
  await button('Show entrance').waitFor();
  assert.deepEqual(issues, []);
  console.log('Quiz paused movement and exit at gallery, stairs and entrance. New visit reset the marker.');
} finally {
  await browser.close();
}
