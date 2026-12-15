import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { delvaux, delvauxCut, delvauxSide, frontPoint } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(delvaux, u, d);
const side = (u, d) => frontPoint(delvauxSide, u, d);
const corner = (u, d) => frontPoint(delvauxCut, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
await streetWalk('w326', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Paul Delvauxwijk · Nachtwinkel')
    : () => window.scene?.getObjectByName('Delvaux_Shutters');
  const door = corner(0, -0.07);
  await arrive(side(-10.535, 1.91), door, ready, small);
  const lighting = page.getByLabel('Street lighting');
  await lighting.selectOption('live', { force: true });
  await page.waitForFunction(() => window.lb.U.uHour.value === 12.5);

  await look('south', side(-1.152, -0.015), 0.194);
  await walk(side(-5.655, 1.794));
  await look('wall', side(0.469, -0.11), 0.223);
  await walk(side(-4.406, 4.637));
  await walk(side(-0.818, 6.398));
  await look('donker', side(0.110, 0), 0.319);
  await look('roof', side(0.092, 0), 0.723);
  await walk(side(0.06, 1.857));
  await look('cooler', side(-0.103, 0), 0.206);
  await walk(side(1.954, 1.514));
  await look('shutter', side(1.09, 0), -0.068);
  await walk(corner(-0.224, 2.163));
  await look('closed', door, -0.094);
  await look('lamp', door, 0.682);
  await walk(corner(0.153, 4.638));
  await look('corner', door, 0.186);
  await look('high', door, 0.892);
  await walk(front(-3.64, 3.739));
  await look('plate', front(-1.671, 0), 0.331);
  await walk(front(0.373, 3.885));
  await look('lane', front(0.042, 0), 0.169);
  await look('upper', front(0.036, 0), 0.831);
  await walk(front(delvaux.lobby, 2.148));
  await look('lobby', front(1.736, -0.107), -0.099);
  await walk(front(6.854, 2.402));
  await look('west', front(0.788, 0), 0.294);
  await walk(front(12.534, 2.447));
  await look('hill', front(2.273, 0), 0.151);
  await walk(front(-0.134, 2.664));

  if (!baseline) {
    for (const n of ['Delvaux_Shutters', 'Delvaux_Door', 'Delvaux_Led'])
      assert.equal(await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length, n), 1);
    assert.equal(
      await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Paul Delvauxwijk · Nachtwinkel').length),
      0,
    );
    // Cross both simulated trading boundaries in both directions without
    // changing the player's position or reloading the city.
    const original = await page.evaluate(() => window.scene.getObjectByName('Delvaux').uuid);
    const check = async (stamp, hour, open) => {
      await page.clock.setFixedTime(new Date('2026-07-' + stamp + ':00Z'));
      await page.waitForFunction(
        ([hour, open]) =>
          Math.abs(window.lb.U.uHour.value - hour) < 0.001 &&
          window.scene.getObjectByName('Delvaux_Shutters').visible === !open &&
          window.scene.getObjectByName('Delvaux_Led').visible === open,
        [hour, open],
      );
      assert.equal(await page.evaluate(() => window.scene.getObjectByName('Delvaux').uuid), original);
    };
    await check('12T15:59', 18 - 1 / 60, false);
    await check('12T16:00', 18, true);
    await check('12T15:59', 18 - 1 / 60, false);
    await check('12T16:00', 18, true);
    await check('12T23:29', 1.5 - 1 / 60, true);
    await check('12T23:30', 1.5, false);
    await check('12T23:29', 1.5 - 1 / 60, true);
    await check('12T23:30', 1.5, false);
    await check('16T23:30', 1.5, true);
    await check('16T23:59', 2 - 1 / 60, true);
    await check('17T00:00', 2, false);
    await check('16T23:59', 2 - 1 / 60, true);
    await check('17T00:00', 2, false);
  }
  await lighting.selectOption('night', { force: true });
  await page.waitForFunction(() => window.lb.U.uLamps.value > 0.94);
  if (await page.evaluate(() => window.lb.U.uTorch.value.w > 0)) await page.keyboard.press('t');
  await page.waitForFunction(() => window.lb.U.uTorch.value.w === 0);
  await look('evening', front(-1.144, -0.019), 0.072);
  await walk(corner(0.167, 3.591));
  await look('night', door, 0.121);
  await walk(corner(0.017, 1.779));
  await look('door', door, -0.071);
  await walk(side(0.293, 1.594));
  await look('lights', side(1.224, 0), 0.096);
  await walk(side(-3.894, 1.662));
  await look('return', side(-0.262, 0), 0.103);
  await walk(side(-10.622, 1.865));
  await lighting.selectOption('day', { force: true });
  await overhead(front(-1.671, -2.569), 52.13, delvaux.yaw);
});
