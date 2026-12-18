import assert from 'node:assert/strict';
import { emergencyRoom as room } from '../../../shared/spoed.ts';
import { lightingWalk } from './lightingWalk.mjs';

await lightingWalk('Visitors at Spoed', async ({ page, arrive, walk, aim, look, select, shot, phone }) => {
  // The visitor walk also runs against the original reception release.
  const clipped = () => {
    const { U } = window.lb;
    return U.uPavingDoor ? Number(U.uPavingDoor.value.lengthSq() > 0) : U.uSpoedInside.value;
  };
  const at = room.at, label = 'Reception and waiting room';
  const loaded = () => !!window.scene.getObjectByName('Spoed_Rider_Visitor');
  const read = () =>
    page.evaluate(() => {
      const get = (name) => window.scene.getObjectByName('Spoed_' + name + '_Visitor');
      return {
        d: get('Rider').position.z,
        yaw: get('Rider').rotation.y,
        staff: get('StaffHead').rotation.y,
        wheel: get('LeftWheel').rotation.x,
        door: window.scene.getObjectByName('Spoed_East_Lobby').position.x,
      };
    });
  // Leave the central aisle free and watch from beside the orange seats.
  await arrive(at(2.26, -15.58), at(-0.91, -11.92), loaded, false, label);
  await select('Street lighting', 'day');
  await select('Travel motion', 'full');
  await aim(at(-0.91, -12.1), -0.205);
  await page.waitForFunction(() => window.scene.getObjectByName('Spoed_Rider_Visitor').position.z < -12.1);
  const doorway = await read();
  assert.ok(doorway.d > -13.5 && doorway.door > 1.5, JSON.stringify(doorway));
  await shot('through');
  await look('wheels', at(-0.91, -14.44), -0.29);
  await aim(at(-0.91, -18.54), -0.225);
  await page.waitForFunction(() => window.scene.getObjectByName('Spoed_Rider_Visitor').position.z < -17.96);
  await page.waitForTimeout(740);
  const desk = await read();
  assert.ok(desk.door < 0.02 && desk.wheel > doorway.wheel + 14 && Math.abs(desk.staff) < 0.1, JSON.stringify(desk));
  await shot('check-in');
  await look('reading', at(4.361, -15.636), -0.245);
  assert.equal(await page.evaluate(clipped), 1);
  await look('row', at(-4.2, -17.5), -0.13);
  await aim(at(-0.91, -17.96), -0.245);
  await page.waitForFunction(() => window.scene.getObjectByName('Spoed_Rider_Visitor').rotation.y < 1.6);
  await shot('turning');
  await page.waitForFunction(() => window.scene.getObjectByName('Spoed_Rider_Visitor').position.z > -16.8);
  await look('return', at(-0.91, -15.78), -0.294);
  await walk(at(0, -14.27));
  await walk(at(0, -10.51));
  await walk(at(0, 2.45));
  assert.equal(await page.evaluate(clipped), 0);
  await phone(at(0.83, -16.3), at(0.83, -19.35), label);
  await page.waitForFunction(loaded);
  const frozen = await read();
  await page.waitForTimeout(660);
  const second = await read();
  assert.equal(second.wheel, frozen.wheel);
  assert.equal(second.d, frozen.d);
  await shot('phone-still');
  console.log({ doorway, desk, frozen });
});
