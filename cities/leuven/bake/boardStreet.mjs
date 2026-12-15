import assert from 'node:assert/strict';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import { wheelRadius } from '../../../web/src/game/longboard.ts';

// Straight-line skateboard ride using the regular B and W controls.
// Read all four rendered hubs each frame, including the terrain slope.
export async function boardStreet({ page, arrive, shot }, a, b, name, small, ready, stops = [69, 39, 14]) {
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
          return [p.x, p.z, p.y - window.lb.e.city.height(p.x, p.z), p.y];
        }),
      );
      if (log.distance > 1.3) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }, b);
  await page.keyboard.down('w');
  try {
    for (const d of stops) {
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
  return contacts;
}
