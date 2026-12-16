import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const pt = (u, d) => frontPoint({ x: 489.3, z: -3132.75, yaw: -1.5673 }, u, d);
const entrance = pt(3.501, 0.003);
const gate = pt(7.278, -0.003);
const shop = pt(1.051, 0.003);
const unit = pt(4.274, 0.003);
const signs = pt(7.278, 0.127);

await streetWalk('w258', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T08:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Wijgmaalsesteenweg · GO4ELECTRIC Leuven')
    : () => window.scene?.getObjectByName('Go4Electric_Entrance');
  // Recheck the two short covers over the old tile windows independently.
  if (process.env.RETURNS === '1') {
    for (const [side, from, stop, target] of [
      ['north', pt(-18.968, -24.12), pt(-18.865, -21.54), pt(-12.844, -19.416)],
      ['south', pt(26.485, -24.271), pt(26.52, -21.431), pt(20.556, -19.414)],
    ]) {
      await arrive(from, target, ready, process.env.SMALL === '1');
      await look(side + '-lane', target, 0.154);
      await walk(stop);
      await look(side + '-return', target, 0.252);
    }
    return;
  }
  await arrive(pt(28.111, 15.96), unit, ready, process.env.SMALL === '1');
  await page.waitForTimeout(720);
  await look('south', unit, 0.027);
  await walk(pt(15.54, 15.08));
  await look('verge', unit, 0.057);
  await walk(pt(8.617, 15.37));
  await look('join', pt(8.93, 0), 0.052);
  await walk(pt(0.43, 15.61));
  await look('front', unit, 0.066);
  await walk(pt(-6.465, 16.23));
  await look('glass', entrance, 0.052);
  await walk(pt(-16.486, 17.02));
  await look('north', shop, 0.033);
  await walk(pt(-20.968, 16.97));
  await look('turn', pt(-3.888, -3.621), 0.041);
  await walk(pt(-20.931, 5.745));
  await look('lane', pt(-4.113, -4.82), 0.096);
  await walk(pt(-16.783, -9.681));
  await look('side', pt(-6.843, -6.03), 0.171);
  if (!baseline) {
    await walk(pt(-18.865, -21.54));
    await look('north-return', pt(-12.844, -19.416), 0.254);
    await walk(pt(-16.783, -9.681));
  }
  await walk(pt(-13.366, -1.488));
  await look('corner', pt(-4.075, -1.331), 0.197);
  await walk(pt(-10.393, 5.381));
  await look('display', shop, 0.111);
  await walk(pt(-4.634, 5.577));
  await look('fins', pt(0.384, 0), 0.428);
  await walk({ x: 485.3, z: -3132.74 });
  await look('pin', pt(0, 0), 0.098);
  await walk(pt(3.487, 3.975));
  await look('door', entrance, 0.045);
  await walk(pt(7.276, 6.612));
  await look('gate', gate, 0.148);
  await look('name', signs, 0.541);
  await walk(pt(12.983, 5.923));
  await look('reverse', unit, 0.162);
  await walk(pt(17.92, 6.019));
  await look('next', pt(15.129, 0), 0.059);
  await walk(pt(25.574, 5.814));
  await look('return', pt(6.11, 0), 0.104);
  if (!baseline) {
    await walk(pt(31.327, 1.941));
    await walk(pt(31.653, -7.624));
    await walk(pt(26.52, -21.431));
    await look('south-return', pt(20.556, -19.414), 0.252);
    await walk(pt(31.653, -7.624));
    await walk(pt(31.327, 1.941));
    await walk(pt(25.574, 5.814));
    await walk(pt(16.452, 2.657));
    await walk(pt(12.648, 2.549));
    await walk(pt(7.253, 2.146));
    await walk(pt(7.253, 0.855));
    await walk(pt(3.501, 0.931));
    await look('address', pt(4.987, 0), -0.086);
    await walk(pt(3.502, 2.484));
    await walk(pt(-3.935, 2.662));
    await walk(pt(-9.669, 3.925));
  }
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    ['Wijgmaalsesteenweg · GO4ELECTRIC Leuven', 'Go4Electric_Entrance', 'Go4Electric_Signs', 'Go4Electric_Gate'],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0] : [0, 1, 1, 1]);
  await overhead(pt(7.172, -3.222), 47, 1.5673);
});
