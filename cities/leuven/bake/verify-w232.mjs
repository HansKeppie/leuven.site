import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
// Walk out of Vlamingenstraat past the restaurant, cross the lane
// for the dormers, then approach from the brick row at number 9.
const pt = (u, d) => frontPoint({ x: 284.94, z: 504.18, yaw: -1.224 }, u, d);
const door = pt(1.368, 0),
  glass = pt(-2.024, 0),
  gate = pt(3.876, 0),
  blade = pt(4.097, 0.474);

await streetWalk('w232', async ({ page, arrive, walk, look, overhead, position }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:03:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Frederik Lintsstraat · Ristorante Guzzi')
    : () => window.scene?.getObjectByName('Guzzi_Name');
  await arrive(pt(-22.778, -4.081), pt(-22.032, 4.417), ready, process.env.SMALL === '1');
  await look('lane', pt(-22.032, 4.417), 0.063);
  await walk(pt(-22.176, 2.935));
  await look('turn', pt(0.261, 1.93), 0.089);
  await walk(pt(-14.76, 4.64));
  await look('approach', glass, 0.116);
  await walk(pt(-9.171, 3.535));
  await look('left', pt(-0.153, 0.11), 0.192);
  await walk(pt(-5.695, 3.34));
  await look('letter', glass, 0.373);
  await look('menu', door, 0.094);
  await walk(pt(-2.237, 4.662));
  await look('window', glass, 0.144);
  await look('name', glass, 0.518);
  await walk(pt(-1.587, 1.642));
  await look('paper', pt(-0.941, 0.07), -0.039);
  await walk(pt(0.666, 2.916));
  await look('lintel', door, 0.612);
  await walk(pt(1.369, 2.473));
  await look('entry', door, 0.171);
  await look('step', door, -0.393);
  if (!baseline) {
    await walk(pt(1.368, -0.843));
    await look('hall', pt(1.361, -3.3), -0.362);
    await walk(pt(1.369, -2.047));
    const here = await position(),
      endpoint = pt(1.368, -2.982);
    assert.ok(Math.hypot(here.x - endpoint.x, here.z - endpoint.z) < 1.238);
    await look('handle', pt(1.712, -2.998), -0.317);
    await walk(pt(1.368, 1.384));
    await look('card', pt(-0.168, 0.519), -0.206);
  }
  await walk(pt(2.162, 3.36));
  await look('round', blade, 0.544);
  await walk(pt(3.893, 3.343));
  await look('gate', gate, 0.166);
  await walk(pt(5.302, 1.664));
  await look('panels', gate, -0.141);
  await walk(pt(6.638, 2.869));
  await look('right', door, 0.198);
  await look('rim', blade, 0.627);
  await walk(pt(11.98, 3.269));
  await look('recede', pt(2.23, 0.061), 0.101);
  await walk(pt(10.169, 8.589));
  await look('pair', pt(0.438, 0.05), 0.191);
  await walk(pt(0.539, 10.826));
  await look('front', pt(0.53, 0), 0.24);
  await look('roof', pt(0.51, 0), 0.562);
  await walk(pt(-6.419, 9.847));
  await look('north', pt(0.349, 0.033), 0.296);
  await walk(pt(-0.225, 6.152));
  await look('upper', pt(0.518, 0), 0.608);
  await look('opening', door, 0.079);
  await walk(pt(12.203, 6.538));
  await walk(pt(19.679, 5.908));
  await look('south', gate, 0.097);
  await walk(pt(14.638, 2.639));
  await look('blade', blade, 0.177);
  await walk(pt(7.115, 1.737));
  await look('edge', pt(2.501, 0.481), 0.088);
  await walk(pt(1.262, 1.61));
  await look('jamb', pt(0.458, 0.146), 0.016);
  await walk(pt(-3.531, 1.598));
  await look('along', pt(0.887, 0.47), 0.185);
  await walk(pt(-9.84, 3.817));
  await look('return', pt(1.297, 0.113), 0.217);
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    [
      'Frederik Lintsstraat · Ristorante Guzzi',
      'Guzzi_Name',
      'Guzzi_Box',
      'Guzzi_Entry',
      'Guzzi_Gate',
      'Guzzi_Dormers',
    ],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0, 0, 0] : [0, 1, 1, 1, 1, 1]);
  await overhead(pt(0.581, -2.798), 68, 1.224);
});
