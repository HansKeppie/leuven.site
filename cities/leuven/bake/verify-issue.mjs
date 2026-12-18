import assert from 'node:assert/strict';
import { comicShop } from '../../../shared/comics.ts';
import { streetWalk } from './streetWalk.mjs';
import { comicRacks, issueName } from '../../../web/src/game/readingList.ts';

const origin = process.argv[2] ?? 'http://localhost:8787';
await streetWalk('The missing issue', async ({ page, shot, position, arrive, walk, look }) => {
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
    till = at(-0.34, -7.47),
    corner = (side) => at(1.38 * side, -7.46);
  const button = (name) => page.getByRole('button', { name, exact: true });
  const press = (k) => page.keyboard.press(k);
  const modal = page.locator('.issue-card[open]');
  const title = async (name) => {
    await modal.getByRole('heading', { name, exact: true }).waitFor({ timeout: 4000 });
    await page.waitForTimeout(100);
  };
  const check = async (name) => {
    await button(name + ' (F)').waitFor({ timeout: 4000 });
    await press('f');
  };
  const selected = async () =>
    page.evaluate(() => {
      const mesh = window.scene.getObjectByName('Besloten_Room');
      const gap = window.lb.e.r.properties.get(mesh.material).uniforms.uBorrowed.value;
      return gap.toArray();
    });
  const click = (name) => button(name).click({ timeout: 3400 });
  try {
    await arrive(
      comicShop.approach,
      comicShop.entry,
      () => window.scene.getObjectByName('Besloten_Room')?.material.map?.image?.width === 1024,
      true,
    );
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    await walk(comicShop.entry);
    await walk(corner(1));
    await walk(till);
    await press('h');
    await check('The missing issue');
    await title('The missing issue');
    await shot('list');
    await click('Keep looking');
    for (const [i, rack] of comicRacks.entries()) {
      await walk(corner(rack.side));
      await walk(rack.lens);
      await look('rail-' + i, at(rack.side * 2.6, rack.centre), -0.21);
      assert.deepEqual(await selected(), [0, 1]);
      await check('Browse the shelf');
      await title('Browse the shelf');
      await modal.locator('canvas').waitFor();
      const sum = await modal.locator('canvas').evaluate((canvas) => {
        const values = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
        let sum = 0;
        for (let i = 0; i < values.length; i += 4) sum += values[i] + values[i + 1] + values[i + 2];
        return sum;
      });
      assert.ok(sum > 10000000);
      await shot('shelf-' + i);
      await press(String(3 - i));
      await title(issueName(rack.books[2 - i].id));
      await press('Enter');
      await modal.getByText('Right series, different issue. Check the number.').waitFor({ timeout: 4000 });
      await shot('wrong-' + i);
      await click('Back to the shelf');
      await click(issueName(rack.books[0].id));
      await click('Take this issue');
      await modal.getByText('That is a different series. Try another cover.').waitFor({ timeout: 4000 });
      await click('Back to the shelf');
      await press(String(2 + i));
      const picked = rack.books[1 + i];
      await title(issueName(picked.id));
      assert.deepEqual(await selected(), [0, 1]);
      await press('Enter');
      await title('Issue found!');
      assert.deepEqual(await selected(), [picked.x, picked.z]);
      await click('Back to the till');
      await look('gap-' + i, at(rack.side * 2.6, rack.centre), -0.21);
      await walk(corner(rack.side));
      await walk(till);
      await check('Hand in the comic');
      await title('Collection complete!');
      assert.deepEqual(await selected(), [0, 0]);
      console.log(issueName(picked.id), 'returned', sum);
      if (!i) {
        await click('New list');
        await click('Keep looking');
      } else await click('Close');
    }
    await check('The missing issue');
    await click('Cancel search');
    await button('The missing issue (F)').waitFor();
    await page.setViewportSize({ width: 375, height: 760 });
    await page.goto(origin + '/?roam=' + [till.x, till.z, till.yaw] + '&camera=first&pitch=-0.16');
    await button('The missing issue (F)').waitFor();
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
    await tap('Het ontbrekende deel (F)');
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
        throw Error(JSON.stringify({ here: comicShop.local(await position()), target: comicShop.local(to) }));
      } finally {
        await drag('touchEnd');
      }
    }
    for (const p of [corner(-1), comicRacks[0].lens]) await move(p);
    await tap('Bekijk het rek (F)');
    await title('Bekijk het rek');
    await shot('phone-shelf');
    await tap('Nachtbus № 4');
    await shot('phone-cover');
    await tap('Neem dit deel');
    await title('Deel gevonden!');
    await tap('Naar de kassa');
    for (const p of [corner(-1), till]) await move(p);
    await tap('Geef de strip af (F)');
    await title('Verzameling compleet!');
    await shot('phone-delivered');
    await tap('Nieuw lijstje');
    await tap('Verder zoeken');
    await tap('Terug naar de Parijsstraat (E)');
    await button('Ga Het Besloten Land binnen (E)').waitFor();
    assert.equal(await button('Leeslijst (F)').count(), 0);
    assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
      '["Boekarest"]',
      '["Rechtestraat"]',
    ]);
    console.log(
      'Both aisles, wrong title and number, pickup gap, return, replay, cancel, Dutch touch, exit and saved stamps passed',
    );
  } catch (e) {
    await shot('failed');
    throw e;
  }
});
