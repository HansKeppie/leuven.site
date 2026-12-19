import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';

// Board the same car in both runs. Keep the saved link and postcard
// checks from lightingWalk, then give each exercise a seated driver.
export async function stationDriver(name, check, sizes = [false, true], { init, firstPerson = false, beforeBoard } = {}) {
  await lightingWalk(name, async ({ page, arrive, phone, select, shot }) => {
    if (init) await page.addInitScript(init);
    const origin = { x: 965.075, z: -152.113 },
      toward = { x: origin.x + Math.sin(1.151), z: origin.z - Math.cos(1.151) };
    const button = (name) => page.getByRole('button', { name, exact: true });
    for (const small of sizes) {
      if (small) await phone(origin, toward);
      else {
        await arrive(origin, toward);
        await page.keyboard.press('h');
      }
      const cdp = small && (await page.context().newCDPSession(page));
      const tap = async (name) => {
        const b = await button(name).boundingBox();
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2, id: 2 }],
        });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      };
      await select('Resolution', small ? 'mini' : 'high');
      await select('Street lighting', 'day');
      await select('Weather', 'clear');
      await select('Travel motion', small ? 'reduced' : 'full');
      if (await button('Third person').isVisible()) await button('Third person').click();
      await page.waitForTimeout(950);
      await page.keyboard.down('w');
      try {
        await page.waitForFunction(
          () => {
            const car = window.scene.getObjectByName('Station estate');
            const player = window.scene.getObjectByName('Local player');
            return car && player && car.worldToLocal(player.position.clone()).x > -1.23;
          },
          null,
          { timeout: 4500 },
        );
      } finally {
        await page.keyboard.up('w');
      }
      await button('Drive car (E)').waitFor({ timeout: 8000 });
      if (beforeBoard) await beforeBoard({ page, shot, button, small, tap });
      if (firstPerson) await button('First person').click();
      if (small) await tap('Drive car (E)');
      else await page.keyboard.press('e');
      await page.locator('.street-head span:text("Driving")').waitFor({ timeout: 26000 });
      if (await button('First person').isVisible()) await button('First person').click();
      await page.waitForTimeout(500);

      await check({ page, select, shot, button, small, tap, cdp });
    }
  });
}

export async function parkingControls({ page, small, tap, cdp }) {
  const pad = small && (await page.locator('.street-pad').boundingBox());
  const stick = (type, amount) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints:
        type === 'touchEnd' ? [] : [{ x: pad.x + pad.width / 2, y: pad.y + pad.height / 2 - amount * 22, id: 1 }],
    });
  async function move(dir, observe) {
    const key = dir === 1 ? 'w' : 's';
    if (small) {
      await stick('touchStart', 0);
      await stick('touchMove', dir);
    } else await page.keyboard.down(key);
    try {
      return await observe();
    } finally {
      if (small) {
        await stick('touchEnd', 0);
        await tap('Brake');
      } else {
        await page.keyboard.up(key);
        await page.keyboard.press('Space');
      }
      await page.waitForSelector('.street-head span:text("Driving · 0 km/h")', { timeout: 4500 });
      assert.ok(
        await page.evaluate(
          () => !window.lb.U.uReverseLeft.value.w && !window.scene.getObjectByName('Reversing lights'),
        ),
      );
    }
  }
  return move;
}
