import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { churchPoint } from '../../../shared/sintMichiel.ts';

const [base = 'http://localhost:8787', out = '/tmp/leuven-action-keys'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1160, height: 800 } });
  page.setDefaultTimeout(45000);
  page.on('pageerror', (err) => errors.push(err.message));
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"mini"');
  });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const settings = page.locator('.roam-options > summary');
  const field = (name) => page.getByLabel(name + ' key', { exact: true });
  const press = (key) => page.keyboard.press(key);
  const height = () => page.evaluate(() => window.lb.U.uTorch.value.y);
  const open = async () => {
    await settings.click();
    await page.locator('.action-keys > summary').click();
  };
  const { x, z, yaw } = churchPoint(0, 9.2);
  await page.goto(base + '/?roam=' + [x, z, yaw], { waitUntil: 'domcontentloaded' });
  await page.locator('.boot').waitFor({ state: 'detached', timeout: 90000 });
  await button('Enter church (E)').waitFor();
  await open();
  await field('Interact').selectOption('KeyG');
  await field('Secondary action').selectOption('KeyG');
  await page.getByText('Already used for interact. Choose another key.').waitFor();
  assert.equal(await field('Secondary action').inputValue(), 'KeyZ');
  await field('Secondary action').selectOption('KeyJ');
  await field('Jump, lift or brake').selectOption('KeyK');
  await field('Camera').selectOption('KeyO');
  await page.screenshot({ path: join(out, 'keys.png') });
  await settings.click();
  await button('Enter church (G)').waitFor();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await button('Enter church (G)').waitFor();
  await button('Play organ (J)').waitFor();
  await page.locator('.street-help').filter({ hasText: 'K jump' }).waitFor();
  await page.screenshot({ path: join(out, 'reopened.png') });
  const ground = await height();
  for (const key of ['v', 'e', 'z', 'Space']) await press(key);
  await page.waitForTimeout(200);
  assert.ok(await button('First person').isVisible());
  assert.ok(await button('Enter church (G)').isVisible());
  assert.ok(Math.abs((await height()) - ground) < 0.01);
  await press('o');
  await button('Third person').waitFor();
  await press('k');
  await page.waitForFunction((h) => window.lb.U.uTorch.value.y > h + 0.12, ground, { timeout: 5000 });
  await page.waitForFunction((h) => window.lb.U.uTorch.value.y < h + 0.02, ground);
  await press('g');
  await button('Exit church (J)').waitFor();
  await press('j');
  await button('Enter church (G)').waitFor();
  await button('Explore').click();
  assert.match(await page.locator('.guide-tip').textContent(), /Lift or K/);
  await button('Paraglide').click();
  await page.locator('.glide-controls kbd').filter({ hasText: 'K' }).waitFor();
  const h = await height();
  await page.keyboard.down('k');
  await page.waitForFunction((h) => window.lb.U.uTorch.value.y > h + 6, h);
  await page.keyboard.up('k');
  await open();
  await button('Reset action keys').click();
  assert.equal(await field('Interact').inputValue(), 'KeyE');
  await settings.click();
  await page.locator('.glide-controls kbd').filter({ hasText: 'Space' }).waitFor();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('.explore:enabled').waitFor();
  for (const [name, value] of [
    ['Interact', 'KeyE'],
    ['Secondary action', 'KeyZ'],
    ['Jump, lift or brake', 'Space'],
    ['Camera', 'KeyV'],
  ])
    assert.equal(await field(name).inputValue(), value);
  assert.deepEqual(errors, []);
  console.log('Duplicate rejected, all four shortcuts reassigned and restored, K jump and flight lift checked');
} finally {
  await browser.close();
}
