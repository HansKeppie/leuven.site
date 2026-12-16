import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, clubMet, clubMetSide } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const at = (u, d) => frontPoint(clubMet, u, d);
const entry = frontPoint(clubMetSide, clubMet.door, 0);

await streetWalk('clubmet', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Brabançonnestraat · Club"Met"')
    : () => window.scene.getObjectByName('ClubMet_Door');
  await arrive(at(-18.577, -6.781), entry, ready, process.env.SMALL === '1');
  const h = await page.evaluate(() => (window.scene.getObjectByName('ClubMet') ??
    window.scene.getObjectByName('Brabançonnestraat · Club"Met"')).position.y);
  console.log('Ground level', h);
  await look('side', entry, 0.242);
  await walk(at(-16.395, -2.637));
  await look('bay', entry, 0.189);
  await walk(at(-14.279, 0.165));
  await look('approach', entry, 0.127);
  await walk(at(-11.9, 2.871));
  await look('window', entry, 0.169);
  await walk(at(-9.496, 4.343));
  await look('corner', entry, 0.12);
  await walk(at(-6.735, 4.685));
  await look('street', at(-3.821, -0.024), 0.311);
  await walk(at(-4.056, 5.698));
  await look('sign', at(-3.465, 0), 0.18);
  await walk(at(-1.649, 5.37));
  await look('front', at(-0.141, 0), 0.224);
  await walk(at(1.084, 6.196));
  await look('cornice', at(2.917, 0), 0.429);
  await walk(at(4.668, 5.511));
  await look('paired', at(4.175, 0), 0.181);
  await walk(at(7.461, 5.541));
  await look('end', at(7.655, 0), 0.213);
  await walk(at(10.689, 6.202));
  await look('reverse', at(-1.184, 0), 0.152);
  await walk(at(12.001, 2.012));
  await look('join', at(7.863, 0), 0.147);
  await walk(at(8.276, 1.829));
  await look('office', at(8.352, 0), 0.099);
  await walk(at(5.273, 1.765));
  await look('right', at(5.343, 0), 0.072);
  await walk(at(2.127, 1.806));
  await look('curtain', at(1.984, 0), 0.119);
  await walk(at(-1.017, 1.857));
  await look('left', at(-1.044, 0), 0.054);
  await walk(at(-3.404, 1.826));
  await look('blade', at(-3.294, 0.398), 0.573);
  await walk(at(-4.675, 1.82));
  await look('plates', at(-4.071, 0), 0.514);
  await walk(at(-5.735, 1.061));
  await look('cycle', at(-4.081, -0.29), -0.418);
  await walk(at(-6.392, -0.191));
  await look('steps', entry, -0.322);
  await walk(at(-7.093, -1.211));
  await look('door', entry, 0.098);
  await walk(at(-8.237, -3.07));
  await look('oriel', entry, 0.934);
  await walk(at(-9.127, -4.454));
  await look('lane', entry, 0.182);
  await walk(at(-7.741, -2.32));
  await walk(at(-7.033, -1.326));
  await look('fan', entry, 0.721);
  if (!baseline) {
    await walk(frontPoint(clubMetSide, clubMet.door, 1.032));
    const p = await position();
    assert.ok(Math.hypot(p.x - entry.x, p.z - entry.z) < 1.393, 'reach the corner steps');
    await look('threshold', entry, -0.724);
    const count = await page.evaluate(() => ['Brabançonnestraat · Club"Met"', 'ClubMet', 'ClubMet_Door',
      'ClubMet_Houses', 'ClubMet_Blade'].map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 1, 1, 1, 1]);
  }
  await overhead(at(1.723, -2.18), h + 30, -clubMet.yaw);
});
