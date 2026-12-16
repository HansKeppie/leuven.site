import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, ristoranteRossi as r, thomasStapleton as p } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';

await streetWalk('standonckstraat', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Standonckstraat · Ristorante Rossi')
    : () => window.scene.getObjectByName('Rossi_Door') && window.scene.getObjectByName('Stapleton_Entry');
  async function visit(site, u, d, name) {
    await walk(frontPoint(site, u, site === r ? 0.747 : 1.016));
    const a = await position();
    const b = frontPoint(site, u, d);
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < (site === r ? 1.168 : 1.324), 'reach ' + name);
    await look(name, b, -0.178);
    await walk(frontPoint(site, u, 1.98));
  }
  await arrive(frontPoint(r, 12.12, 3.719), frontPoint(r, 0.458, 0), ready, process.env.SMALL === '1');
  await look('naamsestraat', frontPoint(r, 0.458, 0), 0.215);
  await walk(frontPoint(r, 7.847, 4.294));
  await look('west', frontPoint(r, -0.45, 0), 0.249);
  await walk(frontPoint(r, 4.415, 4.486));
  await look('end', frontPoint(r, 3.41, 0), 0.295);
  await walk(frontPoint(r, 2.32, 5.132));
  await look('window', frontPoint(r, 0.547, 0), 0.123);
  await walk(frontPoint(r, 0.075, 5.359));
  await look('restaurant', frontPoint(r, 0.076, 0), 0.194);
  await walk(frontPoint(r, -0.385, 5.394));
  await look('upper', frontPoint(r, -0.289, 0), 0.785);
  await walk(frontPoint(r, -2.681, 4.632));
  await look('side', frontPoint(r, -2.304, 0), 0.159);
  await walk(frontPoint(r, -4.693, 4.538));
  await look('return', frontPoint(r, -3.494, 0), 0.315);
  await walk(frontPoint(p, 6.82, 3.72));
  await look('saloon', frontPoint(p, 6.765, 0), 0.207);
  await walk(frontPoint(p, 4.483, 4.316));
  await look('pub', frontPoint(p, 3.266, 0), 0.165);
  await walk(frontPoint(p, 3.71, 4.18));
  await look('entry', frontPoint(p, 3.712, 0), 0.154);
  await walk(frontPoint(p, 0.11, 4.128));
  await look('gable', frontPoint(p, 0.682, 0), 0.862);
  await walk(frontPoint(p, -0.88, 4.415));
  await look('shutters', frontPoint(p, -1.786, 0), 0.228);
  await walk(frontPoint(p, -4.184, 4.361));
  await look('endwall', frontPoint(p, -3.596, 0), 0.302);
  await walk(frontPoint(p, -8.194, 3.773));
  await look('east', frontPoint(p, -0.114, 0), 0.288);
  await walk(frontPoint(p, -11.225, 3.394));
  await look('bend', frontPoint(p, 0.229, 0), 0.147);
  await walk(frontPoint(p, -6.241, 2.035));
  await look('past', frontPoint(p, -2.843, 0), 0.115);
  await walk(frontPoint(p, -1.492, 2.136));
  await look('beer', frontPoint(p, -0.944, 0), 0.592);
  await walk(frontPoint(p, 3.71, 2.262));
  await look('steps', frontPoint(p, 3.712, 0), -0.129);
  if (!baseline) await visit(p, p.door, 0.014, 'ramp');
  await walk(frontPoint(p, 5.794, 2.235));
  await look('letters', frontPoint(p, 6.744, 0), 0.569);
  if (!baseline) await visit(p, p.sideDoor, 0.234, 'green');
  await walk(frontPoint(p, 8.618, 2.148));
  await look('lookback', frontPoint(p, 2.512, 0), 0.166);
  await walk(frontPoint(r, -5.658, 3.72));
  await look('eastend', frontPoint(r, -0.262, 0), 0.162);
  await walk(frontPoint(r, -2.796, 2.029));
  await look('menu', frontPoint(r, -1.897, 0), 0.08);
  await walk(frontPoint(r, 0.075, 2.016));
  await look('roundel', frontPoint(r, 0.076, 0), 0.581);
  if (!baseline) await visit(r, r.door, -0.162, 'threshold');
  await walk(frontPoint(r, 2.277, 2.181));
  await look('display', frontPoint(r, 2.187, 0), 0.067);
  await walk(frontPoint(r, 8.199, 3.009));
  await look('back', frontPoint(r, 0.212, 0), 0.139);
  if (!baseline) {
    const count = await page.evaluate(() => ['Standonckstraat · Ristorante Rossi', 'Standonckstraat · Thomas Stapleton',
      'RistoranteRossi', 'Rossi_Door', 'ThomasStapleton', 'Stapleton_Entry']
      .map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 0, 1, 1, 1, 1]);
  }
  await overhead(frontPoint(r, -6.21, 0.64), 69, -r.yaw);
});
