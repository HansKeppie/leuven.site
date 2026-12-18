import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
const origin = process.argv[2] ?? 'http://127.0.0.1:8787';
await streetWalk('Nosh orders', async ({ page, shot, position }) => {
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
    localStorage.setItem('leuven.language.v1', window.name === 'small' ? 'nl' : 'en');
    if (!sessionStorage.getItem('bagelVisit')) {
      sessionStorage.setItem('bagelVisit', '1');
      localStorage.setItem('leuven.stamps', '["Boekarest"]');
      localStorage.setItem('leuven.postcards', '["Rechtestraat"]');
    }
  });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const panel = page.locator('.bagel-counter[open]');
  const session = await page.context().newCDPSession(page);
  const touch = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
  async function tap(b) {
    await b.waitFor();
    const box = await b.boundingBox();
    assert.ok(box && box.x >= 0 && box.x + box.width <= page.viewportSize().width, b.toString());
    await touch('touchStart', { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 2 });
    await touch('touchEnd');
  }
  for (const mobile of [false, true]) {
    const label = mobile ? 'phone' : 'keys';
    if (mobile) {
      await session.send('Emulation.setTouchEmulationEnabled', { enabled: true });
      await page.setViewportSize({ width: 320, height: 640 });
      await page.evaluate(() => (window.name = 'small'));
    }
    await page.goto(origin + '/?roam=10.10565,146.45980,1.29974&camera=first&pitch=-0.16&light=day&torch=off', {
      waitUntil: 'domcontentloaded',
    });
    const pickup = button(mobile ? 'Bagelbon aannemen (F)' : 'Take bagel order (F)');
    const make = button(mobile ? 'Bagel beleggen (F)' : 'Build a bagel (F)');
    await pickup.waitFor();
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    await page.evaluate(() => {
      const { e } = window.lb,
        draw = e.r.renderBufferDirect;
      window.parts = [];
      const render = e.post.render;
      e.post.render = function () {
        // Closing and reopening can put two exposures between taps.
        const first = window.parts.length;
        const result = render.apply(this, arguments);
        if (first !== window.parts.length) window.parts.push(window.parts.splice(first));
        return result;
      };
      e.r.renderBufferDirect = function (camera, scene, geometry, mat, obj) {
        if (obj.name.startsWith('Nosh_Bagel')) window.parts.push(obj.name.slice('Nosh_Bagel'.length, -5));
        return draw.apply(this, arguments);
      };
    });
    async function open(b) {
      if (mobile) await tap(b);
      else await page.keyboard.press('f');
      await panel.waitFor();
    }
    async function pick(i, english, dutch) {
      const choice = panel.locator('.bagel-choices button').nth(i - 1);
      assert.equal(await choice.getAttribute('aria-label'), mobile ? dutch : english);
      await page.evaluate(() => (window.parts = []));
      if (mobile) await tap(choice);
      else await page.keyboard.press(String(i));
      await page.waitForTimeout(170);
    }
    async function view(name, ...parts) {
      if (parts.length) await page.waitForFunction(() => window.parts.length > 0);
      const frames = await page.evaluate(() => window.parts);
      for (const exposure of frames) {
        assert.ok(!exposure.includes('Cheese') || !exposure.includes('Avocado'), JSON.stringify(frames));
        assert.ok(!exposure.includes('Cucumber') || !exposure.includes('Tomato'), JSON.stringify(frames));
      }
      const actual = [...new Set(frames.at(-1))];
      assert.deepEqual(actual.sort(), parts.sort());
      const size = await panel.evaluate((e) => [e.scrollWidth - e.clientWidth, e.scrollHeight - e.clientHeight]);
      assert.ok(
        size.every((d) => d <= 1),
        JSON.stringify(size),
      );
      await shot(label + '-' + name);
    }
    await shot(label + '-aisle');
    await open(pickup);
    await view('ticket');
    await pick(1, 'Take ticket', 'Bon meenemen');
    await panel.waitFor({ state: 'hidden' });
    const booth = await position();
    if (mobile) {
      const b = await page.locator('.street-pad').boundingBox();
      const finger = { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 };
      await touch('touchStart', finger);
      await touch('touchMove', { ...finger, y: finger.y - 32 });
    } else await page.keyboard.down('w');
    try {
      await make.waitFor({ timeout: 8000 });
    } finally {
      if (mobile) await touch('touchEnd');
      else await page.keyboard.up('w');
    }
    const counter = await position();
    assert.ok(Math.hypot(counter.x - booth.x, counter.z - booth.z) > 5);
    await open(make);
    await page.waitForTimeout(320);
    await view('shelf');
    await pick(2, 'Poppy seed', 'Maanzaad');
    assert.match(await panel.getByRole('status').textContent(), /Try again|Probeer opnieuw/);
    await pick(1, 'Sesame', 'Sesam');
    await view('sliced', 'Board', 'Sesame');
    await pick(2, 'Avocado', 'Avocado');
    await view('retry', 'Board', 'Sesame', 'Avocado');
    await pick(1, 'Cream cheese', 'Roomkaas');
    await pick(2, 'Cucumber', 'Komkommer');
    await view('change', 'Board', 'Sesame', 'Cheese', 'Cucumber');
    await pick(2, 'Cucumber', 'Komkommer');
    assert.match(await panel.getByRole('status').textContent(), /Try again|Probeer opnieuw/);
    await pick(1, 'Tomato', 'Tomaat');
    await view('corrected', 'Board', 'Sesame', 'Cheese', 'Tomato');
    await pick(1, 'Wrap the bagel', 'Bagel inpakken');
    await view('wrapped', 'Board', 'Wrapped');
    await pick(1, 'Next order', 'Volgende bon');
    await pick(2, 'Poppy seed', 'Maanzaad');
    await pick(2, 'Avocado', 'Avocado');
    await pick(1, 'Tomato', 'Tomaat');
    if (mobile) await page.setViewportSize({ width: 720, height: 340 });
    await view('second', 'Board', 'Poppy', 'Avocado', 'Tomato');
    if (mobile) await tap(button('Sluiten'));
    else await page.keyboard.press('Escape');
    await panel.waitFor({ state: 'hidden' });
    if (mobile) await page.setViewportSize({ width: 320, height: 640 });
    await page.evaluate(() => (window.parts = []));
    await open(make);
    await view('resume', 'Board', 'Poppy', 'Avocado', 'Tomato');
    await pick(1, 'Cream cheese', 'Roomkaas');
    await view('spread', 'Board', 'Poppy', 'Cheese', 'Tomato');
    await pick(1, 'Wrap the bagel', 'Bagel inpakken');
    if (mobile) await tap(button('Sluiten'));
    else await page.keyboard.press('Escape');
    await panel.waitFor({ state: 'hidden' });
    await page.evaluate(() => (window.parts = []));
    await page.waitForTimeout(375);
    assert.deepEqual(await page.evaluate(() => window.parts), []);
    const back = await position();
    assert.ok(Math.hypot(back.x - counter.x, back.z - counter.z) < 0.0001);
    if (mobile) await tap(button('Terug naar de Naamsestraat (E)'));
    else await page.keyboard.press('e');
    await button(mobile ? 'Ga Nosh binnen (E)' : 'Enter Nosh (E)').waitFor();
    console.log(label, booth, counter, 'two orders, retries, corrections, resume, no prep draws after closing');
  }
  assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
    '["Boekarest"]',
    '["Rechtestraat"]',
  ]);
});
