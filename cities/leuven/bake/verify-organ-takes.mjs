import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [origin = 'http://127.0.0.1:8797', out = 'shots/organ-takes'] = process.argv.slice(2);
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(origin).hostname));
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 900, height: 600 } });
const errors = [];
page.on('pageerror', (err) => errors.push(err.message));
const button = (name) => page.getByRole('button', { name, exact: true });
const click = (name) => button(name).click();
const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('leuven.contius')));
const note = (key) => page.keyboard.press(key, { delay: 150 });
const pending = async () => {
  await page.getByText('Unsaved take · Save or discard').waitFor();
  assert.equal(await page.locator('.organ-console button.lit').count(), 0);
};
async function replay(key) {
  await click('Play mine');
  await page.locator('.organ-console .lit[aria-label="Play ' + key + '"]').waitFor();
  await button('Prelude').waitFor();
}
async function fromDoor() {
  await click('Play organ (Z)');
  await button('Record').waitFor();
}
async function savedActivity() {
  await click('Leave organ');
  await click('Exit church (Z)');
  await page.locator('.roam-options > summary').click();
  await page.locator('.local-progress > summary').click();
  await page.getByLabel('Saved activity', { exact: true }).selectOption({ label: 'Organ recording' });
}

try {
  await page.clock.install();
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    for (const method of ['getItem', 'setItem']) {
      const original = Storage.prototype[method];
      Storage.prototype[method] = function (key, ...args) {
        if (key === 'leuven.contius' && sessionStorage.denyMusic)
          throw new DOMException('Unavailable', 'SecurityError');
        return original.call(this, key, ...args);
      };
    }
  });
  await page.goto(origin + '/?roam=-1.696,403.520,-1.279', { waitUntil: 'domcontentloaded' });
  await fromDoor();
  await click('Record');
  await note('a');
  await click('Save');
  const first = await saved();
  assert.deepEqual(first.map((n) => n.note), [0]);
  await click('Record');
  await page.keyboard.down('g');
  await click('Discard take');
  await page.keyboard.up('g');
  assert.equal(await page.locator('.organ-console .lit').count(), 0);
  assert.deepEqual(await saved(), first);
  await replay('C');

  await click('Record');
  await page.keyboard.down('d');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await pending();
  await page.keyboard.up('d');
  assert.deepEqual(await saved(), first);
  await page.keyboard.press('Escape');
  await click('Play organ (E)');
  await pending();
  await page.setViewportSize({ width: 320, height: 568 });
  const clipped = await page.locator('.organ-console button:visible').evaluateAll((buttons) =>
    buttons.filter((b) => {
      const r = b.getBoundingClientRect();
      return r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight || b.scrollWidth > b.clientWidth + 1;
    }).map((b) => b.innerText));
  assert.deepEqual(clipped, []);
  await page.screenshot({ path: join(out, 'unsaved.jpg'), quality: 90 });
  await note('g');
  await click('Save');
  const second = await saved();
  assert.deepEqual(second.map((n) => n.note), [4], 'Stopped take kept recording after blur');
  await click('Record');
  await note('g');
  await page.clock.fastForward(31000);
  await pending();
  assert.deepEqual(await saved(), second);
  await click('Discard take');
  await click('Record');
  await note('a');
  await click('Leave organ');
  await click('Play organ (E)');
  await pending();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await fromDoor();
  assert.deepEqual(await saved(), second);
  await replay('E');
  console.log('Discard, blur, Escape, 30-second limit, close and reload preserved the selected recording');

  await page.evaluate(() => { sessionStorage.denyMusic = 'yes'; });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await fromDoor();
  assert.ok(await button('Play mine').isDisabled());
  await click('Record');
  await note('g');
  await click('Save');
  await page.getByText('Saved for this visit').waitFor();
  await click('Record');
  await note('a');
  await click('Discard take');
  await replay('G');
  await savedActivity();
  assert.ok(await button('Clear this activity').isDisabled());
  assert.match(await page.locator('.local-progress [role=status]').innerText(), /storage is unavailable/);
  await page.evaluate(() => { delete sessionStorage.denyMusic; });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await fromDoor();
  assert.deepEqual(await saved(), second);
  await replay('E');
  console.log('Denied storage kept a visit-only take and preserved the earlier browser recording');
  await page.evaluate(() => { localStorage.setItem('leuven.pictureQuiz', '3'); });
  await click('Record');
  await note('g');
  await savedActivity();
  await click('Clear this activity');
  await click('Cancel');
  assert.deepEqual(await saved(), second);
  await click('Clear this activity');
  await Promise.all([page.waitForEvent('domcontentloaded'), click('Clear and reload')]);
  await fromDoor();
  assert.equal(await saved(), null);
  assert.ok(await button('Play mine').isDisabled());
  assert.equal(await page.evaluate(() => localStorage.getItem('leuven.pictureQuiz')), '3');
  console.log('Confirmed deletion cleared the recording after reload, without restoring an unsaved take or clearing the quiz');
  assert.deepEqual(errors, []);
} catch (error) {
  await page.screenshot({ path: join(out, 'failed.jpg') }).catch(() => {});
  throw error;
} finally {
  await browser.close();
}
