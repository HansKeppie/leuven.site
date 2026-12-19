import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';
import { chipShop, pepas, shopPoint } from '../../../shared/pepas.ts';

const passing = process.argv.includes('--pass');
const compare = passing || process.argv.includes('--shade');
const { trayProbe } = compare ? await import('./trayProbe.mjs') : {};

await lightingWalk(
  'Pepas tray for two',
  async ({ page, arrive, walk, aim, syncAim, shot, phone, select, position }) => {
    page.setDefaultTimeout(10500);
    const cdp = await page.context().newCDPSession(page);
    const button = (name) => page.getByRole('button', { name, exact: true });
    const panel = page.locator('.takeaway[open]');
    const note = page.locator('.pepas-tray');
    for (const small of [false, true]) {
      const tag = small ? 'mini' : 'desktop';
      const press = async (name, key) => {
        const b = button(name);
        await b.waitFor();
        if (small) {
          await b.scrollIntoViewIfNeeded();
          const rect = await b.boundingBox();
          await cdp.send('Input.dispatchTouchEvent', {
            type: 'touchStart',
            touchPoints: [{ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, id: 2 }],
          });
          return cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        }
        if (key) return page.keyboard.press(key);
        await b.focus();
        await page.keyboard.press('Enter');
      };
      if (small) {
        await phone(chipShop.approach, pepas);
        if (compare) await select('Street lighting', 'night');
        await select('Language / Taal', 'nl');
      } else {
        await arrive(chipShop.approach, pepas);
        if (passing) await select('Travel motion', 'full');
        await page.keyboard.press('h');
      }
      await press(small ? 'Ga Pepas binnen (E)' : 'Enter Pepas (E)', 'e');
      async function load() {
        await press(small ? 'Bestellingen inpakken (F)' : 'Pack orders (F)', 'f');
        await shot(tag + '-choose');
        await press(small ? 'Dienblad voor twee' : 'Tray for two');
        for (const name of ['Lou', 'Kit']) {
          const ticket = await panel.locator('header span').textContent();
          assert.ok(ticket.includes(name));
          const items = await panel.locator('li strong').allTextContents();
          assert.equal(items.length, 3);
          await shot(tag + '-' + name);
          await press(small ? 'Inpakken' : 'Start packing');
          for (const item of items) await press(item);
          await press(small ? 'Bakje vullen' : 'Pack this side');
          if (name === 'Lou') await press(small ? 'Volgende bon' : 'Next order');
        }
        await press(small ? 'Dienblad meenemen' : 'Take the tray');
        await note.waitFor();
        await page.waitForFunction(() => window.scene.getObjectByName('Pepas divided tray')?.visible);
        await page.waitForFunction(() => window.scene.getObjectByName('Pepas selected side').position.x > 0);
        await syncAim();
      }
      await load();
      await aim(shopPoint(2.69, -1.7), -0.29);
      await page.waitForTimeout(500);
      await shot(tag + '-tray');
      if (compare) await trayProbe(page, tag, 0);
      assert.equal(
        await page.evaluate(
          () =>
            window.scene.children.filter((c) => c.name.startsWith('Pepas · ') && c.visible && c.children.length)
              .length,
        ),
        2,
      );
      for (const [index, name] of ['Kit', 'Lou'].entries()) {
        const d = index ? -0.95 : -2.39;
        if (passing && !small && index) {
          await page.keyboard.press('v');
          await syncAim();
        }
        await walk(shopPoint(1.265, d));
        await aim(shopPoint(2.69, d), -0.4);
        console.log(tag, name, await position());
        const serve = (small ? 'Bedien ' : 'Serve ') + name + ' (F)';
        if (!index) {
          await press(serve, 'f');
          assert.match(await note.innerText(), small ? /andere bakje/ : /other side/);
          await shot(tag + '-retry');
          await press(small ? 'Wissel van kant (G)' : 'Switch sides (G)', 'g');
          assert.match(await note.innerText(), /Kit/);
          await page.waitForFunction(() => window.scene.getObjectByName('Pepas selected side').position.x < 0);
        }
        await press(serve, 'f');
        await page.waitForFunction(
          (name) => window.scene.getObjectByName('Pepas order · ' + name)?.parent === window.scene,
          name,
        );
        if (passing && !small) {
          const result = await page.waitForFunction((name) => {
            const get = (k) => window.scene.getObjectByName('Pepas ' + k + ' · ' + name);
            const box = get('order'),
              card = get('table'),
              guest = window.scene.getObjectByName('Pepas · ' + name);
            const y = box.position.y - card.position.y;
            if (y > 0.111 || y < 0.045) return;
            const arm = guest.getObjectByName('armloL');
            const palm = arm.localToWorld(arm.position.clone().set(-0.05271, 0.53703, -0.03821));
            return { y, gap: palm.distanceTo(box.localToWorld(box.position.clone().set(-0.061, 0.041, 0.126))) };
          }, name);
          await shot(tag + '-pass-' + name);
          const contact = await result.jsonValue();
          console.log('contact', name, contact);
          assert.ok(contact.gap < 0.025);
          if (!index) await aim(shopPoint(2.69, -0.95), -0.38);
        }
        await page.waitForFunction((name) => {
          const get = (k) => window.scene.getObjectByName('Pepas ' + k + ' · ' + name);
          return Math.abs(get('order').position.y - get('table').position.y) < 0.000001;
        }, name);
        if (compare) {
          await aim(shopPoint(1.974, d), -0.78);
          await trayProbe(page, tag, index + 1);
        }
        await shot(tag + '-served-' + name);
      }
      assert.match(await note.innerText(), small ? /Beide bestellingen/ : /Both orders/);
      await press(small ? 'Dienst afronden (F)' : 'Finish shift (F)', 'f');
      await note.waitFor({ state: 'hidden' });
      if (compare) {
        await trayProbe(page, tag, -1);
        await shot(tag + '-clear');
      }
      if (small) continue;
      if (passing) {
        await page.keyboard.press('v');
        await syncAim();
      }
      await walk(chipShop.entry);
      await load();
      if (passing) {
        await walk(shopPoint(1.265, -0.95));
        await aim(shopPoint(2.69, -0.95), -0.39);
        await press('Serve Lou (F)', 'f');
        await page.waitForFunction(() => window.scene.getObjectByName('Pepas order · Lou')?.parent === window.scene);
        await press('Back to Naamsestraat (E)', 'e');
      } else {
        await walk(chipShop.point(0, -0.8));
        await walk(chipShop.approach);
      }
      await note.waitFor({ state: 'hidden' });
      assert.equal(
        await page.evaluate(() => window.scene.children.some((o) => /^Pepas (divided|order|table|·)/.test(o.name))),
        false,
      );
      await shot('door');
    }
  },
);
