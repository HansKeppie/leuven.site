import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chatRoom, count, playerId, say } from './chatRoom.mjs';

const [origin = 'http://localhost:8787', out = '/tmp/leuven-chat'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const room = await chatRoom(browser, origin);
const shot = (page, name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 92 });
const input = (page) => page.locator('#roam-chat input');
const log = (page) => page.locator('.chat-log');
const position = (page) =>
  page.evaluate(() => {
    const { x, y, z } = window.lb.U.uTorch.value;
    return { x, y, z };
  });
const check = async (page, expected) => {
  await page.waitForFunction((n) => document.querySelector('.chat-log').childElementCount >= n, expected.length);
  assert.deepEqual(
    await log(page)
      .locator(':scope > div')
      .evaluateAll((nodes) => nodes.map((row) => [row.firstChild.textContent, row.lastChild.textContent])),
    expected,
  );
  assert.equal(await log(page).locator('bdi *').count(), 0);
};
try {
  const [a, b] = await Promise.all([room.enter('40.459,83.932,1.39452'), room.enter('33.568,82.705,-1.7471', true)]);
  await Promise.all([count(a, 2), count(b, 2)]);
  const aid = await playerId(a),
    bid = await playerId(b);
  await a.locator('.street-look').focus();
  const before = await position(a);
  await a.keyboard.press('Enter');
  await input(a).waitFor({ state: 'visible' });
  assert.equal(await input(a).evaluate((el) => el === document.activeElement), true);
  await a.keyboard.type('wasd bvchm prt ', { delay: 45 });
  assert.equal(await input(a).inputValue(), 'wasd bvchm prt ');
  assert.deepEqual(await position(a), before);
  assert.equal(await a.locator('.street-ui.clean-view').count(), 0);
  assert.equal(
    await b.evaluate(() => window.scene.children.some((o) => o.name.startsWith('Board ') && o.visible)),
    false,
  );
  await input(a).fill('  ');
  assert.ok(await a.getByRole('button', { name: 'Send message' }).isDisabled());
  const first = 'Hey! Meet at <em>Grote Markt</em>?';
  await input(a).fill(first);
  await a.keyboard.press('Enter');
  await check(a, [['You', first]]);
  await check(b, [['P' + aid, first]]);
  await b.locator('.roam-chat-toggle b:visible').waitFor();
  await shot(b, 'unread');
  await b.locator('.roam-chat-toggle').tap();
  assert.ok(await b.locator('.roam-chat-toggle b').isHidden());
  const reply = 'I’m here! Let’s skate 🛹';
  await input(b).fill(reply);
  await b.getByRole('button', { name: 'Send message' }).tap();
  await check(a, [
    ['You', first],
    ['P' + bid, reply],
  ]);
  await check(b, [
    ['P' + aid, first],
    ['You', reply],
  ]);
  await shot(a, 'window');
  await shot(b, 'touch');
  await b.setViewportSize({ width: 360, height: 320 });
  await b.waitForFunction(() => document.querySelector('#roam-chat').getBoundingClientRect().bottom <= innerHeight);
  await input(b).fill('x'.repeat(170));
  assert.equal((await input(b).inputValue()).length, 160);
  await shot(b, 'compact');
  await input(b).fill('');
  await b.getByRole('button', { name: 'Close chat' }).tap();
  await b.setViewportSize({ width: 390, height: 844 });
  await a.keyboard.press('Escape');
  assert.ok(await input(a).isHidden());
  assert.equal(await a.evaluate(() => document.activeElement.className), 'street-look');
  console.log('Desktop keys, touch, plain text, wrap, length and unread indicator passed');
  await b.evaluate(() => window.session.close());
  await count(a, 1);
  await count(a, 2);
  const next = await playerId(b);
  assert.notEqual(next, bid);
  await say(b, 'Back again!');
  await check(a, [
    ['You', first],
    ['P' + bid, reply],
    ['P' + next, 'Back again!'],
  ]);
  await b.locator('.roam-options > summary').tap();
  await b.locator('.roam-sharing input').tap();
  await count(a, 1);
  assert.ok(await b.locator('.roam-chat-toggle').isHidden());
  await say(a, 'On my way!');
  await a.waitForFunction(() => document.querySelector('.chat-log').childElementCount === 4);
  assert.equal(await log(b).locator('bdi').count(), 0);
  const c = await room.enter('2206.6,-474.4,2.77');
  await count(c, 2);
  assert.equal(await log(c).locator('bdi').count(), 0);
  await say(a, 'See you at the track!');
  await check(c, [['P' + aid, 'See you at the track!']]);
  assert.deepEqual(room.errors, []);
  console.log('New identity after reconnect, solo, no history and messages across town passed');
} finally {
  await browser.close();
  room.close();
}
