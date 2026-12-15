import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const [base = 'http://localhost:8787', out = '/tmp/leuven-keyboard'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 690 } });
  page.setDefaultTimeout(45000);
  page.on('pageerror', (err) => errors.push(err.message));
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"mini"');
  });
  const press = (key) => page.keyboard.press(key);
  const position = () =>
    page.evaluate(() => {
      const { x, z } = window.lb.U.uTorch.value;
      return { x, z };
    });
  const modal = page.locator('.roam-guide');
  const focus = async (selector) => {
    try {
      await page.locator(selector + ':focus').waitFor({ timeout: 5000 });
    } catch (e) {
      console.log(
        await page.evaluate(() => [
          document.activeElement?.outerHTML.slice(0, 125),
          document.querySelector('.roam-guide')?.returnValue,
          document.querySelector('dialog[open]')?.className,
        ]),
      );
      throw e;
    }
  };
  const capture = (name) => page.screenshot({ path: join(out, name + '.png') });
  await page.goto(base + '/?roam=95,73,2.22', { waitUntil: 'domcontentloaded' });
  await page.locator('.boot').waitFor({ state: 'detached', timeout: 90000 });
  await page.locator('.explore:enabled').waitFor();
  await page.keyboard.down('w');
  await page.waitForTimeout(500);
  await press('m');
  await focus('.guide-search input');
  const waiting = await position();
  await page.keyboard.down('w');
  assert.equal(await modal.getByLabel('Search Leuven').inputValue(), '');
  await page.waitForTimeout(500);
  assert.deepEqual(await position(), waiting);
  await press('Escape');
  await modal.waitFor({ state: 'hidden' });
  await focus('.explore');
  // Simulate auto-repeat before the original key is released.
  await page.keyboard.down('w');
  await page.waitForTimeout(450);
  assert.deepEqual(await position(), waiting);
  await page.keyboard.up('w');
  await press('Enter');
  await focus('.guide-search input');
  await modal.locator('.bus-planner summary').waitFor();
  const buttons = '.roam-flights > button:visible, .guide-activities > button:visible:enabled';
  const expected = await modal.locator(buttons).allTextContents();
  assert.ok(expected.length >= 18);
  const reached = [];
  let planner = false;
  for (let n = 0; n < expected.length + 15 && (reached.length < expected.length || !planner); n++) {
    await press('Tab');
    const active = await page.evaluate(() => {
      const current = document.activeElement;
      if (!current.closest('.roam-guide')) return 'outside';
      if (current.matches('.bus-planner summary')) return 'planner';
      if (current.matches('.roam-flights > button, .guide-activities > button')) return current.textContent;
      return null;
    });
    assert.notEqual(active, 'outside');
    if (active === 'planner') {
      planner = true;
      await press('Space');
      await press('Tab');
      await focus('.bus-planner input[type=search]');
      await press('Tab');
      await focus('.bus-planner select[aria-label="Line and direction"]');
      await press('Tab');
      await focus('.bus-planner select[aria-label="Boarding stop"]');
      await press('Tab');
      await focus('.bus-actions button:first-child');
      await press('Tab');
      await focus('.bus-actions button:last-child');
      await capture('planner');
    } else if (active) reached.push(active);
  }
  assert.equal(planner, true);
  assert.deepEqual(reached, expected);
  console.log(reached.length, 'available activities and the five bus controls reached by Tab');
  await press('Escape');
  await focus('.explore');
  await press('Enter');
  await focus('.guide-search input');
  await page.keyboard.type('organ');
  await press('ArrowDown');
  await modal
    .getByRole('button', { name: /Play organ/ })
    .and(page.locator(':focus'))
    .waitFor();
  await capture('search');
  await press('Enter');
  const leave = page.getByRole('button', { name: 'Leave organ', exact: true });
  await leave.waitFor();
  for (let i = 0; i < 8 && !(await leave.evaluate((el) => el === document.activeElement)); i++) await press('Tab');
  assert.ok(await leave.evaluate((el) => el === document.activeElement));
  await capture('organ');
  await press('Enter');
  await focus('.street-look');
  await press('z');
  await page.getByRole('button', { name: 'Enter church (E)' }).waitFor();
  await focus('.street-look');
  const outside = await position();
  await page.keyboard.down('w');
  await page.waitForTimeout(750);
  await page.keyboard.up('w');
  assert.notDeepEqual(await position(), outside);
  console.log('Keyboard entered and left the organ, exited church and resumed walking.');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
