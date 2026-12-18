import assert from 'node:assert/strict';
import { emergencyRoom as room, spoed } from '../../../shared/spoed.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

await verifyWalkIn({
  name: 'Spoed UZ Leuven',
  site: spoed,
  room,
  mesh: 'Spoed_Room',
  explore: 'gasthuisberg',
  enter: 'Enter Spoed (E)',
  exit: 'Back to Herestraat (E)',
  old: { x: -2047, z: 380, yaw: 0.45595 },
  lookAt: room.at(0, -12.56),
  touchDepth: 4.7,
  async tour({ page, walk, look, position, inside, lighting, shot }) {
    await walk(room.at(0, -5.7));
    assert.ok(await inside());
    await look('lane', room.at(0, -12.56), 0.03);
    await walk(room.at(0, -10.65));
    await look('desk', room.at(0, -12.55), 0.09);
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await lighting('night');
    await page.waitForFunction(() => window.lb.U.uShower.value > 0.85);
    await look('rain', room.at(0, 4.2), 0.04);
    await walk(room.approach);
    assert.ok(!(await inside()));
    await look('night', spoed, 0.203);
    await lighting('day');
    await page.getByLabel('Weather', { exact: true }).selectOption('clear', { force: true });
    await page.waitForFunction(() => window.lb.U.uShower.value < 0.05);
    await walk(room.at(-8.12, 5.63));
    await look('west', spoed, 0.219);
    await walk(room.at(6.7, 6.1));
    await look('east', spoed, 0.248);
    await walk(room.approach);
    const p = room.local(await position());
    assert.ok(Math.abs(p.u) < 0.45);
    await shot('return');
  },
});
