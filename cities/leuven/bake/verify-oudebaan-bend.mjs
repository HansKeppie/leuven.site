import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import { wheelRadius } from '../../../web/src/game/longboard.ts';

await streetWalk('oudebaan-bend', async ({ page, arrive, walk, look, shot, overhead }) => {
  const ready = () => window.scene.getObjectByName('Oudebaan · 70–78')?.children.length === 7;
  const start = { x: 3981.99, z: 2053.98 },
    end = { x: 3906.5, z: 2094.45 };
  async function ride(a, b, name, small) {
    await arrive(a, b, ready, small);
    await page.keyboard.press('v');
    await page.keyboard.press('b');
    await page.waitForFunction(
      () => window.scene.getObjectByName('Leuven · electric longboard')?.getObjectByName('Wheel')?.parent.visible,
    );
    await page.evaluate((b) => {
      const board = window.scene.getObjectByName('Leuven · electric longboard');
      const wheels = board.getObjectsByProperty('name', 'Wheel');
      const log = (window.boardRun = { rows: [], distance: 100 });
      const p = board.position.clone();
      function frame() {
        log.distance = Math.hypot(board.position.x - b.x, board.position.z - b.z);
        log.rows.push(
          wheels.map((o) => {
            o.getWorldPosition(p);
            return [p.x, p.z, p.y - window.lb.e.city.height(p.x, p.z)];
          }),
        );
        if (log.distance > 1.3) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }, b);
    await page.keyboard.down('w');
    try {
      for (const d of [69, 39, 14]) {
        await page.waitForFunction((d) => window.boardRun.distance < d, d, { timeout: 18000 });
        await shot(name + '-' + d);
      }
      await page.waitForFunction(() => window.boardRun.distance <= 1.3, null, { timeout: 10000 });
    } finally {
      await page.keyboard.up('w');
    }
    const { rows } = await page.evaluate(() => window.boardRun);
    const contacts = rows.flat();
    assert.ok(rows.every((r) => r.length === 4));
    const off = contacts.filter(([x, z]) => oudebaanSurface(x, z) !== 'street');
    const gaps = contacts.map((r) => r[2] - wheelRadius);
    console.log(
      name,
      rows.length,
      'frames, wheel clearance',
      Math.min(...gaps),
      Math.max(...gaps),
      'off street',
      off.length,
    );
    assert.equal(off.length, 0, String(off[0]));
    assert.ok(gaps.every((v) => Math.abs(v) < 0.012));
  }
  await ride(start, end, 'west', false);
  await ride(end, start, 'east', true);
  const pavement = (x) => ({ x: 3950 + x, z: 2075.4 - 0.537 * x });
  await arrive(pavement(-29), pavement(-43), ready);
  await look('corner', pavement(-43), -0.04);
  await walk(pavement(-43));
  await arrive({ x: 3920, z: 2086 }, { x: 3912, z: 2075 }, ready);
  await look('76-78', { x: 3912, z: 2075 }, 0.145);
  await arrive({ x: 3958, z: 2069 }, { x: 3950, z: 2060 }, ready);
  await look('72', { x: 3950, z: 2060 }, 0.185);
  await look('71-73', { x: 3967, z: 2075 }, 0.209);
  await overhead({ x: 3950, z: 2070 }, 106);
});
