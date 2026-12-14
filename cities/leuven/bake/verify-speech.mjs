import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chatRoom, count, playerId, say } from './chatRoom.mjs';

const [origin = 'http://localhost:8787', out = '/tmp/leuven-speech'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const room = await chatRoom(browser, origin);
const shot = (page, name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 95 });
const bubble = (page, id) => page.locator('.roam-speech [data-speaker="' + id + '"]');
const seen = async (page, id, text) => {
  const el = bubble(page, id);
  await el.waitFor({ state: 'visible', timeout: 4500 });
  assert.equal(await el.locator('bdi').textContent(), text);
  assert.equal(
    await page.locator('.chat-log bdi').evaluateAll((els, t) => els.filter((e) => e.textContent === t).length, text),
    1,
  );
};
try {
  const [a, b, c] = await Promise.all([
    room.enter('31,77,-1.5708'),
    room.enter('42,76.4,1.5708', true),
    room.enter('36,85,0'),
  ]);
  await Promise.all([count(a, 3), count(b, 3), count(c, 3)]);
  const aid = await playerId(a),
    bid = await playerId(b),
    cid = await playerId(c);
  await c.keyboard.press('v');
  await b.keyboard.press('b');
  await c.waitForFunction((id) => window.scene.getObjectByName('Board ' + id)?.visible, bid);
  await Promise.all([say(a, 'See you at the ramp!'), say(b, 'Race you there!')]);
  await Promise.all([
    seen(a, aid, 'See you at the ramp!'),
    seen(b, bid, 'Race you there!'),
    seen(c, aid, 'See you at the ramp!'),
    seen(c, bid, 'Race you there!'),
  ]);
  await shot(c, 'start');
  await shot(b, 'touch');
  await c.evaluate(
    (ids) => {
      window.stats = { frames: 0, dx: 0, crossed: false, covered: 0, overlap: 0 };
      const track = () => {
        const s = window.stats;
        const boxes = ids.map((id) => {
          const node = document.querySelector('[data-speaker="' + id + '"]');
          if (!node || getComputedStyle(node).visibility !== 'visible') return;
          const pos = window.scene.getObjectByName('Player ' + id).position.clone();
          pos.y += 1.84;
          const p = pos.project(window.cam);
          const box = node.getBoundingClientRect();
          const tip = box.left + parseFloat(node.style.getPropertyValue('--pointer'));
          const x = ((p.x + 1) * innerWidth) / 2;
          if (x > 30 && x < innerWidth - 30) s.dx = Math.max(s.dx, Math.abs(x - tip));
          if (((1 - p.y) * innerHeight) / 2 < box.bottom) s.covered++;
          return { box, x };
        });
        const [a, b] = boxes;
        if (a && b) {
          s.frames++;
          if (a.x > b.x + 15) s.crossed = true;
          if (
            a.box.left < b.box.right &&
            a.box.right > b.box.left &&
            a.box.top < b.box.bottom &&
            a.box.bottom > b.box.top
          )
            s.overlap++;
        }
        if (!s.crossed) requestAnimationFrame(track);
      };
      track();
    },
    [aid, bid],
  );
  await Promise.all([a.keyboard.down('w'), b.keyboard.down('w')]);
  try {
    await c.waitForFunction(
      ([a, b]) =>
        window.scene.getObjectByName('Player ' + b).position.x -
          window.scene.getObjectByName('Player ' + a).position.x <
        3,
      [aid, bid],
      { timeout: 4200 },
    );
    await shot(c, 'passing');
    await c.waitForFunction(() => window.stats.crossed, null, { timeout: 2400 });
  } finally {
    await Promise.all([a.keyboard.up('w'), b.keyboard.up('w')]);
  }
  await shot(c, 'crossed');
  const stats = await c.evaluate(() => window.stats);
  console.log(stats);
  assert.ok(stats.frames >= 8 && stats.dx < 2 && stats.covered === 0 && stats.overlap === 0);
  await c.waitForFunction(() => window.scene.getObjectByName('Local player')?.visible === false);
  await a.keyboard.press('v');
  await say(c, 'Nice!');
  await a.waitForFunction(
    (id) =>
      window.scene.getObjectByName('Player ' + id)?.visible && document.querySelector('[data-speaker="' + id + '"]'),
    cid,
  );
  assert.ok(await bubble(a, cid).isHidden());
  await c.waitForFunction((id) => document.querySelector('[data-speaker="' + id + '"]'), cid);
  assert.ok(await bubble(c, cid).isHidden());
  await c.keyboard.press('v');
  await seen(c, cid, 'Nice!');
  await c.keyboard.press('h');
  await c.waitForFunction(() => document.querySelector('.street-ui.clean-view'));
  assert.ok(await bubble(c, cid).isHidden());
  await c.keyboard.press('h');
  const long = 'Extra long 🛹 ' + 'W'.repeat(145);
  await say(c, long);
  await seen(c, cid, long);
  const el = bubble(c, cid);
  assert.ok(
    await el.evaluate(
      (node) => node.scrollWidth <= node.clientWidth && node.offsetHeight > 70 && node.offsetHeight < 110,
    ),
  );
  await shot(c, 'long');
  await say(a, 'Leaving now');
  await seen(c, aid, 'Leaving now');
  await a.close();
  await bubble(c, aid).waitFor({ state: 'detached', timeout: 2400 });
  await bubble(c, cid).waitFor({ state: 'detached', timeout: 8000 });
  assert.equal(await c.locator('.chat-log bdi').nth(3).textContent(), long);
  console.log('Touch and desktop, first person, clean view, departure, expiry and full log passed');
  await b.close();
  await c.close();
  const [d, e] = await Promise.all([room.enter('21,61,-1.5708'), room.enter('35,61,1.5708')]);
  await count(d, 2);
  const eid = await playerId(e);
  await say(e, 'Around the corner');
  await d.waitForFunction(
    (id) =>
      window.scene.getObjectByName('Player ' + id)?.visible && document.querySelector('[data-speaker="' + id + '"]'),
    eid,
  );
  assert.ok(await bubble(d, eid).isHidden());
  await shot(d, 'wall');
  assert.equal(await d.locator('.chat-log bdi').textContent(), 'Around the corner');
  assert.deepEqual(room.errors, []);
  console.log('Wall blocks bubble, window still gets message');
} finally {
  await browser.close();
  room.close();
}
