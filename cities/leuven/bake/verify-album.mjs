import assert from 'node:assert/strict';
import { comicShop } from '../../../shared/comics.ts';
import { streetWalk } from './streetWalk.mjs';

const origin = process.argv[2] ?? 'http://localhost:8787';
await streetWalk('Nachtbus', async ({ page, shot, position }) => {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
    localStorage.setItem('leuven.postcards', '["Rechtestraat"]');
  });
  if (new URL(origin).protocol === 'https:') {
    await page.route('**/*', (route) => {
      const req = route.request(),
        url = new URL(req.url());
      if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
      return route.continue();
    });
    await page.context().routeWebSocket('**/*', (socket) => socket.close());
  }
  const at = comicShop.at,
    till = at(-0.34, -7.47);
  const button = (name) => page.getByRole('button', { name, exact: true });
  const press = (k) => page.keyboard.press(k);

  const modal = page.locator('.comic-album[open]');
  const canvas = modal.locator('canvas');
  const pages = async (n) => {
    await modal.getByText(2 * n + 1 + '–' + (2 * n + 2) + ' / 6', { exact: true }).waitFor({ timeout: 2400 });
    assert.equal(await modal.locator('footer button').first().isDisabled(), n === 0);
    assert.equal(await modal.locator('footer button').last().isDisabled(), n === 2);
  };
  const fingerprint = () =>
    canvas.evaluate((canvas) => {
      const d = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      // Sampling a canvas repeatedly can change the raster backend.
      // Compare the panels, allowing for rounding at antialiased edges.
      const sample = [];
      for (let i = 0; i < d.length; i += 956) sample.push(d[i]);
      return sample;
    });
  const difference = (a, b) => a.reduce((n, x, i) => n + Math.abs(x - b[i]), 0) / a.length;
  const same = async (expected) => {
    const distance = difference(expected, await fingerprint());
    console.log('Mean ink difference', distance);
    assert.ok(distance < 1);
  };
  const click = (name) => button(name).click({ timeout: 4000 });
  const go = async () => {
    await page.goto(origin + '/?roam=' + [till.x, till.z, till.yaw] + '&camera=first&pitch=-0.16');
    await button('Read Nachtbus (G)').waitFor();
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    await page.waitForFunction(() => window.lb.e.city.pending === 0);
    await page.waitForTimeout(600);
  };
  try {
    await go();
    const here = await position();
    await press('f');
    await click('Keep looking');
    await shot('till');
    await press('g');
    await pages(0);
    await shot('ticket');
    const before = await fingerprint();
    await press('ArrowLeft');
    await pages(0);
    await page.keyboard.down('w');
    await press('ArrowRight');
    await pages(1);
    await page.keyboard.up('w');
    assert.deepEqual(await position(), here);
    await shot('flight');
    const flight = await fingerprint();
    await click('Next page');
    await pages(2);
    await shot('asleep');
    const last = await fingerprint();
    assert.ok(Math.min(difference(before, flight), difference(before, last), difference(last, flight)) > 20);
    await press('ArrowLeft');
    await pages(1);
    await same(flight);
    await press('Escape');
    await button('Reading list (F)').waitFor({ timeout: 3000 });
    await page.waitForFunction(() => document.querySelector('.comic-album canvas')?.width === 1);
    await press('f');
    await click('Cancel search');
    await page.setViewportSize({ width: 375, height: 760 });
    await go();
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    const options = page.locator('.roam-options > summary');
    await options.click();
    await page.getByLabel('Language / Taal').selectOption('nl');
    await options.click();
    const drag = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    async function tap(name) {
      const control = button(name);
      await control.waitFor({ timeout: 4000 });
      await control.scrollIntoViewIfNeeded();
      const b = await control.boundingBox();
      assert.ok(b.x >= 0 && b.x + b.width <= 375 && b.y >= 0 && b.y + b.height <= 760, name + ' ' + JSON.stringify(b));
      await drag('touchStart', { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 });
      await drag('touchEnd');
      await page.waitForTimeout(160);
    }

    for (const width of [320, 375]) {
      await page.setViewportSize({ width, height: 760 });
      const pad = await page.locator('.street-pad').boundingBox();
      const controls = await page.locator('.roam-interact').boundingBox();
      assert.ok(
        pad.y + pad.height < controls.y && controls.x >= 0 && controls.x + controls.width <= width,
        JSON.stringify({ pad, controls }),
      );
    }
    await shot('phone-till');
    await tap('Lees Nachtbus (G)');
    await pages(0);
    const b = await canvas.boundingBox();
    assert.ok(b.x >= 0 && b.x + b.width <= 375 && b.y >= 0 && b.y + b.height <= 760, JSON.stringify(b));
    await shot('phone-book');
    const finger = (x) => ({ id: 1, x: b.x + x * b.width, y: b.y + 0.57 * b.height });
    const begin = (x) => drag('touchStart', finger(x));
    const move = async (x) => {
      await drag('touchMove', finger(x));
      await page.waitForTimeout(90);
    };
    const release = async () => {
      await drag('touchEnd');
      await page.waitForTimeout(600);
    };
    await begin(0.92);
    await move(0.61);
    const part = await fingerprint();
    assert.ok(difference(part, before) > 20);
    await shot('phone-fold');
    await release();
    await pages(0);
    await same(before);
    await begin(0.92);
    await move(0.3);
    await shot('phone-reverse');
    await release();
    await pages(1);
    await same(flight);
    await begin(0.12);
    await move(0.91);
    await drag('touchCancel');
    await page.waitForTimeout(600);
    await pages(1);
    await same(flight);
    await begin(0.1);
    await move(0.98);
    await release();
    await pages(0);
    const resting = await fingerprint();
    await same(before);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await begin(0.92);
    await move(0.3);
    assert.deepEqual(await fingerprint(), resting);
    await drag('touchEnd');
    await pages(1);
    await same(flight);
    await tap('Volgende bladzijde');
    await pages(2);
    await same(last);
    await tap('Vorige bladzijde');
    await pages(1);
    await tap('Sluiten');
    await tap('Terug naar de Parijsstraat (E)');
    await button('Ga Het Besloten Land binnen (E)').waitFor();
    assert.equal(await button('Lees Nachtbus (G)').count(), 0);
    assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
      '["Boekarest"]',
      '["Rechtestraat"]',
    ]);
    console.log(
      'Nachtbus',
      difference(part, before),
      'keyboard, ongoing list, touch both ways, cancellation, reduced motion, Dutch, old link and stamps passed',
    );
  } catch (e) {
    await shot('failed');
    throw e;
  }
});
