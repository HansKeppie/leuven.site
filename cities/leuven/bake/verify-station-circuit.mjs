import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { StationCircuit } from '../../../web/src/game/stationCircuit.ts';

const [origin = 'http://127.0.0.1:8787', out = 'shots/station-circuit'] = process.argv.slice(2);
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(origin).hostname));
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 1032, height: 652 }, hasTouch: true });
page.setDefaultTimeout(45000);
const errors = [];
page.on('pageerror', e => errors.push(e.message));
const button = name => page.getByRole('button', { name, exact: true });
const shot = name => page.screenshot({ path: join(out, name + '.jpg'), quality: 81 });
const detail = page.locator('.street-head > span').first();
const destination = page.locator('.roam-marker');
const position = () => page.evaluate(() => {
  const { x, z } = window.lb.U.uTorch.value;
  return { x, z };
});
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
async function menu(nl = false) {
  await page.locator('.explore').tap();
  await page.getByRole('searchbox').fill('fietsronde');
  await button((nl ? 'Fietsronde' : 'Cycling circuit') + ' · Station Leuven').tap();
  const checkbox = page.getByRole('checkbox', { name: nl ? 'Stopwatch tonen' : 'Show stopwatch' });
  assert.equal(await checkbox.isChecked(), false);
  return checkbox;
}
async function lap(clockwise) {
  const course = new StationCircuit(clockwise, !clockwise);
  const key = clockwise ? 'clockwise' : 'counter';
  const timer = await menu(!clockwise);
  if (!clockwise) await timer.tap();
  await shot(key + '-menu');
  await button(clockwise ? 'Clockwise' : 'Tegen de klok in').tap();
  await destination.waitFor();
  await page.waitForFunction(() => window.lb.e.city.pending === 0);
  assert.ok(distance(await position(), course.start) < .1);
  assert.equal(await page.locator('.minimap-circuit circle').count(), 4);
  assert.equal(await page.locator('.circuit-gate:visible').textContent(), '1');
  assert.ok((await destination.textContent()).includes(course.pin.name));
  assert.ok((await page.locator('.minimap-route').getAttribute('points')).length > 5);
  assert.equal((await detail.textContent()).includes(':'), !clockwise);
  await shot(key + '-start');
  if (clockwise) {
    await page.keyboard.down('w');
    await page.waitForFunction(z => window.lb.U.uTorch.value.z > z + 4, course.start.z);
    await page.keyboard.up('w');
    await page.keyboard.press('z');
    await button('Pause ride (Z)').waitFor();
  } else await button('Volg de route (Z)').tap();
  for (const [i, point] of course.path.entries()) {
    const status = i === 3 ? (clockwise ? 'Circuit complete' : 'Fietsronde voltooid') : (i + 1) + ' / 3';
    await detail.filter({ hasText: status }).waitFor();
    const p = await position();
    const d = distance(p, point);
    console.log(key, point.name, d.toFixed(2) + ' m', await detail.textContent());
    assert.ok(d < 5.5);
    assert.equal((await detail.textContent()).includes(':'), !clockwise);
    if (i === 2) {
      assert.match(await destination.textContent(), /^(Return to|Terug naar) Station Leuven/);
      await page.locator('.circuit-gate:visible').filter({ hasText: '↩' }).waitFor();
      await shot(key + '-return');
    }
  }
  await destination.waitFor({ state: 'hidden' });
  await page.locator('.minimap-circuit polygon').waitFor({ state: 'detached' });
  if (!clockwise) assert.doesNotMatch(await detail.textContent(), /0:00$/);
  await shot(key + '-finish');
  await button(clockwise ? 'Continue cycling (E)' : 'Verder fietsen (E)').tap();
  await page.keyboard.press('c');
  await button(clockwise ? 'Remount bike (C)' : 'Stap weer op (C)').waitFor();
}
try {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', '"mini"');
  });
  await page.goto(origin + '/?roam=95,73,2.22&light=day', { waitUntil: 'domcontentloaded' });
  await page.locator('.explore:enabled').waitFor();
  const original = await position();
  await menu();
  await page.keyboard.press('Escape');
  assert.ok(distance(await position(), original) < .1);
  await lap(true);
  await menu();
  await button('Counterclockwise').tap();
  await button('Follow route (Z)').tap();
  await detail.filter({ hasText: '1 / 3' }).waitFor();
  await button('Pause ride (Z)').tap();
  const stopped = await position();
  await page.waitForTimeout(600);
  assert.ok(distance(await position(), stopped) < .05);
  await button('Follow route (Z)').tap();
  await detail.filter({ hasText: '2 / 3' }).waitFor();
  await page.keyboard.press('e');
  await destination.waitFor({ state: 'hidden' });
  await page.locator('.minimap-circuit polygon').waitFor({ state: 'detached' });
  const end = await position();
  await page.waitForTimeout(600);
  assert.ok(distance(await position(), end) < .05);
  console.log('Halfway exit', end, await detail.textContent());
  await page.keyboard.press('c');
  await button('Remount bike (C)').waitFor();
  await page.evaluate(() => localStorage.setItem('leuven.language.v1', 'nl'));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('.explore:enabled').waitFor();
  await lap(false);
  assert.deepEqual(errors, []);
} catch (error) {
  console.error(errors.slice(0, 3), await detail.textContent(), await destination.textContent());
  await shot('error');
  throw error;
} finally {
  await browser.close();
}
