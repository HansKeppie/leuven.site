import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, openBakker } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const pt = (u, d = 0) => frontPoint(openBakker, u, d);
const door = pt(openBakker.door, -0.162);

await streetWalk('w335', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T08:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Schoolstraat · De Open Bakker')
    : () => window.scene?.getObjectByName('OpenBakker_Door');
  await arrive(pt(-12.224, 5.217), pt(1), ready, process.env.SMALL === '1');
  await look('south', pt(1), 0.164);
  await walk(pt(-6.679, 4.323));
  await look('approach', pt(0.216), 0.224);
  await walk(pt(-3.554, 2.633));
  await look('stairs', pt(-3.362), 0.046);
  await walk(pt(-2.836, 2.679));
  await look('bread', pt(-1.793, 0.718), -0.182);
  await walk(pt(-1.842, 3.763));
  await look('sign', pt(1.004, 0.707), 0.761);
  await walk(pt(2.365, 3.787));
  await look('patio', pt(0.497, 0.41), -0.158);
  await walk(pt(2.365, 2.056));
  await look('door', door, -0.139);
  await look('window', pt(0.352), -0.072);
  if (!baseline) {
    await walk(pt(2.365, 0.582));
    await look('detail', door, -0.156);
  }
  await walk(pt(2.365, 3.829));
  await walk(pt(6.713, 3.824));
  await look('board', pt(4.251, 2.537), -0.35);
  await walk(pt(6.732, 2.258));
  await look('poster', pt(5.792), -0.163);
  await walk(pt(13.873, 4.81));
  await look('north', pt(2.22), 0.183);
  await walk(pt(7.804, 5.378));
  await look('angle', door, 0.237);
  await walk(pt(1.774, 8.682));
  await look('front', pt(1.774), 0.178);
  await look('upper', pt(1.774), 0.527);
  await walk({ x: -1706.61, z: -3007.03 });
  await look('link', pt(0), 0.033);
  if (!baseline) {
    await walk(pt(7.804, 2.958));
    await walk(pt(-4.996, 2.958));
    await look('edge', pt(1.038, 0.531), 0.201);
  }
  await walk(pt(-7.117, 3.767));
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    [
      'Schoolstraat · De Open Bakker',
      'OpenBakker_Door',
      'OpenBakker_Letters',
      'OpenBakker_Bread',
      'Schoolstraat · De Open Bakker · Au Flan Breton',
    ],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0, 0] : [0, 1, 1, 1, 0]);
  await overhead(pt(0.5, -2.54), 57, -openBakker.yaw);
});
