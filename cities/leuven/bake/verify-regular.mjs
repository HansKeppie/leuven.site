import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [origin = 'http://127.0.0.1:8787', out = 'shots/regular'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 1200, height: 800 }, hasTouch: true });
page.setDefaultTimeout(45000);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const button = (name) => page.getByRole('button', { name, exact: true });
const panel = page.locator('.takeaway[open]');
const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 90 });

async function play(nl) {
  const name = nl ? 'phone' : 'desktop';
  const press = async (b) => {
    if (nl) return b.tap();
    await b.focus();
    await page.keyboard.press('Enter');
  };
  if (nl) await press(button('Ga Pepas binnen (E)'));
  else {
    await button('Enter Pepas (E)').waitFor();
    await page.keyboard.press('e');
  }
  const pack = button(nl ? 'Bestellingen inpakken (F)' : 'Pack orders (F)');
  await pack.waitFor();
  await shot(name + '-counter');
  const begin = () => (nl ? press(pack) : page.keyboard.press('f'));
  // Track the actual rig and its head in the player's rendered view,
  // independently of the text on the ticket and the button states.
  await page.evaluate(() => {
    const post = window.lb.e.post,
      draw = post.render;
    window.reactions = [];
    post.render = function (scene, cam, ...args) {
      const result = draw.call(this, scene, cam, ...args);
      const guests = scene.children.filter((g) => g.name === 'Pepas customer');
      if (!document.querySelector('.takeaway.usual[open]')) {
        window.streetCamera = cam;
        window.visitors = guests.map((g) => g.id);
      } else if (cam !== window.streetCamera && guests.length) {
        const g = guests.sort((a, b) => a.position.distanceTo(cam.position) - b.position.distanceTo(cam.position))[0];
        const neck = g.getObjectByName('neck');
        if (neck) {
          const q = neck.getWorldQuaternion(g.quaternion.clone()).normalize();
          const location = neck.getWorldPosition(g.position.clone()).project(cam);
          window.reactions.push({
            id: g.id,
            x: location.x,
            y: location.y,
            quaternion: q.toArray(),
          });
        }
      }
      return result;
    };
  });
  await page.waitForFunction(() => window.visitors?.length === 2);
  const primary = panel.locator('.roam-action');
  const close = button(nl ? 'Sluiten' : 'Close');
  const special = button(nl ? 'Vaste klant bedienen' : 'Serve a regular');
  const rows = panel.locator('fieldset');
  const check = button(nl ? 'Bon bekijken' : 'Check ticket');
  const show = button(nl ? 'Bakje tonen' : 'Show the tray');
  const pay = button(nl ? 'Afrekenen' : 'Take payment');
  const reopen = async () => {
    await begin();
    await panel.waitFor();
    await press(special);
    await page.waitForFunction(() => window.reactions.length > 3);
  };
  const measure = async (label, enabled) => {
    await page.evaluate(() => (window.reactions.length = 0));
    await press(show);
    await page.waitForTimeout(330);
    await shot(name + '-' + label);
    await page.waitForTimeout(620);
    const data = await page.evaluate(() => window.reactions);
    const q = data[0].quaternion;
    const turn = Math.max(
      ...data.map((row) => 2 * Math.acos(Math.min(1, Math.abs(row.quaternion.reduce((v, x, i) => v + x * q[i], 0))))),
    );
    console.log(name, label, 'neck rotation', turn.toFixed(3), 'rad', data.length, 'frames');
    assert.ok(enabled ? turn > 0.085 : turn < 0.001);
  };
  const layout = async () => {
    const r = await panel.evaluate((e) => [e.scrollWidth - e.clientWidth, e.scrollHeight - e.clientHeight]);
    assert.ok(r[0] <= 1, JSON.stringify(r));
    const visible = await page.evaluate(() => {
      const latest = window.reactions.at(-1),
        panel = document.querySelector('.takeaway').getBoundingClientRect();
      const x = ((1 + latest.x) * innerWidth) / 2,
        y = ((1 - latest.y) * innerHeight) / 2;
      return { x, y, id: latest.id, visitors: window.visitors, clear: x > panel.right + 40 || y < panel.top - 30 };
    });
    assert.ok(visible.clear && visible.visitors.includes(visible.id), JSON.stringify(visible));
    return visible.id;
  };
  await reopen();
  await shot(name + '-first');
  const who = await layout();
  const person = (await panel.locator('header span').textContent()).split(' · ')[0];
  const first = await panel.locator('li strong').allTextContents();
  assert.ok(['Jules', 'Sam'].includes(person));
  await press(primary);
  assert.ok(await primary.isDisabled());
  for (let i = 0; i < 3; i++) {
    const row = rows.nth(i);
    const options = await row.locator('button').allTextContents();
    const right = options.indexOf(first[i]);
    assert.ok(right >= 0);
    await press(row.locator('button').nth(i ? right : (right + 1) % 3));
  }
  await measure('wrong', !nl);
  assert.match(await panel.getByRole('status').textContent(), /Snack/);
  assert.equal(await pay.count(), 0);
  await press(check);
  assert.deepEqual(await panel.locator('li strong').allTextContents(), first);
  await press(primary);
  assert.equal(await panel.locator('button[aria-pressed=true]').count(), 3);
  await press(rows.nth(0).getByText(first[0], { exact: true }));
  await measure('right', !nl);
  await press(pay);
  await press(button(nl ? 'Volgend bezoek' : 'Next visit'));
  await page.waitForTimeout(230);
  // A touch release can leave the generic street hover style active.
  // Keep the white label on the same red background as the first visit.
  assert.equal(await primary.evaluate((b) => getComputedStyle(b).backgroundColor), 'rgb(168, 41, 30)');
  await shot(name + '-second');
  assert.equal(await layout(), who);
  assert.equal((await panel.locator('header span').textContent()).split(' · ')[0], person);
  const second = await panel.locator('li strong').allTextContents();
  const delta = second.filter((v, k) => v !== first[k]);
  assert.equal(delta.length, 1);
  assert.equal(await panel.locator('.changed strong').textContent(), delta[0]);
  await press(primary);
  assert.deepEqual(await panel.locator('button[aria-pressed=true]').allTextContents(), first);
  if (nl) {
    for (const viewport of [
      { width: 760, height: 375 },
      { width: 320, height: 568 },
      { width: 375, height: 760 },
    ]) {
      await page.setViewportSize(viewport);
      await page.waitForTimeout(310);
      await shot('tray-' + viewport.width);
      assert.equal(await layout(), who);
    }
  }
  await press(rows.nth(second.indexOf(delta[0])).getByText(delta[0], { exact: true }));
  await press(show);
  await press(pay);
  assert.match(await panel.getByRole('status').textContent(), /1 \/ 2/);
  await shot(name + '-complete');
  await press(primary);
  await special.waitFor();
  await press(special);
  await press(close);
  await panel.waitFor({ state: 'hidden' });
  await page.waitForTimeout(170);
  await shot(name + '-resumed');
  await begin();
  await press(primary);
  assert.equal(await panel.locator('button[aria-pressed=true]').count(), 0);
  await press(close);
  await press(button(nl ? 'Terug naar de Naamsestraat (E)' : 'Back to Naamsestraat (E)'));
  await button(nl ? 'Ga Pepas binnen (E)' : 'Enter Pepas (E)').waitFor();
}
try {
  if (new URL(origin).protocol === 'https:') {
    await page.route('**/*', (route) => {
      const req = route.request(),
        url = new URL(req.url());
      if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
      return route.continue();
    });
    await page.context().routeWebSocket('**/*', (socket) => socket.close());
  }
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', window.name === 'small' ? '"mini"' : '"medium"');
    if (sessionStorage.getItem('savedVisit')) return;
    sessionStorage.setItem('savedVisit', '1');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
    localStorage.setItem('leuven.shopfronts.v1', '["acco"]');
    sessionStorage.setItem('lb.force', '1');
  });
  await page.goto(origin + '/?roam=-0.53129,301.24994,0.63755&camera=first', { waitUntil: 'domcontentloaded' });
  await play(false);
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 375, height: 760 });
  await page.evaluate(() => {
    window.name = 'small';
  });
  await page.goto(origin + '/?roam=-0.53129,301.24994,0.63755&camera=third', { waitUntil: 'domcontentloaded' });
  const settings = page.locator('.roam-options > summary');
  await settings.tap();
  await page.getByLabel('Language / Taal').selectOption('nl');
  await settings.tap();
  await play(true);
  assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.shopfronts.v1']]), [
    '["Boekarest"]',
    '["acco"]',
  ]);
  assert.deepEqual(errors, []);
  console.log(
    'Two visits, same guest, nod, shake, retry, payment, replay, keyboard, Dutch touch, reduced motion and old stamps passed',
  );
} catch (error) {
  await shot('error');
  console.error(errors);
  throw error;
} finally {
  await browser.close();
}
