import assert from 'node:assert/strict';
import { emergencyRoom as room } from '../../../shared/spoed.ts';
import { lightingWalk } from './lightingWalk.mjs';

await lightingWalk('Ambulance transfer at Spoed', async ({ page, arrive, aim, walk, shot, phone, select }) => {
  const label = 'Covered drop-off on level 00';
  const at = room.at;
  const ready = () => !!window.scene.getObjectByName('Spoed_Unit2_Fleet');
  const van = () => window.scene.getObjectByName('Spoed_Transfer_Visitor')?.parent.visible;
  const read = () =>
    page.evaluate(() => {
      const get = (name) => window.scene.getObjectByName('Spoed_' + name + '_Visitor');
      return {
        u: get('Transfer').position.x,
        d: get('Transfer').position.z,
        doors: get('HingeL').rotation.y,
        cot: get('Cot').position.z,
        handle: get('Lead').position.z,
        slide: window.scene.getObjectByName('Spoed_East_Lobby').position.x,
      };
    });
  const start = at(-1.37, -8.73);
  await arrive(start, at(0.15, 0), ready, false, label);
  await select('Street lighting', 'day');
  await select('Travel motion', 'full');
  await page.waitForFunction(van);
  await aim(at(0.33, -0.18), -0.035);
  await page.waitForFunction(() => window.scene.getObjectByName('Spoed_Transfer_Visitor').position.z < 0.5);
  await shot('reverse');
  await aim(at(2.26, -5.24), -0.11);
  await page.waitForFunction(() => window.scene.getObjectByName('Spoed_Transfer_Visitor').position.z < -5.3);
  const parked = await read();
  assert.ok(parked.u > 2 && parked.doors === 0 && parked.slide < 0.02, JSON.stringify(parked));
  await shot('parked');
  await aim(at(3.12, -8.6), -0.141);
  await page.waitForFunction(() => window.scene.getObjectByName('Spoed_HingeR_Visitor').rotation.y < -1.86);
  await shot('open');
  await page.waitForFunction(() => window.scene.getObjectByName('Spoed_Cot_Visitor').position.z < -9.9);
  await shot('unload');
  await aim(at(2.35, -10.51), -0.205);
  await page.waitForFunction(() => window.scene.getObjectByName('Spoed_Cot_Visitor').rotation.y > 1.45);
  await shot('turn');
  await aim(at(0.71, -12.84), -0.204);
  await page.waitForFunction(() => window.scene.getObjectByName('Spoed_Cot_Visitor').position.z < -12.4);
  const crossing = await read();
  assert.ok(crossing.slide > 1.52 && crossing.doors > 1.86, JSON.stringify(crossing));
  await shot('into-hall');
  await page.waitForFunction(() => window.scene.getObjectByName('Spoed_Cot_Visitor').position.z < -15.24);
  await shot('hall');
  await select('Street lighting', 'night');
  await page.waitForFunction(() => window.scene.getObjectByName('Spoed_Cot_Visitor').position.z > -12.31);
  assert.ok((await read()).slide > 1.52);
  await shot('return');
  await aim(at(3.14, -8.46), -0.12);
  await page.waitForFunction(() => window.scene.getObjectByName('Spoed_Cot_Visitor').position.z > -9.76);
  await shot('reload');
  await page.waitForFunction(() => window.scene.getObjectByName('Spoed_Transfer_Visitor').position.z > -4.31);
  const leaving = await read();
  assert.equal(leaving.doors, 0);
  await aim(at(0, 0.1), -0.04);
  await shot('depart');
  await walk(at(0, -10.84));
  await walk(room.entry);
  await phone(at(-1.16, -9.45), at(-1.14, -11.72), label);
  assert.equal(await page.evaluate(van), false);
  await select('Travel motion', 'full');
  await page.waitForFunction(van);
  await aim(at(2.19, -5.22), -0.085);
  await page.waitForFunction(() => window.scene.getObjectByName('Spoed_Transfer_Visitor').position.z < -5.26);
  await shot('mini');
  console.log({ parked, crossing, leaving });
});
