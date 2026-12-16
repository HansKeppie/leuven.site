import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { duigem, frontPoint } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(duigem, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
await streetWalk('w278', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Duigemstraat · Benny Fets')
    : () => window.scene?.getObjectByName('Duigem_Plaque');
  await arrive(front(-6.224, 18.671), front(-2.024, -0.247), ready, small);
  await look('south', front(-2.482, -0.273), 0.118);
  await walk(front(-3.144, 13.647));
  await look('farm', front(-2.825, -0.272), 0.173);
  await walk(front(-0.233, 9.221));
  await look('home', front(-2.074, -0.218), 0.142);
  await walk(front(1.961, 6.114));
  await look('roof', front(-0.311, -0.154), 0.447);
  await walk(front(2.837, 3.931));
  await look('pavers', front(-2.373, 0.161), -0.222);
  await look('window', front(1.985, -0.079), -0.052);
  await walk(front(4.782, 2.348));
  await look('corner', front(4.416, -0.346), 0.173);
  await walk(front(7.312, 2.268));
  await walk(front(7.762, -0.524));
  await look('gable', front(4.797, -3.423), 0.291);
  await walk(front(9.481, -4.183));
  await look('turn', front(4.778, -1.571), 0.193);
  await look('yard', front(4.472, -11.393), 0.063);
  await walk(front(10.646, -7.928));
  await look('side', front(4.974, -4.671), 0.221);
  await look('apron', front(4.361, -11.372), -0.041);
  await walk(front(10.179, -10.125));
  await look('drive', front(2.591, -12.029), -0.08);
  await look('barn', front(3.684, -17.855), 0.104);
  await walk(front(8.742, -12.327));
  await look('sign', front(5.061, -12.925), -0.209);
  await walk(front(6.368, -11.362));
  await look('flowers', front(5.224, -13.447), -0.356);
  await walk(front(3.231, -11.818));
  await look('door', front(3.621, -18.458), 0.021);
  if (!baseline) {
    await walk(front(2.023, -14.483));
    await look('notice', front(2.624, -18.326), -0.026);
    await walk(front(0.332, -17.384));
    await look('latch', front(0.611, -18.342), -0.354);
    await walk(front(-3.976, -14.314));
    await look('roller', front(-3.347, -18.219), 0.131);
    await look('gate', front(-12.311, -14.581), 0.118);
    await look('panes', front(-5.615, -9.236), 0.117);
    await walk(front(3.185, -11.837));
  }
  await look('inner', front(-5.472, -13.485), 0.061);
  await walk(front(6.082, -10.472));
  await look('return', front(4.827, -6.511), 0.193);
  await walk(front(9.711, -11.197));
  await look('wall', front(5.298, -14.531), 0.101);
  await walk(front(11.183, -14.937));
  await look('shed', front(6.242, -20.165), 0.171);
  await walk(front(12.551, -18.721));
  await look('north', front(5.263, -12.863), 0.093);
  await walk(front(13.955, -23.281));
  await look('long', front(6.044, -23.587), 0.157);
  await walk(front(15.369, -27.668));
  await look('lane', front(5.682, -16.724), 0.095);
  await walk(front(14.634, -20.089));
  await look('join', front(3.759, -16.036), 0.081);
  await walk(front(13.028, -14.138));
  await look('works', front(1.186, -16.326), 0.117);
  await walk(front(11.983, -10.718));
  await look('access', front(1.842, -11.998), -0.018);
  await walk(front(9.924, -4.768));
  await look('back', front(3.883, -10.226), 0.125);
  await walk(front(7.387, -0.282));
  await walk(front(3.163, 5.436));
  await look('brick', front(-1.921, -0.154), 0.253);
  if (!baseline) {
    for (const n of ['Duigem_Plaque', 'Duigem_Shed', 'Duigem_Brick', 'Duigem_Porch'])
      assert.equal(await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length, n), 1);
    assert.equal(
      await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length,
        'Duigemstraat · Benny Fets'),
      0,
    );
  }
  await overhead(front(0, -9.162), 78.332, duigem.yaw);
});
