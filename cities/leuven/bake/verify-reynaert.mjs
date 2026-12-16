import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, clubMet, clubMetSide, reynaert, reynaertEntry } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const at = (u, d) => frontPoint(reynaert, u, d);
const entry = frontPoint(reynaertEntry, reynaert.door, 0);
const opposite = frontPoint(clubMetSide, clubMet.door, 0);

await streetWalk('reynaert', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Frederik Lintsstraat · De Reynaert')
    : () => window.scene.getObjectByName('Reynaert_Door');
  await arrive(at(-13.124, 5.56), entry, ready, process.env.SMALL === '1');
  const h = await page.evaluate(() => (window.scene.getObjectByName('Reynaert') ??
    window.scene.getObjectByName('Frederik Lintsstraat · De Reynaert')).position.y);
  console.log('Ground level', h);
  await look('approach', entry, 0.113);
  await walk(at(-9.092, 5.387));
  await look('join', at(-4.326, 0), 0.17);
  await walk(at(-6.039, 5.135));
  await look('posters', at(-5.3, 0), 0.117);
  await walk(at(-3.306, 5.96));
  await look('pavement', at(-.902, 0), 0.14);
  await walk(at(0.278, 5.524));
  await look('front', at(.119, 0), 0.217);
  await walk(at(1.781, 6.643));
  await look('name', at(.224, 0), 0.165);
  await walk(at(4.542, 6.984));
  await look('corner', entry, 0.194);
  await walk(at(6.946, 8.455));
  await look('roof', at(1.867, 0), 0.302);
  await walk(at(11.443, 13.961));
  await look('junction', entry, 0.158);
  await walk(at(10.688, 7.982));
  await look('return', at(6.488, -1.237), 0.183);
  await walk(at(10.319, 3.713));
  await look('steps', entry, 0.121);
  await walk(at(12.503, 0.548));
  await look('side', at(7.294, -1.997), 0.13);
  await walk(at(15.244, -2.085));
  await look('grille', at(8.133, -2.482), 0.154);
  await walk(at(16.77, -4.158));
  await look('house', at(9.271, -3.836), 0.198);
  await walk(at(14.153, -5.736));
  await look('edge', at(10.811, -5.651), 0.155);
  await walk(at(11.848, -3.768));
  await look('lintel', at(8.994, -3.761), 0.217);
  await walk(at(9.793, -1.615));
  await look('glass', at(7.524, -2.163), 0.198);
  await walk(at(8.741, -0.632));
  await look('basement', at(7.34, -2.084), -0.484);
  await walk(at(7.914, 0.335));
  await look('blade', entry, 0.432);
  await walk(at(6.596, 1.121));
  await look('lantern', entry, 0.348);
  await walk(at(5.336, 1.789));
  await look('bicycle', entry, 0.657);
  await walk(at(3.752, 1.624));
  // Give the scheduled bus time to pass before looking back to W271.
  await page.waitForTimeout(2820);
  await look('club', opposite, 0.182);
  await walk(at(1.332, 1.423));
  await look('fan', at(.004, 0), 0.789);
  await walk(at(-1.435, 1.478));
  await look('script', at(.624, 0), 0.284);
  await walk(at(-3.752, 1.523));
  await look('cycles', at(-.931, 0), -0.331);
  await walk(at(-5.431, 1.712));
  await look('show', at(-5.781, 0), 0.381);
  await walk(at(-8.259, 1.527));
  await look('home', at(-8.212, 0), 0.169);
  await walk(at(-10.759, 1.598));
  await look('along', at(1.231, 0), 0.097);
  await walk(at(-7.172, 1.494));
  await walk(at(-3.612, 1.443));
  await walk(at(0.242, 1.616));
  await walk(at(3.023, 1.591));
  await look('door', entry, 0.081);
  await walk(at(5.245, 1.393));
  await look('hardware', entry, -0.145);
  if (!baseline) {
    await walk(frontPoint(reynaertEntry, reynaert.door, 1.032));
    const p = await position();
    assert.ok(Math.hypot(p.x - entry.x, p.z - entry.z) < 1.393, 'reach the corner steps');
    await look('threshold', entry, -0.724);
    const count = await page.evaluate(() => ['Frederik Lintsstraat · De Reynaert', 'Reynaert', 'Reynaert_Door',
      'Reynaert_Bicycle', 'Reynaert_Name', 'ClubMet', 'ClubMet_Door']
      .map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 1, 1, 1, 1, 1, 1]);
  }
  await overhead(at(1.723, -2.18), h + 30, -reynaert.yaw);
});
