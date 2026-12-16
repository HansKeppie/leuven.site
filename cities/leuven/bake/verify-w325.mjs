import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, martens } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(martens, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
await streetWalk('w325', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Paternosterstraat · Atelier Lotte Martens')
    : () => window.scene?.getObjectByName('Martens_Passage');
  await arrive(front(-21.825, 5.299), front(-5.614, 0), ready, small);
  await look('southeast', front(-6.679, 0), 0.083);
  await walk(front(-16.517, 5.043));
  await look('hip', front(-10.131, 0), 0.256);
  await walk(front(-13.611, 3.975));
  await look('south-gate', front(-9.762, 0), 0.134);
  await walk(front(-11.592, 1.577));
  await look('ribbon', front(-10.251, 0), 0.319);
  await walk(front(-8.762, 1.787));
  await look('disc', front(-6.817, 0), -0.035);
  await walk(front(-5.293, 1.811));
  await look('court', front(0.134, -4.495), 0.179);
  await look('flag', front(-6.146, -2.296), 0.086);
  await walk(front(-3.602, -0.235));
  await look('entry', front(-3.802, -4.504), 0.114);
  await look('dormer', front(-3.802, -4.504), 0.532);
  await walk(front(-4.626, -2.613));
  await look('address', front(-5.865, -4.498), 0.021);
  await look('passage', front(-3.883, -4.495), -0.058);
  await walk(front(-3.878, -3.321));
  await look('inside', front(-3.835, -9.008), 0.027);
  await walk(front(-1.671, -1.222));
  await look('arches', front(2.005, -4.491), 0.192);
  await walk(front(2.664, -1.935));
  await look('roller', front(4.097, -4.495), 0.033);
  await look('return', front(6.005, -1.811), 0.157);
  await walk(front(4.732, 1.329));
  await look('trio', front(-0.774, -4.478), 0.201);
  await walk(front(6.901, 1.442));
  await look('box', front(6.419, 0), -0.157);
  await walk(front(10.47, 1.484));
  await look('north-gate', front(8.296, 0), 0.112);
  await walk(front(15.217, 1.752));
  await look('benches', front(10.071, 3.311), -0.12);
  await walk(front(17.551, 4.977));
  await look('trees', front(7.138, 1.982), 0.134);
  await walk(front(21.333, 6.633));
  await look('northwest', front(10.624, 0), 0.136);
  await walk(front(14.035, 6.744));
  await look('join', front(11.061, 0), 0.234);
  await walk(front(8.632, 6.119));
  await look('seats', front(9.671, 3.118), -0.177);
  await walk(front(4.477, 5.584));
  await look('planter', front(2.346, 3.356), -0.241);
  await walk(front(-0.652, 6.936));
  await look('wings', front(-0.04, -4.451), 0.173);
  await walk(front(-4.127, 5.473));
  await look('back', front(-3.668, -4.482), 0.135);
  await walk(front(-8.061, 6.442));
  await look('court-edge', front(-5.85, 0.161), 0.168);
  if (!baseline) {
    for (const n of ['Martens_Passage', 'Martens_Diagonal', 'Martens_Dormers', 'Martens_Gates', 'Martens_Trees'])
      assert.equal(await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length, n), 1);
    assert.equal(
      await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length,
        'Paternosterstraat · Atelier Lotte Martens'),
      0,
    );
  }
  await overhead(front(-0.322, -1.738), 54.863, martens.yaw);
});
