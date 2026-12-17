import assert from 'node:assert/strict';
import { werf } from '../../../shared/fittedFronts.ts';
import { deWerf } from '../../../shared/werf.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

const at = deWerf.point;
const before = process.env.BASELINE === '1';
await verifyWalkIn({
  name: 'De Werf',
  small: true,
  site: werf,
  room: deWerf,
  mesh: 'Werf_Room',
  explore: 'knabbel',
  enter: 'Enter De Werf (E)',
  exit: 'Back to Hogeschoolplein (E)',
  old: { x: 98.79, z: 224.39, yaw: -0.6595 },
  lookAt: at(-1.38, -1.31),
  async tour({ page, walk, aim, shot, lighting, inside }) {
    await walk(at(0, -1.85));
    assert.equal(await page.evaluate(() => window.lb.e.tier), 'mini');
    assert.ok(await inside());
    await page.evaluate(() => {
      const room = window.scene.getObjectByName('Werf_Room'),
        before = room.onBeforeRender;
      window.roomCounts = new Map();
      room.onBeforeRender = function (...args) {
        before.apply(this, args);
        const t = window.lb.e.time;
        window.roomCounts.set(t, (window.roomCounts.get(t) ?? 0) + 1);
      };
    });
    for (const light of ['day', 'dusk']) {
      await lighting(light);
      await aim(at(-1.63, -1.42), -0.74);
      await page.waitForTimeout(1400);
      await shot(light + '-chairs');
      await aim(at(-0.32, -4.65), -0.49);
      await page.waitForTimeout(490);
      await shot(light + '-counter');
    }
    const report = await page.evaluate(() => {
      const room = window.scene.getObjectByName('Werf_Room');
      const shader = window.lb.e.r.properties.get(room.material).uniforms;
      const map = shader?.uCafeContact?.value;
      return {
        frames: window.roomCounts.size,
        max: Math.max(...window.roomCounts.values()),
        size: [map?.image?.width, map?.image?.height],
      };
    });
    console.log('Room draws', report);
    if (!before) {
      assert.deepEqual(report.size, [768, 384]);
      assert.equal(report.max, 1);
    }
    await walk(deWerf.approach);
    assert.ok(!(await inside()));
  },
});
