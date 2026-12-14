import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chatRoom, count, playerId, say } from './chatRoom.mjs';
const [origin = 'http://localhost:8787', out = '/tmp/leuven-chat-settings'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const room = await chatRoom(browser, origin);
const shot = (page, name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 95 });
try {
  const [a, b, c] = await Promise.all([
    room.enter('36,85,0', true),
    room.enter('35,76,3.1416'),
    room.enter('37,76,3.1416'),
  ]);
  await Promise.all([count(a, 3), count(b, 3), count(c, 3)]);
  const aid = await playerId(a),
    bid = await playerId(b),
    cid = await playerId(c);
  const bubble = (id) => a.locator('[data-speaker="' + id + '"]');
  const log = a.locator('.chat-log bdi');
  const chat = a.locator('.roam-chat-toggle');
  const input = a.locator('#roam-chat input');
  const setting = a.locator('.chat-setting input');
  const options = a.locator('.roam-options > summary');
  const unread = chat.locator('b');
  await say(b, 'Can you see me?');
  await bubble(bid).waitFor({ state: 'visible' });
  await chat.tap();
  await shot(a, 'sender');
  await a.getByRole('button', { name: 'Mute P' + bid, exact: true }).tap();
  assert.equal(await log.count(), 0);
  assert.equal(await bubble(bid).count(), 0);
  await a.keyboard.press('Escape');
  await say(b, 'Muted message');
  await c.locator('.chat-log bdi:text("Muted message")').waitFor({ state: 'attached' });
  await say(c, 'Shall we meet at the library?');
  await bubble(cid).waitFor({ state: 'visible' });
  assert.equal(await bubble(bid).count(), 0);
  assert.equal(await unread.textContent(), '1');
  assert.deepEqual(await log.allTextContents(), ['Shall we meet at the library?']);
  await shot(a, 'other-speaker');
  await a.evaluate(() => window.session.close());
  await count(b, 2);
  await count(a, 3);
  assert.notEqual(await playerId(a), aid);
  await say(b, 'Still muted');
  await say(c, 'Welcome back!');
  await bubble(cid).waitFor({ state: 'visible' });
  assert.equal(await bubble(bid).count(), 0);
  await chat.tap();
  await shot(a, 'muted');
  await a.getByRole('button', { name: 'Unmute P' + bid }).tap();
  await say(b, 'Here I am');
  await bubble(bid).waitFor({ state: 'visible' });
  assert.deepEqual(await log.allTextContents(), ['Shall we meet at the library?', 'Welcome back!', 'Here I am']);
  console.log('Muted one player, heard another, reconnected and unmuted');
  await input.fill('draft');
  await options.tap();
  await setting.tap();
  assert.ok((await chat.isHidden()) && (await input.isHidden()));
  assert.equal(await log.count(), 0);
  assert.equal(await a.locator('[data-speaker]').count(), 0);
  await shot(a, 'disabled');
  await say(c, 'Hidden');
  await b.locator('.chat-log bdi:text("Hidden")').waitFor({ state: 'attached' });
  assert.equal(await log.count(), 0);
  assert.equal(await a.locator('[data-speaker]').count(), 0);
  await a.reload({ waitUntil: 'domcontentloaded' });
  await count(a, 3);
  assert.ok(await chat.isHidden());
  await options.tap();
  assert.ok(!(await setting.isChecked()));
  await setting.tap();
  await options.tap();
  await chat.tap();
  assert.equal(await input.inputValue(), '');
  await input.fill('chat is back');
  await a.keyboard.press('Enter');
  await b.locator('.chat-log bdi:text("chat is back")').waitFor({ state: 'attached' });
  await input.fill('unsent message');
  assert.ok(await input.evaluate((el) => document.activeElement === el));
  await options.tap();
  await a.locator('.roam-sharing input').tap();
  await count(b, 2);
  assert.ok((await chat.isHidden()) && (await input.isHidden()) && (await setting.isHidden()));
  assert.equal(await input.inputValue(), '');
  assert.equal(await log.count(), 0);
  assert.equal(await a.locator('[data-speaker]').count(), 0);
  assert.deepEqual(room.errors, []);
  console.log('Hiding chat, persistence across reloads, sending after opting back in and leaving with a draft passed');
} finally {
  await browser.close();
  room.close();
}
