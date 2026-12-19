import assert from 'node:assert/strict';
import { parkingControls, stationDriver } from './stationDriver.mjs';

function pose() {
  const { scene, cam } = window;
  const root = scene.getObjectByName('Station estate');
  const direction = cam.getWorldDirection(cam.position.clone());
  direction.transformDirection(root.matrixWorld.clone().invert());
  return {
    x: direction.x,
    z: direction.z,
    y: direction.y,
    at: root.position.toArray(),
    angle: root.getObjectByName('Front left').rotation.y,
    rim: root.getObjectByName('Steering rim').quaternion.toArray(),
    brake: document.querySelector('.roam-jump').classList.contains('braking'),
  };
}
await stationDriver('Glance through the side window', async ({ page, select, shot, small, cdp, button }) => {
  await select('Weather', 'rain');
  await page.waitForFunction(() => window.lb.U.uShower.value > 0.88);
  const here = () => page.evaluate(pose);
  const initial = await here();
  assert.ok(initial.x > 0.95);
  if (!small) {
    for (const [key, name] of [
      ['1', 'left'],
      ['2', 'dash'],
      ['3', 'right'],
    ]) {
      await page.keyboard.down(key);
      await page.waitForTimeout(540);
      const car = await here();
      console.log(name, car.x, car.y, car.z);
      assert.ok(key === '1' ? car.z < -0.9 : key === '3' ? car.z > 0.9 : car.y < -0.7);
      assert.deepEqual(car.at, initial.at);
      assert.deepEqual(car.rim, initial.rim);
      await shot(name);
      await page.keyboard.up(key);
      await page.waitForTimeout(810);
      assert.ok((await here()).x > 0.95);
    }
    await page.mouse.move(640, 360);
    await page.mouse.down();
    await page.mouse.move(300, 360, { steps: 8 });
    await page.waitForTimeout(380);
    assert.ok((await here()).z < -0.9);
    await page.mouse.up();
    await page.waitForTimeout(850);
  } else {
    const b = await button('Brake').boundingBox();
    const drag = { id: 5, x: 289, y: 315 },
      brake = { id: 6, x: b.x + b.width / 2, y: b.y + b.height / 2 };
    const press = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    await press('touchStart', drag);
    drag.x = 16;
    await press('touchMove', drag);
    await press('touchStart', drag, brake);
    await page.waitForTimeout(430);
    const car = await here();
    console.log('touch', car.z, car.angle, car.brake);
    assert.ok(car.z < -0.8 && car.brake);
    assert.deepEqual(car.at, initial.at);
    assert.equal(car.angle, initial.angle);
    await shot('phone-left');
    await press('touchCancel');
    await page.waitForTimeout(100);
  }
  const aligned = await here();
  assert.ok(aligned.x > 0.95 && !aligned.brake);
  if (!small) {
    // Look out of the side window while leaving the bay. Even with
    // the camera turned, the front tyre must follow the straight run.
    const move = await parkingControls({ page, small, cdp });
    await page.keyboard.down('1');
    try {
      await move(1, async () => {
        await page.waitForFunction(() => window.scene.getObjectByName('Station estate').position.x > 969.45, null, {
          timeout: 5000,
        });
        const moving = await here();
        const drift =
          (moving.at[0] - initial.at[0]) * Math.sin(0.42) + (moving.at[2] - initial.at[2]) * Math.cos(0.42);
        console.log('moving', moving.z, moving.angle, drift);
        assert.ok(moving.z < -0.9 && Math.abs(moving.angle) < 0.001 && Math.abs(drift) < 0.001);
      });
    } finally {
      await page.keyboard.up('1');
    }
  }
});
