import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, lucienVest as r, midas as p } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';

await streetWalk('diestsevest', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Diestsevest · Lucien')
    : () => window.scene.getObjectByName('LucienVest_Bikes') && window.scene.getObjectByName('Midas_Office');
  async function visit(site, u, d, name) {
    await walk(frontPoint(site, u, d + 0.884));
    const a = await position();
    const b = frontPoint(site, u, d);
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 1.196, 'reach ' + name);
    await look(name, b, -0.178);
    await walk(frontPoint(site, u, 1.98));
  }
  await arrive(frontPoint(r, -13.326, 4.827), frontPoint(r, 2.57, 0), ready, process.env.SMALL === '1');
  await look('north', frontPoint(r, 2.57, 0), 0.183);
  await walk(frontPoint(r, -9.701, 5.06));
  await look('facing', frontPoint(r, -0.115, 0), 0.316);
  await walk(frontPoint(r, -6.761, 5.892));
  await look('home', frontPoint(r, -5.31, 0), 0.25);
  await walk(frontPoint(r, -4.621, 4.923));
  await look('glass', frontPoint(r, -5.134, 0), 0.136);
  await walk(frontPoint(r, -2.211, 5.633));
  await look('vest', frontPoint(r, 2.499, 0), 0.195);
  await walk(frontPoint(r, 0.355, 6.273));
  await look('upper', frontPoint(r, 0.532, 0), 0.786);
  await walk(frontPoint(r, 2.46, 5.797));
  await look('entrance', frontPoint(r, 2.478, 0), 0.145);
  await walk(frontPoint(r, 4.053, 5.836));
  await look('word', frontPoint(r, 2.699, 0), 0.532);
  await walk(frontPoint(r, 5.947, 5.457));
  await look('joint', frontPoint(r, 7.177, 0), 0.265);
  await walk(frontPoint(p, -3.761, 4.731));
  await look('key', frontPoint(p, 0.399, 0), 0.324);
  await walk(frontPoint(p, -0.15, 5.165));
  await look('service', frontPoint(p, -0.14, 0), 0.13);
  await walk(frontPoint(p, 1.717, 5.321));
  await look('crown', frontPoint(p, 0.81, 0), 0.444);
  await walk(frontPoint(p, 4.126, 4.824));
  await look('corner', frontPoint(p, 1.978, 0), 0.262);
  await walk(frontPoint(p, 6.842, 5.05));
  await look('south', frontPoint(p, -0.237, 0), 0.254);
  if (!baseline) {
    await walk(frontPoint(p, 6.842, -7.65));
    await walk(frontPoint(p, 6.842, 5.05));
  }
  await walk(frontPoint(p, 10.331, 4.872));
  await look('road', frontPoint(p, -0.602, 0), 0.131);
  await walk(frontPoint(p, 6.128, 2.973));
  await look('along', frontPoint(p, -0.771, 0), 0.137);
  await walk(frontPoint(p, 2.377, 2.493));
  await look('bay', frontPoint(p, 1.124, 0), 0.016);
  if (!baseline) await visit(p, p.door, p.recess, 'workshop');
  await walk(frontPoint(p, -1.217, 2.67));
  await look('lift', frontPoint(p, -0.423, 0), 0.067);
  await walk(frontPoint(p, -2.693, 2.812));
  await look('cabinet', frontPoint(p, -2.733, 0), 0.033);
  await walk(frontPoint(r, 7.479, 2.579));
  await look('blade', frontPoint(r, 6.844, 0), 0.63);
  await walk(frontPoint(r, 5.148, 2.716));
  await look('welcome', frontPoint(r, 2.597, 0), 0.038);
  await walk(frontPoint(r, 2.56, 2.711));
  await look('bikes', frontPoint(r, 2.45, 0), 0.065);
  if (!baseline) await visit(r, r.door, r.recess, 'threshold');
  await walk(frontPoint(r, 0.189, 2.501));
  await look('flag', frontPoint(r, -0.758, 0), 0.13);
  await walk(frontPoint(r, -3.04, 2.679));
  await look('side', frontPoint(r, 2.478, 0), 0.248);
  await walk(frontPoint(r, -6.451, 2.364));
  await look('door', frontPoint(r, -6.548, 0), 0.054);
  if (!baseline) await visit(r, -6.548, 0.177, 'stair');
  await walk(frontPoint(r, -10.124, 3.719));
  await look('back', frontPoint(r, 1.974, 0), 0.145);
  if (!baseline) {
    await walk(frontPoint(r, -10.124, -5.417));
    await walk(frontPoint(r, -10.124, 3.719));
    const count = await page.evaluate(() => ['Diestsevest · Lucien', 'Diestsevest · Midas',
      'LucienVest', 'LucienVest_Bikes', 'Midas', 'Midas_Office']
      .map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 0, 1, 1, 1, 1]);
  }
  await overhead(frontPoint(r, 3.892, -1.612), 58, -r.yaw);
});
