import assert from 'node:assert/strict';
import { stairTour } from './verifySteps.mjs';
import { domusDoor, taproom } from '../../../shared/domus.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

await verifyWalkIn({
  name: 'Domus',
  site: domusDoor,
  room: taproom,
  mesh: 'Domus_Room',
  explore: 'taproom',
  enter: 'Enter Domus (E)',
  exit: 'Back to Tiensestraat (E)',
  old: { x: 98.79, z: 224.39, yaw: -0.6595 },
  lookAt: taproom.at(0.38, -10.71),
  small: true,
  async tour(controls) {
    await stairTour(domusDoor, taproom, 'Domus_Room', [0.551, 0.893], [0.298, 0.149])(controls);
    const { walk, inside, shot, aim, page } = controls;
    await page.keyboard.press('v');
    await walk(taproom.point(0, 1.35));
    for (const u of [-1.76, 1.63]) {
      await walk(taproom.point(u, 1.59));
      assert.ok(!(await inside()));
      await aim(domusDoor);
      await shot(u < 0 ? 'left' : 'right');
    }
    await walk(taproom.point(-0.2, 1.5));
    await walk(taproom.entry);
    assert.ok(await inside());
    await walk(taproom.approach);
    await page.keyboard.press('v');
  },
});
