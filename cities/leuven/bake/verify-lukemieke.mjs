import assert from 'node:assert/strict';
import { lunchDoor, lunchRoom } from '../../../shared/lukemieke.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

const at = lunchRoom.at;
await verifyWalkIn({
  name: 'Lukemieke',
  site: lunchDoor,
  room: lunchRoom,
  mesh: 'Lukemieke_Room',
  explore: 'groenten',
  enter: 'Enter Lukemieke (E)',
  exit: 'Back to Vlamingenstraat (E)',
  old: { x: 172.95, z: 544.84, yaw: -2.5952 },
  lookAt: at(0.78, -4.13),
  small: true,
  async revisit({ page, origin, button, shot, drag }) {
    await page.goto(origin + '/?roam=176.00606,549.86677,-2.5957&camera=first&pitch=0.05&light=dusk');
    await button('Back to Vlamingenstraat (E)').waitFor({ timeout: 15000 });
    const options = page.locator('.roam-options > summary');
    await options.click();
    await page.getByLabel('Language / Taal').selectOption('nl');
    await options.click();
    const exit = button('Terug naar de Vlamingenstraat (E)');
    await exit.waitFor({ timeout: 3000 });
    const b = await exit.boundingBox();
    assert.ok(b.x >= 0 && b.x + b.width <= 375);
    await shot('phone-aisle');
    await drag('touchStart', { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 });
    await drag('touchEnd');
    await button('Ga Lukemieke binnen (E)').waitFor({ timeout: 3000 });
  },
  async tour({ page, walk, look, frames, inside, lighting }) {
    await walk(lunchRoom.point(0, -2.16));
    assert.ok(await inside());
    await walk(at(0.21, -1.92));
    await look('aisle', at(0, -8), 0.05);
    await walk(at(0.1, -5.24));
    await look('tables', at(-1.63, -6.21), -0.092);
    await walk(at(0.38, -9.41));
    await look('buffet', at(1.81, -9.48), -0.2);
    await frames('Buffet');
    if (process.env.BUFFET === '1') {
      await walk(at(1.075, -9.32));
      await look('food', at(1.938, -9.3), -0.54);
      const data = await page.evaluate(async () => {
        const { r } = window.lb.e;
        const draw = r.renderBufferDirect;
        let calls = 0, triangles = 0;
        r.renderBufferDirect = function (...args) {
          if (args[4]?.name === 'Lukemieke_Room') {
            calls++;
            triangles += args[2].index.count / 3;
          }
          return draw.apply(this, args);
        };
        try {
          for (let i = 0; i < 30; i++) await new Promise(requestAnimationFrame);
          return { calls, triangles };
        } finally {
          r.renderBufferDirect = draw;
        }
      });
      console.log('Room and serving dishes over 30 frames', data);
      assert.ok(data.calls === 30 && data.triangles < 30 * 75000);
      await lighting('dusk');
      await look('beets', at(1.938, -10.16), -0.475);
      await look('squash', at(1.938, -8.88), -0.51);
      await walk(at(0.38, -9.41));
      await look('bowls', at(1.938, -9.3), -0.29);
    }
    await look('shelves', at(-1.51, -5.1), -0.14);
    await lighting('night');
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
    await walk(at(0, -5.14));
    await look('night', at(-0.4, -1.22), -0.044);
    await walk(at(0, -1.88));
    await look('door', lunchDoor, -0.131);
    await walk(at(-2.14, -1.88));
    await walk(lunchRoom.approach);
    assert.ok(!(await inside()));
    await page.keyboard.press('v');
    await walk(lunchRoom.point(0, -2.05));
    assert.ok(await inside());
    await look('third', at(1.2, -4.41), -0.22);
    await walk(lunchRoom.approach);
    assert.ok(!(await inside()));
    await page.keyboard.press('v');
  },
});
