import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, pypen, pypenFarm } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const pt = (u, d = 0) => frontPoint(pypen, u, d);
const board = pt(pypen.wall, pypen.board);
const main = pt(pypen.door, pypen.doors);

await streetWalk('w336', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T08:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Sint Benedictusstraat · Pypen Hoeververkoop Fruit')
    : () => window.scene?.getObjectByName('Pypen_Doors');
  // The rear of both sheds projects beyond the old city block.
  if (process.env.REAR === '1') {
    const back = (x, z) => frontPoint(pypenFarm, x, z);
    await arrive(back(-15.114, -18.291), back(9, -17.416), ready, process.env.SMALL === '1');
    await look('back', back(4, -17.416), 0.11);
    await walk(back(-0.19, -18.291));
    await walk(back(12.391, -18.291));
    await walk(back(27.915, -18.291));
    await look('return', back(6, -17.416), 0.14);
    return;
  }
  await arrive(pt(-22.931, 13.833), pt(-9.31, 6.525), ready, process.env.SMALL === '1');
  await page.waitForTimeout(720);
  await look('south', pt(-9.31, 6.525), 0.065);
  await walk(pt(-15.727, 12.976));
  await look('bend', pt(-5.71, 6.755), 0.073);
  await walk(pt(-9.676, 13.671));
  await look('gable', pt(-9.676, 7.24), 0.143);
  await walk(pt(-5.637, 11.29));
  await look('shed', pt(-6.144, 7.24), -0.035);
  await walk(pt(-0.411, 13.921));
  await look('side', pt(-4.83, 6.297), 0.079);
  await look('yard', pt(3.41, 0.12), 0.084);
  await walk(pt(-0.117, 7.39));
  await look('mailbox', pt(-3.311, 5.803), -0.017);
  await walk({ x: -3496.54, z: -4094.6 });
  await look('board', board, -0.045);
  await look('link', main, 0.054);
  if (!baseline) {
    await walk(pt(-2.37, 4.35));
    await walk(pt(0.267, 1.66));
    await walk(pt(0.105, -0.825));
    await look('cards', main, -0.109);
    await walk(pt(0.22, 2.073));
  }
  await walk(pt(3.285, 4.925));
  await look('doors', main, 0.082);
  await look('turn', pt(4.5, -0.833), 0.019);
  await walk(pt(7.927, 6.574));
  await look('office', pt(8.258, 0.336), 0.063);
  await walk(pt(14.913, 7.85));
  await look('store', pt(14.955, 0.16), 0.074);
  await walk(pt(17.553, 12.377));
  await look('return', pt(0.805, 1.066), 0.055);
  await walk(pt(24.603, 13.769));
  await look('north', pt(3.751, 1.62), 0.088);
  await walk(pt(10.251, 13.714));
  await look('panels', pt(2.627, 0.23), 0.124);
  await walk(pt(2.767, 17.42));
  await look('front', pt(2.772, 1.11), 0.092);
  if (!baseline) {
    await walk(pt(2.638, 7.914));
    await walk(pt(-16.262, 7.856));
    await walk(pt(-2.243, 7.984));
    await walk(pt(-2.171, 0.331));
    await walk(pt(3.4, 0.321));
    await walk(pt(3.351, 1.716));
    await walk(pt(9.651, 1.754));
    await walk(pt(9.67, 4.616));
  }
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    [
      'Sint Benedictusstraat · Pypen Hoeververkoop Fruit',
      'Sint Benedictusstraat · Hoeve Pypen',
      'Pypen_Doors',
      'Pypen_Letters',
      'Pypen_Panels',
    ],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0, 0] : [0, 0, 1, 1, 1]);
  await overhead(pt(5.545, -3.87), 65, -pypen.yaw);
});
