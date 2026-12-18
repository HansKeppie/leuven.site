import assert from 'node:assert/strict';
import { emergencyRoom as room, spoed } from '../../../shared/spoed.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

await verifyWalkIn({
  name: 'Spoed UZ Leuven',
  site: spoed,
  room,
  mesh: 'Spoed_Lobby',
  explore: 'gasthuisberg',
  enter: 'Enter Spoed (E)',
  exit: 'Back to Herestraat (E)',
  old: { x: -2047, z: 380, yaw: 0.45595 },
  lookAt: room.at(0, -19.34),
  touchDepth: 14.76,
  small: true,
  async revisit({ page, origin, button, shot, drag }) {
    await page.goto(origin + '/?roam=-2053.07506,360.17831,0.45595&camera=first&pitch=-0.16&light=dusk&torch=off');
    await button('Back to Herestraat (E)').waitFor({ timeout: 15000 });
    const options = page.locator('.roam-options > summary');
    await options.click();
    await page.getByLabel('Language / Taal').selectOption('nl');
    await options.click();
    const exit = button('Terug naar de Herestraat (E)');
    await exit.waitFor({ timeout: 3000 });
    const b = await exit.boundingBox();
    assert.ok(b.x >= 0 && b.x + b.width <= 375);
    await shot('phone-desk');
    await drag('touchStart', { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 });
    await drag('touchEnd');
    await button('Ga Spoed binnen (E)').waitFor({ timeout: 3500 });
  },
  async tour({ page, walk, look, frames, inside, lighting }) {
    const right = () => window.scene.getObjectByName('Spoed_East_Lobby').position.x;
    assert.equal(await page.evaluate(right), 0);
    await walk(room.at(0, -8.13));
    await look('glass', room.at(0, -12.56), 0.02);
    await walk(room.at(0, -11.81));
    assert.ok((await page.evaluate(right)) > 1.48);
    await walk(room.entry);
    await look('lobby', room.at(0, -19.5), -0.11);
    await frames('Reception');
    await walk(room.at(-0.73, -17.78));
    await look('staff', room.at(-0.84, -20), -0.22);
    await look('seats', room.at(4.361, -16.31), -0.26);
    await page.waitForFunction(() => window.scene.getObjectByName('Spoed_East_Lobby').position.x === 0, null, {
      timeout: 3500,
    });
    await walk(room.at(-1.61, -16.39));
    await walk(room.at(-6.19, -16.39));
    await look('children', room.at(-8, -15.31), -0.32);
    await look('waiting', room.at(-4.51, -18.54), -0.19);
    await walk(room.at(0, -16.39));
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await lighting('night');
    await page.waitForFunction(() => window.lb.U.uShower.value > 0.85);
    await look('night', room.at(0, -19.51), -0.077);
    await look('exit', room.at(0, -12.59), 0.046);
    await walk(room.at(0, -12.71));
    assert.ok((await page.evaluate(right)) > 1.48);
    await walk(room.at(0, -5.27));
    await look('back', room.approach, 0);
    await walk(room.approach);
    assert.ok(!(await inside()));
  },
});
