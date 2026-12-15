import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { route } from './philipsRoute.mjs';
import { philipsAsphalt } from './philipsAsphalt.mjs';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import { wheelRadius } from '../../../web/src/game/longboard.ts';

await streetWalk('philips-board', async ({ page, arrive, aim, shot, position }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const way = [
    0,
    12,
    24,
    36,
    51,
    100,
    168,
    242,
    306,
    321,
    344,
    364,
    373,
    382,
    431,
    455,
    481,
    517,
    530,
    538,
    547,
    559,
    573,
    581,
    588,
    595,
    616,
    665,
    724,
    778,
    790,
    797,
    route.length,
  ].map((d) => route.at(d, 1.43, 1));
  await arrive(way[0], way[1], () => window.scene.getObjectByName('Hoegaardsestraat · Philipslaan'));
  await page.keyboard.press('v');
  await page.keyboard.press('b');
  await page.waitForFunction(
    () => window.scene.getObjectByName('Leuven · electric longboard')?.getObjectByName('Wheel')?.parent.visible,
  );
  await page.evaluate(() => {
    const board = window.scene.getObjectByName('Leuven · electric longboard');
    const wheels = board.getObjectsByProperty('name', 'Wheel');
    const p = board.position.clone();
    const log = (window.boardRun = { rows: [], done: false });
    function frame() {
      log.rows.push(
        wheels.map((o) => {
          o.getWorldPosition(p);
          return [p.x, p.z, p.y];
        }),
      );
      if (!log.done) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
  await page.keyboard.down('w');
  try {
    for (let i = 1; i < way.length; i++) {
      if (i > 1) await aim(way[i], -0.08);
      const mark = way[i],
        last = i === way.length - 1;
      await page.waitForFunction(
        ({ mark, last }) => {
          const p = window.lb.U.uTorch.value;
          return Math.hypot(p.x - mark.x, p.z - mark.z) < (last ? 1.3 : 1.75);
        },
        { mark, last },
        { timeout: 13000 },
      );
      if ([5, 12, 19, 24, 30].includes(i)) await shot('board-' + i);
    }
  } catch (e) {
    console.log('Stopped near', await position());
    await shot('blocked');
    throw e;
  } finally {
    await page.keyboard.up('w');
  }
  const rows = await page.evaluate(() => {
    window.boardRun.done = true;
    return window.boardRun.rows;
  });
  await shot('finish');
  const asphalt = philipsAsphalt();
  let gap = 0,
    off = 0;
  for (const row of rows) {
    assert.equal(row.length, 4);
    for (const [x, z, y] of row) {
      if (oudebaanSurface(x, z) !== 'street') {
        if (!off) console.log('left street at', x, z);
        off++;
      }
      const road = asphalt.elevation(x, z);
      assert.ok(Number.isFinite(road), [x, z]);
      gap = Math.max(gap, Math.abs(y - road - wheelRadius));
    }
  }
  console.log(rows.length, 'frames, worst wheel gap in mm', gap * 1000, 'off street', off);
  assert.equal(off, 0);
  assert.ok(gap < 0.012);
});
