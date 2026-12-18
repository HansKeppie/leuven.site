import assert from 'node:assert/strict';
import { bookshop } from '../../../shared/barboek.ts';
import { streetWalk } from './streetWalk.mjs';
import { shelves } from '../../../web/src/game/bookmark.ts';

const origin = process.argv[2] ?? 'http://localhost:8787';
await streetWalk('Lost bookmark', async ({ page, shot, position, arrive, walk, look }) => {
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
  const at = bookshop.at,
    till = at(2.766, -8.92),
    corner = at(0.52, -8.92),
    aisle = at(0.52, -6.22);
  const button = (name) => page.getByRole('button', { name, exact: true });
  const press = (k) => page.keyboard.press(k);
  const modal = page.locator('.bookmark-game[open]');
  const title = async (name) => {
    await modal.getByRole('heading', { name, exact: true }).waitFor({ timeout: 4000 });
    await page.waitForTimeout(100);
  };
  const check = async (name) => {
    await button(name + ' (F)').waitFor({ timeout: 4000 });
    await press('f');
  };
  const crops = new Set();
  try {
    await arrive(bookshop.approach, bookshop.entry, () => window.scene.getObjectByName('Barboek_Room'), true);
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    await walk(bookshop.point(0, -6.21));
    await walk(aisle);
    await walk(corner);
    await walk(till);
    await press('h');
    await check('Lost bookmark');
    await title('The lost bookmark');
    await button('Cancel search').click();
    await button('Lost bookmark (F)').waitFor({ timeout: 3000 });
    assert.equal(await page.evaluate(() => !!window.scene.getObjectByName('Lost bookmark')), false);
    for (const [i, shelf] of shelves.entries()) {
      await check('Lost bookmark');
      await title('The lost bookmark');
      await modal.locator('canvas').last().waitFor({ timeout: 4000 });
      const data = await modal.locator('canvas').evaluateAll((elements) =>
        elements.map((c) => {
          const pixels = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
          let sum = 0;
          for (let j = 0; j < pixels.length; j += 4) sum += pixels[j] + pixels[j + 1] + pixels[j + 2];
          return sum;
        }),
      );
      assert.ok(data.every((sum) => sum > 1500000));
      crops.add(data[0]);
      await shot('clue-' + i);
      await button('Keep looking').click();
      await walk(corner);
      await walk(aisle);
      if (!i) {
        await walk(shelves[1].eye);
        await check('Search shelf');
        await title('Try a different shelf');
        await button('Another clue').click();
        await modal.getByText(shelf.hint).waitFor({ timeout: 2500 });
        await shot('miss');
        await button('Keep looking').click();
      }
      await walk(shelf.eye);
      await look('shelf-' + i, shelf.ribbon, -0.44);
      await check('Search shelf');
      await title('Bookmark found!');
      assert.equal(await page.evaluate(() => window.scene.getObjectByName('Lost bookmark').visible), false);
      await button('Back to the reader').click();
      await walk(aisle);
      await walk(corner);
      await walk(till);
      await look('reader', at(3.094, -10.984), -0.08);
      await check('Return bookmark');
      await title('Back to my book!');
      await button('Close').click();
      console.log('Returned bookmark', i + 1, data);
    }
    assert.equal(crops.size, 3);
    await page.setViewportSize({ width: 375, height: 760 });
    await page.goto(origin + '/?roam=' + [till.x, till.z, till.yaw] + '&camera=first&pitch=-0.16');
    await button('Lost bookmark (F)').waitFor();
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
    await tap('Bladwijzer kwijt (F)');
    await title('De verloren bladwijzer');
    await tap('Nog een tip');
    await shot('phone');
    await tap('Verder zoeken');
    async function move(to) {
      const pad = await page.locator('.street-pad').boundingBox();
      const finger = { x: pad.x + pad.width / 2, y: pad.y + pad.height / 2, id: 1 };
      const end = Date.now() + 6500;
      try {
        await drag('touchStart', finger);
        while (Date.now() < end) {
          const p = await position(),
            dx = to.x - p.x,
            dz = to.z - p.z,
            dist = Math.hypot(dx, dz);
          if (dist < 0.13) return;
          const speed = Math.min(36, 16 + 18 * dist) / dist,
            c = Math.cos(till.yaw),
            s = Math.sin(till.yaw);
          await drag('touchMove', {
            ...finger,
            x: finger.x + speed * (dx * c - dz * s),
            y: finger.y + speed * (dx * s + dz * c),
          });
          await page.waitForTimeout(53);
        }
        throw Error(JSON.stringify({ here: bookshop.local(await position()), target: bookshop.local(to) }));
      } finally {
        await drag('touchEnd');
      }
    }
    for (const p of [corner, aisle, shelves[0].eye]) await move(p);
    await tap('Doorzoek het rek (F)');
    await title('Bladwijzer gevonden!');
    await tap('Naar de lezer');
    for (const p of [aisle, corner, till]) await move(p);
    await tap('Geef bladwijzer terug (F)');
    await title('Ik kan weer verder lezen!');
    await shot('thanks');
    await tap('Sluiten');
    await tap('Bladwijzer kwijt (F)');
    await tap('Verder zoeken');
    await tap('Bestel koffie (E)');
    await tap('Terug naar de Schrijnmakersstraat (E)');
    await button('Ga Barbóék binnen (E)').waitFor({ timeout: 3000 });
    assert.equal(await button('Bekijk de tip (F)').count(), 0);
    assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
      '["Boekarest"]',
      '["Rechtestraat"]',
    ]);
    console.log('Wrong shelf, hint, cancel, rotation, Dutch touch journey, coffee and saved stamps passed');
  } catch (e) {
    await shot('failed');
    throw e;
  }
});
