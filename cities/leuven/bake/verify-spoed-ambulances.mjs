import assert from 'node:assert/strict';
import { emergencyRoom as room, spoed } from '../../../shared/spoed.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

await verifyWalkIn({
  name: 'Spoed UZ Leuven',
  site: spoed,
  room,
  mesh: 'Spoed_Unit2_Fleet',
  explore: 'gasthuisberg',
  enter: 'Enter Spoed (E)',
  exit: 'Back to Herestraat (E)',
  old: { x: -2047, z: 380, yaw: 0.45595 },
  lookAt: room.at(-5.3, -7.3),
  touchDepth: 5.7,
  async tour({ page, walk, inside, lighting, look, frames }) {
    await walk(room.at(-0.34, -3.69));
    await look('arrival', room.at(-6, -6.14), -0.13);
    const units = () => window.scene.getObjectsByProperty('name', 'Spoed_Unit1_Fleet').length;
    assert.equal(await page.evaluate(units), 1);
    await walk(room.at(-4.83, -3.72));
    await look('cab', room.at(-7.93, -5.51), -0.075);
    await look('doors', room.at(-5.26, -5.12), -0.19);
    await walk(room.at(0.25, -3.7));
    await walk(room.at(0.24, -5.56));
    await look('side', room.at(-5.22, -6.79), -0.14);
    await frames('Ambulance bay');
    await walk(room.at(-0.38, -10.65));
    await look('cot', room.at(-3.51, -9.41), -0.245);
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await lighting('night');
    await page.waitForFunction(() => window.lb.U.uShower.value > 0.85);
    await look('night', room.at(-5.27, -7.41), -0.105);
    await walk(room.entry);
    await look('check-in', room.at(0, -19.47), -0.11);
    await walk(room.at(0, -11.46));
    await walk(room.at(-5.87, -11.5));
    await look('reverse', room.at(-7.93, -10.18), -0.15);
    await walk(room.at(0, -11.5));
    await walk(room.approach);
    assert.ok(!(await inside()));
  },
});
