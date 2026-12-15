import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { sunWash, frontPoint } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const { arch, front, door, gallery } = sunWash;
const at = (u, d) => frontPoint(sunWash, u, d);
const entry = at(front, door);

await streetWalk('sun-wash', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Slachthuislaan · Sun Wash center')
    : () => window.scene.getObjectByName('SunWash_Led');
  await arrive(at(4, 7), at(-4, 0), ready, process.env.SMALL === '1');
  const ground = await page.evaluate(() => (window.scene.getObjectByName('SunWash') ??
    window.scene.getObjectByName('Slachthuislaan · Sun Wash center')).position.y);
  console.log('Paving level', ground);
  await look('garden', at(-4, 0), 0.214);
  await walk(at(0, 4));
  await look('wall', at(0, 0), 0.093);
  await walk(at(-8, 4));
  await look('corner', at(arch, 4.93), 0.186);
  await walk(at(-11, 7));
  await walk(at(-11, 19));
  await look('approach', at(arch, 4.93), 0.188);
  await walk(at(arch, 19));
  await look('east', at(arch, 4.93), 0.194);
  await walk(at(arch, 14));
  await look('arch', at(arch, 4.93), 0.259);
  await walk(at(arch, 7));
  await look('lane', at(arch, -5), 0.076);
  async function threshold() {
    await walk(at(front - 1.05, door));
    const p = await position();
    assert.ok(Math.hypot(p.x - entry.x, p.z - entry.z) < 1.35, 'reach the laundry door');
  }
  if (baseline) {
    // Both passages in the old city are blocked. Walk round the
    // north end to compare the same view down the glass gallery.
    for (const [u, d] of [[arch, 19], [-12, 19], [8, 13], [12, 4], [12, -12], [11, gallery]])
      await walk(at(u, d));
  } else {
    await walk(at(arch, -1.32));
    await look('inside', entry, 0.026);
    await walk(at(arch - 1.41, door));
    await look('sign', entry, 0.032);
    await threshold();
    await look('drums', entry, -0.164);
    await walk(at(arch, -13.1));
    await look('passage', at(arch, gallery), 0.023);
    await walk(at(arch, gallery));
    await look('west', at(arch, -17), 0.142);
    await walk(at(-6.31, gallery));
    await look('trusses', at(arch, gallery), 0.287);
  }
  await walk(at(7.84, gallery));
  await look('gallery', at(arch, gallery), 0.144);
  if (!baseline) {
    await walk(at(arch, gallery));
    await walk(at(arch, -13.53));
    await look('return', entry, 0.021);
    await threshold();
    await walk(at(arch, 0));
    await walk(at(arch, 13));
    const count = await page.evaluate(() => ['Slachthuislaan · Sun Wash center', 'SunWash',
      'SunWash_Led', 'SunWash_Door'].map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 1, 1, 1]);
  }
  await overhead(at(arch, -9), ground + 74, -sunWash.yaw);
});
