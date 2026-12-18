import assert from 'node:assert/strict';
import { peacockRoom } from '../../../shared/raffat.ts';
import { streetWalk } from './streetWalk.mjs';
import { reservations } from '../../../web/src/game/reservation.ts';

const origin = process.argv[2] ?? 'http://localhost:8787';
await streetWalk('Find your table', async ({ page, shot, position, arrive, walk, look }) => {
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
  const at = peacockRoom.at,
    till = peacockRoom.entry;
  const tables = [at(0.19, -5.04), at(0.22, -7.43), at(0.22, -9.82), at(-1.523, -5.17)];
  const back = at(0.04, -12.56),
    turn = at(-1.53, -12.56);
  const button = (name) => page.getByRole('button', { name, exact: true });
  const modal = page.locator('.reservation-card[open]');
  const check = async (label) => {
    await button(label + ' (F)').waitFor({ timeout: 4000 });
    await page.keyboard.press('f');
    await modal.waitFor({ timeout: 3000 });
  };
  const photos = new Set();
  async function photo(name) {
    const picture = modal.locator('canvas');
    await picture.waitFor({ timeout: 4000 });
    const value = await picture.evaluate((c) => {
      const px = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let total = 0;
      for (let i = 0; i < px.length; i += 4) total += px[i] + px[i + 1] + px[i + 2];
      return total;
    });
    assert.ok(value > 1000000);
    await shot(name);
    return value;
  }
  try {
    await arrive(peacockRoom.approach, till, () => window.scene.getObjectByName('Raffat_Room'), true);
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    await page.getByLabel('Street lighting').selectOption('day', { force: true });
    await walk(till);
    await page.keyboard.press('h');
    await check('Find your table');
    for (const [i, card] of reservations.entries()) {
      const image = await photo('card-' + i);
      photos.add(image);
      await button('Keep looking').click();
      if (i === 0) {
        await walk(tables[1]);
        await check('Check this table');
        await modal.getByText('Another table', { exact: true }).waitFor();
        await button('Another clue').click();
        await modal.getByText(card.hint).waitFor();
        await shot('miss');
        await button('Keep looking').click();
        await page.getByLabel('Street lighting').selectOption('dusk', { force: true });
        await page.waitForTimeout(600);
        await check('Check this table');
        assert.notEqual(await photo('dusk'), image);
        await button('Keep looking').click();
      }
      if (i === 1) {
        await walk(back);
        await walk(turn);
        await walk(at(-1.52, -8.25));
        await button('Reservation photo (F)').waitFor();
      }
      if (i === 2) {
        await walk(turn);
        await walk(back);
      }
      await walk(tables[card.table]);
      await check('Check this table');
      await modal.getByText('This is your table!', { exact: true }).waitFor({ timeout: 3500 });
      await shot('found-' + i);
      await button(i === 3 ? 'Close' : 'New reservation').click();
    }
    assert.equal(photos.size, 4);
    await walk(till);
    await check('Find your table');
    await button('Cancel reservation').click();
    await button('Find your table (F)').waitFor();
    await page.keyboard.press('e');
    await button('Enter Raffat (E)').waitFor();
    await page.setViewportSize({ width: 375, height: 760 });
    await page.goto(origin + '/?roam=' + [till.x, till.z, till.yaw] + '&camera=first&pitch=-0.16');
    await button('Find your table (F)').waitFor();
    await page.evaluate(() => {
      const post = window.lb.e.post,
        render = post.render;
      post.render = function (scene, ...args) {
        window.scene = scene;
        return render.call(this, scene, ...args);
      };
    });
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
    async function move(to) {
      const pad = await page.locator('.street-pad').boundingBox();
      const finger = { x: pad.x + pad.width / 2, y: pad.y + pad.height / 2, id: 1 };
      const end = Date.now() + 14500;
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
        throw Error(JSON.stringify({ here: peacockRoom.local(await position()), target: peacockRoom.local(to) }));
      } finally {
        await drag('touchEnd');
      }
    }

    await tap('Zoek je tafel (F)');
    await tap('Nog een tip');
    await modal.getByText('Zoek de pauw boven de eerste tafel rechts.').waitFor();
    await photo('phone-hint');
    await tap('Verder zoeken');
    await move(tables[0]);
    await tap('Bekijk deze tafel (F)');
    await modal.getByText('Dit is je tafel!', { exact: true }).waitFor();
    await tap('Nieuwe reservatie');
    await tap('Nog een tip');
    await modal.getByText('Loop voorbij de bar', { exact: false }).waitFor();
    await photo('phone-upstairs');
    await tap('Verder zoeken');
    await move(back);
    await move(turn);
    await move(tables[3]);
    await tap('Bekijk deze tafel (F)');
    await modal.getByText('Dit is je tafel!', { exact: true }).waitFor();
    await shot('phone-found');
    await tap('Sluiten');
    await tap('Terug naar de Naamsestraat (E)');
    assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
      '["Boekarest"]',
      '["Rechtestraat"]',
    ]);
    console.log('Four table views, wrong guess, hints, dusk, replay, cancel, phone climb, exit and stamps passed');
  } catch (error) {
    await shot('failed');
    throw error;
  }
});
