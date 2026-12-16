import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, kastaar } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const { door, yaw } = kastaar;
const at = (u, d) => frontPoint(kastaar, u, d);
const corner = at(door.u, door.d);

await streetWalk('kastaar', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Schoolbergenstraat · De Kastaar')
    : () => window.scene.getObjectByName('Kastaar_Door');
  await arrive(at(-12.983, 4.236), corner, ready, process.env.SMALL === '1');
  const h = await page.evaluate(() => (window.scene.getObjectByName('Kastaar') ??
    window.scene.getObjectByName('Schoolbergenstraat · De Kastaar')).position.y);
  console.log('Ground level', h);
  await look('east', corner, 0.166);
  await walk(at(-8.248, 4.765));
  await look('bevel', corner, 0.194);
  await walk(at(-5.137, 5.471));
  await look('roof', at(-3.515, 0), 0.561);
  await walk(at(-2.264, 5.242));
  await look('front', at(-1.775, 0), 0.205);
  await walk(at(1.562, 5.721));
  await look('wing', at(-0.967, 0), 0.249);
  await walk(at(4.326, 5.817));
  await look('garage', at(2.315, 0), 0.147);
  await walk(at(7.568, 6.016));
  await walk(at(12.551, 6.196));
  await look('west', at(-0.799, 0), 0.12);
  await walk(at(9.006, 2.067));
  await look('pavement', at(-1.17, 0.191), 0.083);
  await walk(at(5.415, 1.951));
  await look('shutter', at(5.212, 0), -0.084);
  await walk(at(2.607, 1.984));
  await look('blade', at(0.218, 0.57), 0.547);
  await walk(at(-1.331, 2.044));
  await look('window', at(-1.604, 0.01), -0.01);
  await walk(at(-4.885, 2.069));
  await walk(at(-7.291, 1.566));
  await look('terrace', at(-8.432, -8.851), -0.064);
  await walk(at(-8.102, -2.588));
  await look('pub', at(-5.748, -5.414), 0.29);
  await walk(at(-8.711, -6.84));
  await look('chairs', at(-6.882, -9.736), -0.275);
  await walk(at(-8.451, -11.785));
  await look('boards', at(-5.815, -9.373), 0.062);
  await walk(at(-8.668, -14.658));
  await walk(at(-11.514, -15.771));
  await look('south', at(-5.806, -8.361), 0.21);
  await walk(at(-15.225, -13.492));
  await look('square', at(-5.832, -8.501), 0.163);
  await walk(at(-18.611, -10.193));
  await walk(at(-17.77, -4.305));
  await look('tree', at(-6.401, -4.568), 0.196);
  await walk(at(-15.123, 1.735));
  await walk(at(-11.187, 2.158));
  await walk(at(-8.171, 2.111));
  await walk(at(-6.301, 0.658));
  await look('door', corner, -0.052);
  await look('lights', corner, 0.521);
  if (!baseline) {
    await walk(at(-5.156, -0.47));
    const p = await position();
    assert.ok(Math.hypot(p.x - corner.x, p.z - corner.z) < 1.061, 'reach the steps on the chamfer');
    await look('threshold', corner, -0.72);
    const count = await page.evaluate(() => ['Schoolbergenstraat · De Kastaar', 'Kastaar', 'Kastaar_Door',
      'Kastaar_Led', 'Kastaar_Terrace'].map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 1, 1, 1, 1]);
  }
  await overhead(at(-4.081, -6.512), h + 40, -yaw);
});
