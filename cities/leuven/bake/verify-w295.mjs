import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, rosetta } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const p = (u, d = 0) => frontPoint(rosetta, u, d);
const front = p(0.135, -0.423);
const door = p(rosetta.doorU, rosetta.doorD);
const side = p(-5.71, -3.575);
await streetWalk('w295', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T12:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Jozef II-straat · Coffee & Bagel')
    : () => window.scene?.getObjectByName('Rosetta_Door');
  await arrive(p(-9.718, -15.08), door, ready, process.env.SMALL === '1');
  await look('north', door, 0.203);
  await walk(p(-10.38, -8.544));
  await walk(p(-11.98, -3.97));
  await look('side', side, 0.355);
  await walk(p(-8.144, -3.706));
  await look('coffee', side, 0.008);
  await walk(p(-8.19, -1.257));
  await look('hello', p(-5.906, -0.634), 0.016);
  await walk(p(-7.247, 1.493));
  await look('door', door, 0.072);
  await walk(p(-6.683, 1.024));
  await look('menu', p(-4.784, 1.452), -0.259);
  await walk(p(-7.681, 2.733));
  await walk(p(-12.728, 7.838));
  await look('south', p(-3.773, -1.04), 0.2);
  await walk(p(-7.769, 5.547));
  await look('corner', p(-4.2, -1.197), 0.23);
  await walk(p(-5.622, 3.966));
  await walk({ x: 791.41, z: 191.77 });
  await look('glass', front, 0.055);
  await look('upper', front, 0.763);
  await walk(p(7.547, 3.87));
  await walk(p(13.875, 3.31));
  await look('east', p(-1.138, -0.164), 0.17);
  await walk(p(6.468, 3.099));
  await walk(p(2.694, 5.437));
  await walk(p(0.436, 7.62));
  await look('terrace', p(0.377, -0.54), 0.22);
  await walk(p(-6.488, 3.956));
  await walk(p(-8.365, -1.98));
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    ['Jozef II-straat · Coffee & Bagel', 'Rosetta_Door', 'Rosetta_Letters', 'Rosetta_Counter'],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0] : [0, 1, 1, 1]);
  await overhead(p(-1.111, -0.729), 61, -rosetta.yaw);
});
