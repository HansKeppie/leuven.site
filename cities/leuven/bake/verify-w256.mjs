import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const pt = (u, d) => frontPoint({ x: -4753.25, z: 1352.03, yaw: 1.7549 }, u, d);
const front = pt(2.488, -13.21);
const side = pt(3.964, -5.36);
const sign = pt(15.172, -19.956);
const tower = pt(-4.571, -14.971);
const corner = pt(4.044, -13.136);

await streetWalk('w256', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T13:03:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName("Weygenstraat · 't lekkerbekske")
    : () => window.scene?.getObjectByName('Lekkerbekske_Doors');
  await arrive(pt(8.816, -32.298), front, ready, process.env.SMALL === '1');
  await page.waitForTimeout(720);
  await look('south', front, 0.101);
  await walk(pt(11.168, -30.491));
  await look('ten', pt(9.335, -17.817), 0.032);
  await walk(pt(13.819, -31.358));
  await look('seven', corner, 0.072);
  await walk(pt(18.621, -27.361));
  await look('drive', tower, 0.087);
  await walk(pt(23.557, -21.67));
  await look('hedge', front, 0.093);
  await walk(pt(27.764, -18.739));
  await look('north', pt(7.301, -12.886), 0.062);
  await walk(pt(22.345, -21.93));
  await walk(pt(19.46, -24.58));
  await look('gate', corner, 0.094);
  await walk(pt(15.364, -22.582));
  await look('sign', sign, -0.173);
  await walk(pt(12.342, -21.766));
  await look('ring', pt(9.784, -23.129), -0.654);
  await look('court', corner, 0.114);
  await walk(pt(7.413, -20.274));
  await look('roof', pt(-1.428, -14.83), 0.31);
  await walk(pt(2.422, -19.58));
  await look('front', front, 0.186);
  await look('west', tower, 0.27);
  await walk(pt(2.459, -16.393));
  await look('steps', front, -0.019);
  await look('dormer', pt(0.152, -12.419), 0.671);
  await walk(pt(5.807, -16.074));
  await look('both', corner, 0.191);
  await walk(pt(7.318, -11.826));
  await look('pass', side, 0.018);
  await walk(pt(9.583, -6.087));
  await look('side', side, 0.064);
  await walk(pt(7.292, -5.418));
  await look('rail', side, -0.082);
  if (!baseline) {
    await walk(pt(8.254, -5.407));
    await walk(pt(8.044, -3.991));
  }
  await walk(pt(6.676, -1.052));
  await look('ramp', side, -0.125);
  await walk(pt(7.433, 3.376));
  await look('lane', pt(3.745, -2.14), 0.177);
  await walk({ x: -4749.32, z: 1351.3 });
  await look('pin', pt(0, 0), 0.097);
  await walk(pt(-6.878, 3.146));
  await look('return', pt(0, 0), 0.157);
  if (!baseline) {
    await walk(pt(1.411, 2.573));
    await walk(pt(6.45, 2.041));
    await walk(pt(7.927, -4.231));
    await look('pots', side, -0.333);
    await walk(pt(6.384, -10.842));
    await walk(pt(5.294, -14.298));
    await walk(pt(3.341, -15.782));
    await look('glass', front, 0.037);
    await walk(pt(-0.967, -15.327));
    await look('oval', pt(-2.167, -13.241), 0.168);
    await walk(pt(-2.035, -17.098));
    await look('spire', tower, 0.893);
    await walk(pt(-0.434, -20.943));
    await look('hall', tower, 0.162);
    await walk(pt(4.354, -21.118));
    await walk(pt(10.487, -21.721));
    await walk(pt(12.769, -21.797));
    await look('board', sign, -0.093);
  }
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    ["Weygenstraat · 't lekkerbekske", 'Lekkerbekske_Doors', 'Lekkerbekske_Letters', 'Lekkerbekske_Tower'],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0] : [0, 1, 1, 1]);
  await overhead(pt(-1.278, -12.628), 110.031, -1.7549);
});
