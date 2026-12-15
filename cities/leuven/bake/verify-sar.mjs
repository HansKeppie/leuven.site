import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { sar, frontPoint } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const { door, house, board } = sar;
const at = (u, d) => frontPoint(sar, u, d);

await streetWalk('sar', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Gemeenteplein · Sar Minimarket')
    : () => window.scene.getObjectByName('Sar_Fascia');
  await arrive(at(-11.12, 3.29), at(0, 0), ready, process.env.SMALL === '1');
  const ground = await page.evaluate(() => (window.scene.getObjectByName('Sar') ??
    window.scene.getObjectByName('Gemeenteplein · Sar Minimarket')).position.y);
  console.log('Paving level', ground);
  await look('south', at(0, 0), 0.135);
  await walk(at(-6.34, 3.16));
  await look('blade', at(door, 0), 0.206);
  await walk(at(door, 2.693));
  await look('door', at(door, 0), -0.084);
  if (!baseline) {
    await walk(at(door, 0.78));
    const p = await position(), entry = at(door, 0);
    assert.ok(Math.hypot(p.x - entry.x, p.z - entry.z) < 1.14, 'reach shop threshold');
    await look('aisle', at(door + 0.22, -1.95), -0.149);
    await walk(at(door, 2.693));
  }
  await walk(at(-0.02, 2.613));
  await look('display', at(-0.02, 0), -0.089);
  await walk(at(house, 2.791));
  await look('board', at(board, 0.11), -0.143);
  await walk(at(5.18, 3.06));
  await look('side', at(0, 0), 0.244);
  await walk(at(10.21, 3.04));
  await look('north', at(0, 0), 0.153);
  await walk(at(6.32, 7.24));
  await look('northRoad', at(0, 0), 0.161);
  await walk(at(0.01, 7.84));
  if (!baseline) await page.waitForTimeout(1600); // Let the cyclist clear the shop window
  await look('front', at(0.01, 0), 0.174);
  await look('upper', at(0.01, 0), 0.421);
  await walk(at(-5.41, 7.12));
  await look('southRoad', at(0, 0), 0.158);
  await walk(at(-10.93, 3.09));
  if (!baseline) {
    const count = await page.evaluate(() => ['Gemeenteplein · Sar Minimarket', 'Sar',
      'Sar_Fascia', 'Sar_Entrance'].map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 1, 1, 1]);
  }
  await overhead(at(0, -3.1), ground + 26, -sar.yaw);
});
