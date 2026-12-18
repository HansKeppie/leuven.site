import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';

await lightingWalk('Station car suspension', async ({ page, arrive, phone, select, shot }) => {
  const origin = { x: 965.075, z: -152.113 };
  const toward = { x: origin.x + Math.sin(1.151), z: origin.z - Math.cos(1.151) };
  const button = (name) => page.getByRole('button', { name, exact: true });
  for (const small of [false, true]) {
    if (small) await phone(origin, toward);
    else {
      await arrive(origin, toward);
      await page.keyboard.press('h');
    }
    await select('Street lighting', 'day');
    await select('Weather', 'clear');
    await select('Travel motion', small ? 'reduced' : 'full');
    if (await button('Third person').isVisible()) await button('Third person').click();
    await page.waitForTimeout(1200);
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
    await shot(small ? 'phone-door' : 'door');
    if (small) await button('Drive car (E)').click();
    else await page.keyboard.press('e');
    await page.locator('.street-head span:text("Driving")').waitFor({ timeout: 26000 });
    if (await button('Third person').isVisible()) await button('Third person').click();
    await page.waitForTimeout(330);
    await page.evaluate(() => {
      const post = window.lb.e.post,
        render = post.render;
      const car = window.scene.getObjectByName('Station estate'),
        body = car.getObjectByName('Car 2');
      const head = window.scene.getObjectByName('Local player').getObjectByName('head');
      window.seat = [];
      post.render = function (scene, camera, ...args) {
        const h = head.getWorldPosition(car.position.clone());
        window.seat.push({
          pitch: body.rotation.z,
          roll: body.rotation.x,
          travel: body.position.y,
          angle: car.rotation.y,
          view: camera.getWorldDirection(h.clone()).y,
          head: body.worldToLocal(h).y,
        });
        return render.call(this, scene, camera, ...args);
      };
    });
    await page.keyboard.down('w');
    await page.keyboard.down('a');
    try {
      await page.waitForFunction(() => window.seat.at(-1)?.angle > 1.17, null, { timeout: 8000 });
    } finally {
      await page.keyboard.up('a');
      await page.keyboard.up('w');
    }
    if (small) await button('Brake').click();
    else await page.keyboard.press('Space');
    await page.waitForSelector('.street-head span:text("Driving · 0 km/h")', { timeout: 8500 });
    await page.waitForTimeout(1400);
    const rows = await page.evaluate(() => window.seat);
    const spread = (key) => Math.max(...rows.map((p) => p[key])) - Math.min(...rows.map((p) => p[key]));
    const stopped = rows.at(-1);
    console.log({
      small,
      frames: rows.length,
      pitch: spread('pitch'),
      roll: spread('roll'),
      head: spread('head'),
      view: spread('view'),
      travel: spread('travel'),
      stopped,
    });
    assert.ok(spread('pitch') > 0.009 && spread('roll') > 0.002);
    assert.ok(spread('head') < 0.04 && Math.abs(stopped.travel) < 0.001);
    assert.ok(spread('travel') > 0.00005);
    if (small) assert.ok(spread('view') < 0.001);
    else assert.ok(spread('view') > 0.004);
    await shot(small ? 'phone-stop' : 'stop');
  }
});
