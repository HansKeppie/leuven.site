import assert from 'node:assert/strict';
import { taproom } from '../../../shared/domus.ts';
import { streetWalk } from './streetWalk.mjs';
import { settings } from '../../../web/src/game/tableService.ts';

const origin = process.argv[2] ?? 'http://localhost:8787';
await streetWalk('Set the tables', async ({ page, shot, position, arrive, walk, look }) => {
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
  const at = taproom.at,
    till = at(0, -9.6);
  const button = (name) => page.getByRole('button', { name, exact: true });
  const modal = page.locator('.service-card[open]');
  const check = async (name) => {
    await button(name + ' (F)').waitFor({ timeout: 4000 });
    await page.keyboard.press('f');
    await modal.waitFor({ timeout: 3000 });
  };
  const mask = async (target) => {
    const empty = await page.evaluate(() => {
      const room = window.scene.getObjectByName('Domus_Room');
      return window.lb.e.r.properties.get(room.material).uniforms.uEmptyPlace.value.toArray();
    });
    assert.deepEqual(empty, target ? [target.x, target.plate] : [0, 0]);
  };
  const clues = new Set();
  async function clue(name, card) {
    await modal.locator('canvas').last().waitFor({ timeout: 4000 });
    await mask(card);
    const data = await modal.locator('canvas').evaluateAll((elements) =>
      elements.map((c) => {
        const pixels = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        let total = 0;
        for (let i = 0; i < pixels.length; i += 4) total += pixels[i] + pixels[i + 1] + pixels[i + 2];
        return total;
      }),
    );
    assert.ok(data.every((value) => value > 1000000));
    clues.add(data[1]);
    await shot(name);
  }
  try {
    await arrive(taproom.approach, taproom.entry, () => window.scene.getObjectByName('Domus_Room'), true);
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    await walk(taproom.point(0, -2));
    await walk(at(0, -5.24));
    await walk(till);
    await page.keyboard.press('h');
    await check('Set the tables');
    await clue('first', settings[0]);
    await button('End shift').click();
    await mask();
    for (const [i, card] of settings.entries()) {
      await check(i === 0 ? 'Set the tables' : 'Next plate');
      await clue('card-' + i, card);
      await button('Find the table').click();
      if (i === 0) {
        await walk(at(0.5, card.d));
        await check('Lay the plate');
        await button('Bar side').click();
        await modal.getByText('That table is already set.', { exact: false }).waitFor({ timeout: 2500 });
        await mask(card);
        await button('Another clue').click();
        await modal.getByText(card.hint).waitFor();
        await button('Keep looking').click();
      }
      await walk(at(Math.sign(card.x) * 0.58, card.d));
      await look('empty-' + i, at(card.x, card.d), -0.65);
      await check('Lay the plate');
      if (!i) {
        await button('Door side').click();
        await modal.getByText('That seat already has a plate.', { exact: false }).waitFor({ timeout: 2500 });
        await mask(card);
        await shot('wrong');
      }
      await button(card.side > 0 ? 'Door side' : 'Bar side').click();
      await mask();
      await button(i === 2 ? 'Close' : 'Back to the bar').click();
      await look('set-' + i, at(card.x, card.d), -0.65);
      await walk(till);
      console.log('Set plate', i + 1, card.x, card.plate);
    }
    await check('Set the tables');
    await button('Find the table').click();
    await page.keyboard.press('e');
    await button('Enter Domus (E)').waitFor({ timeout: 3000 });
    await mask();
    assert.ok(clues.size >= 3);
    await page.setViewportSize({ width: 375, height: 760 });
    await page.goto(origin + '/?roam=' + [till.x, till.z, till.yaw] + '&camera=first&pitch=-0.16');
    await button('Set the tables (F)').waitFor();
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

    for (const [i, card] of settings.entries()) {
      await tap(i === 0 ? 'Dek de tafels (F)' : 'Volgend bord (F)');
      await clue('phone-' + i, card);
      await tap('Zoek de tafel');
      await move(at(0, card.d));
      await move(at(Math.sign(card.x) * 0.55, card.d));
      await tap('Zet het bord neer (F)');
      if (!i) await shot('phone-side');
      await tap(card.side > 0 ? 'Kant van de deur' : 'Kant van de toog');
      await mask();
      if (i === 2) await shot('done');
      await tap(i === 2 ? 'Sluiten' : 'Naar de toog');
      await move(at(0, card.d));
      await move(till);
    }
    await button('Dek de tafels (F)').waitFor({ timeout: 3000 });
    assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
      '["Boekarest"]',
      '["Rechtestraat"]',
    ]);
    console.log('Cancel, wrong table, wrong seat, three cards, exit, Dutch touch and stamps passed');
  } catch (error) {
    await shot('failed');
    throw error;
  }
});
