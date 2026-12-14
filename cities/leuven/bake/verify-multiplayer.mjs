import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const [origin = 'http://localhost:8787', out = '/tmp/leuven-multiplayer'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
const shot = (page, name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 94 });
const playerId = async (page, previous = 0) => {
  await page.waitForFunction((old) => {
    const id = Number(document.querySelector('.roam-presence')?.dataset.player);
    return id > 0 && id !== old;
  }, previous);
  return Number(await page.locator('.roam-presence').getAttribute('data-player'));
};
async function enter(drop, small = false) {
  const page = await browser.newPage({
    viewport: small ? { width: 390, height: 844 } : { width: 1280, height: 800 },
    hasTouch: small,
  });
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (m) => {
    if (/websocket|content security policy|shader error/i.test(m.text())) console.log(m.text());
  });
  await page.addInitScript((small) => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', '"mini"');
    if (small) localStorage.setItem('leuven.jacket', '4');
    const Socket = window.WebSocket;
    window.WebSocket = class extends Socket {
      constructor(...args) {
        super(...args);
        if (new URL(this.url).pathname === '/api/roam') window.session = this;
      }
    };
  }, small);
  await page.goto(origin + '/?roam=' + drop, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.street-head span:text("Free roam")');
  await page.evaluate(() => {
    const post = window.lb.e.post,
      draw = post.render;
    post.render = function (scene, cam, ...args) {
      window.scene = scene;
      return draw.call(this, scene, cam, ...args);
    };
  });
  await page.waitForFunction(() => window.scene && window.lb.e.city.pending === 0);
  return page;
}
const see = (page, id, kind = 'Player') =>
  page.waitForFunction(
    (name) => {
      const model = window.scene.getObjectByName(name);
      return model?.visible && model.children.length;
    },
    kind + ' ' + id,
  );
const gone = (page, id) => page.waitForFunction((id) => !window.scene.getObjectByName('Player ' + id), id);
async function checkCount(page, minimum) {
  const badge = page.locator('.roam-presence');
  await badge.waitFor({ state: 'visible' });
  const label = await badge.textContent();
  assert.match(label, /^[1-9]\d* online$/);
  assert.ok(parseInt(label, 10) >= minimum, label);
  assert.ok(await badge.evaluate((node) => node.scrollWidth <= node.clientWidth));
  console.log('Free roam badge', label);
}
try {
  const [a, b] = await Promise.all([enter('40.459,83.932,1.39452'), enter('33.568,82.705,-1.7471', true)]);
  const aid = await playerId(a);
  let bid = await playerId(b);
  assert.notEqual(aid, bid);
  await Promise.all([see(a, bid), see(b, aid), gone(a, aid), gone(b, bid)]);
  await Promise.all([checkCount(a, 2), checkCount(b, 2)]);
  await a.keyboard.press('v');
  await a.waitForTimeout(500);
  await shot(a, 'meeting');
  await shot(b, 'touch');
  console.log('Met', aid, bid);
  await b.keyboard.down('w');
  try {
    await a.waitForFunction((id) => window.scene.getObjectByName('Player ' + id)?.position.x > 34.9, bid);
  } finally {
    await b.keyboard.up('w');
  }
  const x = await b.evaluate(() => window.lb.U.uTorch.value.x);
  await a.waitForFunction(
    ({ id, x }) => Math.abs(window.scene.getObjectByName('Player ' + id)?.position.x - x) < 0.15,
    { id: bid, x },
  );
  console.log('Walked to', x);
  for (const [key, kind] of [
    ['b', 'Board'],
    ['c', 'Bike'],
  ]) {
    await b.keyboard.press(key);
    await see(a, bid, kind);
    await a.waitForTimeout(700);
    await shot(a, kind);
    await b.keyboard.press(key);
    await a.waitForFunction((name) => !window.scene.getObjectByName(name)?.visible, kind + ' ' + bid);
  }
  await b.evaluate(() => window.session.close());
  await gone(a, bid);
  bid = await playerId(b, bid);
  await see(a, bid);
  await see(b, aid);
  await checkCount(b, 2);
  console.log('Rejoined after socket loss', bid);
  await b.locator('.roam-options > summary').tap();
  const enabled = b.locator('.roam-sharing input');
  await enabled.tap();
  await gone(a, bid);
  await gone(b, aid);
  assert.equal(await b.locator('.roam-presence').textContent(), 'Solo');
  await shot(b, 'solo');
  await enabled.tap();
  bid = await playerId(b, bid);
  await see(a, bid);
  await b.locator('.roam-options > summary').tap();
  await b.getByRole('button', { name: 'Map', exact: true }).tap();
  await gone(a, bid);
  await checkCount(a, 1);
  await shot(a, 'count');
  assert.deepEqual(errors, []);
  console.log('Remote walk, board, bike, reconnection, Solo and Map passed');
} finally {
  await browser.close();
}
