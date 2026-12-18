import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';

// Measure the camera in the moving cabin. Read the actual skinned palms
// against the rotating steering rim, including full lock and reversing.
function watchDriver() {
  const { post } = window.lb.e,
    draw = post.render;
  const car = window.scene.getObjectByName('Station estate');
  const body = car.getObjectByName('Car 2'),
    rim = body.getObjectByName('Steering rim');
  const driver = window.scene.getObjectByName('Local player'),
    hands = driver.getObjectByName('Hands'),
    head = driver.getObjectByName('head');
  const vector = () => car.position.clone().set(0, 0, 0);
  const rows = (window.cabin = []);
  post.render = function (scene, cam, ...args) {
    const value = draw.call(this, scene, cam, ...args);
    const eye = body.worldToLocal(cam.position.clone()),
      direction = cam.getWorldDirection(vector());
    const ray = body.worldToLocal(direction.clone().add(cam.position)).sub(eye);
    const palms = [];
    if (rows.length % 10 === 0) {
      const left = rim.localToWorld(vector().set(-0.174, 0, 0)),
        right = rim.localToWorld(vector().set(0.174, 0, 0));
      const sums = [vector(), vector()],
        counts = [0, 0];
      for (let i = 0; i < hands.geometry.attributes.position.count; i++) {
        const point = hands.localToWorld(hands.getVertexPosition(i, vector()));
        const side = point.distanceTo(left) < point.distanceTo(right) ? 0 : 1;
        counts[side]++;
        sums[side].add(point);
      }
      for (const i of [0, 1]) palms.push(sums[i].divideScalar(counts[i]).distanceTo(i ? right : left));
    }
    rows.push({
      x: car.position.x,
      z: car.position.z,
      yaw: car.rotation.y,
      view: direction.y,
      height: eye.y,
      dash: eye.y + (ray.y * (0.82 - eye.x)) / ray.x,
      actual: cam.position.y,
      raw: head.getWorldPosition(vector()).y + 0.073,
      palms,
    });
    return value;
  };
  window.endCabin = () => {
    post.render = draw;
    return rows;
  };
}
await lightingWalk('Station driver view', async ({ page, arrive, phone, select, shot }) => {
  const origin = { x: 965.075, z: -152.113 },
    toward = { x: origin.x + Math.sin(1.151), z: origin.z - Math.cos(1.151) };
  const button = (name) => page.getByRole('button', { name, exact: true });
  for (const small of [false, true]) {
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
    if (small) await tap('Drive car (E)');
    else await page.keyboard.press('e');
    await page.locator('.street-head span:text("Driving")').waitFor({ timeout: 26000 });
    if (await button('First person').isVisible()) await button('First person').click();
    await page.waitForTimeout(500);
    await shot(small ? 'mini-seat' : 'seat');
    await page.evaluate(watchDriver);
    const stop = async () => {
      if (small) await tap('Brake');
      else await page.keyboard.press('Space');
      await page.waitForSelector('.street-head span:text("Driving · 0 km/h")', { timeout: 8500 });
    };
    await page.keyboard.down('w');
    await page.keyboard.down('a');
    try {
      await page.waitForFunction(() => window.cabin.at(-1)?.yaw > 1.17, null, { timeout: 8000 });
    } finally {
      await page.keyboard.up('a');
      await page.keyboard.up('w');
    }
    await stop();
    const turn = await page.evaluate(() => window.cabin.at(-1));
    await page.keyboard.down('s');
    try {
      await page.waitForFunction(
        ({ x, z }) => {
          const p = window.cabin.at(-1);
          return Math.hypot(p.x - x, p.z - z) > 0.86;
        },
        turn,
        { timeout: 8000 },
      );
    } finally {
      await page.keyboard.up('s');
    }
    await stop();
    await page.waitForTimeout(1070);
    const rows = await page.evaluate(() => window.endCabin());
    const peak = Math.max(...rows.map((p) => Math.abs(p.actual - p.raw)));
    const shift = Math.max(...rows.map((p) => Math.abs(p.view - rows[0].view)));
    const hand = Math.max(...rows.flatMap((p) => p.palms));
    const dash = Math.min(...rows.map((p) => p.dash));
    const travel = (k) => rows.slice(1).reduce((sum, p, i) => sum + (p[k] - rows[i][k]) ** 2, 0);
    console.log({ small, peak, shift, hand, dash, travel: travel('actual') / travel('raw') });
    assert.ok(shift < 0.0001 && dash > 1.12 && rows.every((p) => p.height > 1.3 && p.height < 1.56));
    assert.ok(hand < 0.01);
    assert.ok(Math.abs(rows.at(-1).actual - rows.at(-1).raw) < 0.001);
    if (small) assert.ok(peak > 0.001 && peak <= 0.04501 && travel('actual') < travel('raw'));
    else assert.ok(peak < 0.0001);
    await shot(small ? 'mini-parked' : 'parked');
  }
});
