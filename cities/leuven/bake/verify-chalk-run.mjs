import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';
import { garages, garageVisit } from '../../../web/src/game/motorcycles.ts';

await lightingWalk('Chalk run at Grote Markt', async ({ page, arrive, select, shot, phone }) => {
  const index = garages.findIndex((g) => g.square === 'Grote Markt'),
    bay = garages[index];
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const button = (name) => page.getByRole('button', { name, exact: true });
  async function point(control, id = 1) {
    const b = await control.boundingBox();
    assert.ok(b && b.x >= 0 && b.y >= 0 && b.x + b.width <= 320 && b.y + b.height <= 680, JSON.stringify(b));
    return { x: b.x + b.width / 2, y: b.y + b.height / 2, id };
  }
  const tap = async (b) => {
    await touch('touchStart', await point(b));
    await touch('touchEnd');
  };
  const status = page.locator('.street-parking');
  const offer = button('Ride motorcycle (E)');
  const chalk = button('Chalk run (G)');
  const wait = async (pattern) =>
    page.waitForFunction(
      (source) => {
        const e = document.querySelector('.street-parking');
        return e && !e.hidden && new RegExp(source).test(e.textContent);
      },
      pattern,
      { timeout: 28000 },
    );
  for (const small of [false, true]) {
    const tag = small ? 'phone' : 'desktop';
    const press = async (label, key) => {
      await button(label).waitFor({ timeout: 20000 });
      return small ? tap(button(label)) : page.keyboard.press(key);
    };
    if (!small) {
      await arrive(garageVisit(index), bay);
      await page.keyboard.press('h');
      await select('Street lighting', 'day');
      await select('Travel motion', 'full');
    } else {
      await phone({ x: 95, z: 73 }, bay);
      const stick = await point(page.locator('.street-pad'));
      await touch('touchStart', stick);
      await touch('touchMove', { ...stick, y: stick.y - 29 });
      try {
        await offer.waitFor({ timeout: 4500 });
      } finally {
        await touch('touchEnd');
      }
    }
    await press('Ride motorcycle (E)', 'e');
    await page.waitForFunction(() => window.scene.getObjectByName('Taken motorcycle'), null, { timeout: 5000 });
    await button('Dismount').waitFor();
    await page.waitForTimeout(1400);
    await shot(tag + '-start');
    console.log(
      tag,
      'start',
      await status.textContent(),
      await page.evaluate(() => {
        const bike = window.scene.getObjectByName('Taken motorcycle');
        return [bike.position.toArray(), bike.rotation.y, document.querySelector('.street-parking').hidden];
      }),
    );
    await chalk.waitFor({ timeout: 20000 });
    await press('Chalk run (G)', 'g');
    await page.waitForTimeout(350);
    await shot(tag + '-marks');
    console.log(tag, await status.textContent());
    if (small) {
      const key = await button('End chalk run (G)').boundingBox();
      for (const other of [page.locator('.street-pad'), button('Brake')]) {
        const b = await other.boundingBox();
        assert.ok(
          key.x + key.width <= b.x || b.x + b.width <= key.x || key.y + key.height <= b.y || b.y + b.height <= key.y,
          JSON.stringify({ key, b }),
        );
      }
    }
    await wait('Gates 0/3');
    await page.evaluate(() => {
      const e = document.querySelector('.street-parking');
      window.chalkLog = [];
      new MutationObserver(() => {
        const state = e.hidden ? 'hidden' : e.textContent;
        if (window.chalkLog.at(-1) !== state) window.chalkLog.push(state);
      }).observe(e, { attributes: true, childList: true });
    });
    const stick = small ? await point(page.locator('.street-pad')) : null;
    if (small) {
      await touch('touchStart', stick);
      await touch('touchMove', { ...stick, y: stick.y - 30 });
    } else await page.keyboard.down('w');
    try {
      await wait('Gates 2/3');
      await shot(tag + '-ride');
      await wait('Gates 3/3.*0\\.[01234] m');
    } catch (error) {
      console.log(await page.evaluate(() => window.chalkLog.slice(-16)));
      await shot(tag + '-failure');
      throw error;
    } finally {
      if (small) await touch('touchEnd');
      else await page.keyboard.up('w');
    }
    if (small) await tap(button('Brake'));
    else await page.keyboard.press('Space');
    await wait('/60');
    const score = await status.textContent();
    assert.match(score, /Gates [1-6]\d\/60 · Stop [1-4]\d\/40/);
    console.log(tag, 'result', score);
    await shot(tag + '-score');
    await press('Return run (G)', 'g');
    await wait('Turn towards');
    await shot(tag + '-return');
    if (!small) {
      // Steer on the spot, allowing for the short steering decay after key-up.
      await page.keyboard.down('a');
      try {
        await page.waitForFunction(
          () => {
            const bike = window.scene.getObjectByName('Taken motorcycle');
            return Math.abs(Math.atan2(Math.sin(bike.rotation.y + 0.175), Math.cos(bike.rotation.y + 0.175))) < 0.081;
          },
          null,
          { timeout: 11000 },
        );
      } finally {
        await page.keyboard.up('a');
      }
      await wait('Gates 0/3');
      await page.waitForTimeout(360);
      await shot('desktop-facing-back');
      await page.keyboard.down('w');
      try {
        await wait('Gates 3/3.*0\\.[01234] m');
      } finally {
        await page.keyboard.up('w');
        await page.keyboard.press('Space');
      }
      await wait('/60');
      console.log('back', await status.textContent());
      await shot('desktop-back');
    }
    await press('Dismount', 'c');
    await page.waitForFunction(() => !window.scene.getObjectByName('Grote Markt · chalk gates'));
    await shot(tag + '-clear');
  }
});
