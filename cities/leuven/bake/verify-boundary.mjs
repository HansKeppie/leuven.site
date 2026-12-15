import assert from 'node:assert/strict';
import { playableGrid } from '../tests/playableGrid.ts';
import { approaches, start } from './boundarySurvey.ts';
import { streetWalk } from './streetWalk.mjs';

const nav = playableGrid();
await streetWalk('boundary', async ({ page, arrive, position, walk, shot }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  async function drop(p, facing) {
    await arrive(p, facing);
    const here = await position();
    assert.ok(Math.hypot(here.x - p.x, here.z - p.z) < 0.1, 'Drop moved ' + JSON.stringify(p));
  }
  const square = { x: start.x - 4, z: start.z + 3 };
  await drop(start, square);
  await walk(square);
  await shot('Grote Markt');

  for (const [, name, [x, z], [ex, ez], [ox, oz]] of approaches) {
    const length = Math.hypot(ox - ex, oz - ez);
    const dx = (ox - ex) / length, dz = (oz - ez) / length;
    const ahead = { x: x + 5 * dx, z: z + 5 * dz };
    await drop({ x, z }, ahead);
    await walk(ahead);
    await shot(name + '-district');

    await drop({ x: ex, z: ez }, { x: ox, z: oz });
    // The player can slide sideways along the edge. Compare only the
    // outward coordinate with the same move on the installed walk grid.
    const expected = { x: ex, z: ez };
    nav.move(expected, dx * 22, dz * 22);
    const axis = Math.abs(dx) > Math.abs(dz) ? 'x' : 'z';
    await page.keyboard.down('w');
    try {
      await page.waitForFunction(
        ([axis, end]) => Math.abs(window.lb.U.uTorch.value[axis] - end) < 0.25,
        [axis, expected[axis]],
        { timeout: 18000 },
      );
      await page.waitForTimeout(700);
    } finally {
      await page.keyboard.up('w');
    }
    const p = await position();
    assert.ok(nav.positionOpen(p), name);
    assert.ok(Math.abs(p[axis] - expected[axis]) < 0.25, name);
    assert.ok(!nav.positionOpen({ x: p.x + dx * 0.4, z: p.z + dz * 0.4 }), name);
    console.log(name, 'stopped at', p);
    await shot(name + '-edge');
  }
});
