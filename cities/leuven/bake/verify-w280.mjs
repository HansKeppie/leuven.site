import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, lembrechts } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const pt = (u, d = 0) => frontPoint(lembrechts, u, d);
const { door, house, depth } = lembrechts;

await streetWalk('w280', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T08:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Eénmeilaan · Bakker Lembrechts')
    : () => window.scene?.getObjectByName('Lembrechts_Door');
  await arrive(pt(-12.516, 5.38), pt(0), ready, process.env.SMALL === '1');
  await look('north', pt(0), 0.123);
  await walk(pt(-7.23, 4.875));
  await look('approach', pt(0), 0.173);
  await walk(pt(-4.456, 2.58));
  await look('bike', pt(-0.419, 2.405), -0.219);
  await walk(pt(-3.37, 1.678));
  if (baseline) await walk(pt(door, 1.683));
  else await walk(pt(door, 1.327));
  await look('entry', pt(door, -0.651), -0.044);
  if (!baseline) {
    await walk(pt(door, 0.038));
    await look('shop', pt(-1.125, -2.631), -0.025);
    await walk(pt(door, 1.3));
  }
  await walk(pt(0.608, baseline ? 2.283 : 1.442));
  await look('counter', pt(0.474, -0.683), -0.207);
  await walk(pt(house, baseline ? 2.236 : 1.41));
  await look('passage', pt(house, -depth), -0.076);
  if (!baseline) {
    await walk(pt(house, -1.107));
    await look('house', pt(house, -depth), -0.056);
    await walk(pt(house, 1.528));
  }
  await walk(pt(4.491, 2.202));
  await look('steps', pt(-0.317, 0), -0.201);
  await walk(pt(7.409, 4.782));
  if (!baseline) await look('roof', pt(-0.2), 0.506);
  await walk(pt(12.804, 5.924));
  await look('south', pt(0), 0.121);
  await walk(pt(5.124, 5.962));
  await look('awning', pt(0), 0.127);
  if (!baseline) await look('eaves', pt(-0.316), 0.543);
  await walk(pt(1.71, 8.836));
  await look('front', pt(0), 0.251);
  await look('upper', pt(0), 0.599);
  await walk({ x: 1307.13, z: -759.39 });
  await look('link', pt(0), 0.073);
  await walk(pt(2.49, 3.98));
  await look('sign', pt(0), 0.367);
  await walk(pt(3.783, 2.27));
  await walk(pt(3.51, 1.67));
  if (!baseline) {
    await walk(pt(-3.103, 1.365));
    await walk(pt(-3.878, 2.45));
    await walk(pt(-8.34, 2.747));
  }
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    ['Eénmeilaan · Bakker Lembrechts', 'Lembrechts_Door', 'Lembrechts_Letters', 'Lembrechts_Counter'],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0] : [0, 1, 1, 1]);
  await overhead(pt(0.12, -0.434), 48, -lembrechts.yaw);
});
