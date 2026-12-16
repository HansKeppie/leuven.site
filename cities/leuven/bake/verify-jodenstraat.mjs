import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, deBlick, postKruidvat, postSide } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const blick = (u, d) => frontPoint(deBlick, u, d);
const post = (u, d) => frontPoint(postKruidvat, u, d);

await streetWalk('jodenstraat', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Jodenstraat · De Blick')
    : () => window.scene.getObjectByName('DeBlick_Door');
  async function threshold(door, name) {
    const p = await position();
    assert.ok(Math.hypot(p.x - door.x, p.z - door.z) < 1.16, 'reach ' + name);
    await look(name, door, -0.318);
  }
  await arrive(blick(-13.29, -7.219), blick(-9.212, -2.36), ready, process.env.SMALL === '1');
  console.log('Blick height', await page.evaluate(() => (window.scene.getObjectByName('DeBlick') ??
    window.scene.getObjectByName('Jodenstraat · De Blick')).position.y));
  await look('lane', blick(-9.212, -2.36), 0.249);
  await walk(blick(-13.453, -3.499));
  await look('side', blick(-9.617, -2.935), 0.161);
  await walk(blick(-13.272, 1.596));
  await look('corner', blick(-7.193, 0), 0.229);
  await walk(blick(-12.914, 4.914));
  await look('start', blick(-5.111, 0), 0.182);
  await walk(blick(-10.149, 5.668));
  await look('awning', blick(-6.282, 0), 0.18);
  await walk(blick(-7.647, 5.536));
  await look('upper', blick(-6.01, 0), 0.818);
  await page.waitForFunction(() => window.scene.getObjectByName('PostKruidvat_Door') ??
    window.scene.getObjectByName('Jodenstraat · Kruidvat'));
  await walk(blick(-5.26, 5.615));
  await look('blick', blick(-4.609, 0), 0.246);
  await walk(blick(-2.439, 5.729));
  await look('arch', blick(-0.892, 0), 0.367);
  await walk(blick(0.027, 3.719));
  await look('door', blick(0.126, 0), 0.188);
  await walk(blick(-0.023, 1.692));
  await look('name', blick(0.088, 0), 0.683);
  await walk(blick(-4.39, 1.736));
  await look('window', blick(-6.128, 0), 0.104);
  await walk(blick(-8.132, 1.75));
  await look('along', blick(0.894, 0), 0.185);
  await walk(blick(-4.702, 4.84));
  await look('view', blick(4.245, 0), 0.439);
  await walk(blick(1.928, 4.906));
  await look('join', blick(0.931, 0), 0.25);
  await walk(blick(4.787, 4.625));
  await look('reverse', blick(-0.424, 0), 0.155);
  await walk(blick(6.224, 4.981));
  await look('post', blick(5.442, 0), 0.38);
  await walk(blick(8.227, 5.213));
  await look('pediment', blick(8.004, 0), 0.877);
  await walk(blick(11.876, 5.021));
  await look('grille', blick(12.192, 0), 0.264);
  await walk(blick(14.229, 2.138));
  await look('stairs', blick(7.834, 0), 0.24);
  await walk(post(-4.897, 4.949));
  await look('approach', post(1.522, 0), 0.253);
  await walk(post(-0.734, 5.07));
  await look('crest', post(1.844, 0), 0.571);
  await walk(post(1.682, 4.768));
  await look('hall', post(2.129, 0), 0.136);
  await walk(post(2.151, 2.329));
  await look('shop', post(2.118, 0), 0.16);
  if (!baseline) {
    await walk(post(postKruidvat.door, -2.985));
    await threshold(post(postKruidvat.door, -3.84), 'lobby');
    await walk(post(postKruidvat.door, 2.329));
  }
  await walk(post(4.919, 2.287));
  await look('basket', post(4.07, 0), -0.094);
  await walk(post(7.784, 3.387));
  await look('second', post(4.601, -2.321), 0.266);
  await walk(post(8.669, -2.478));
  await look('square', post(4.524, -2.279), 0.237);
  if (!baseline) {
    await walk(frontPoint(postSide, postKruidvat.side, 1.117));
    await walk(frontPoint(postSide, postKruidvat.side, -3.093));
    await threshold(frontPoint(postSide, postKruidvat.side, -3.915), 'portal');
    await walk(frontPoint(postSide, postKruidvat.side, 1.34));
  }
  await walk(post(9.414, -6.638));
  await look('metal', post(5.188, -7.665), 0.31);
  await walk(post(11.735, -8.288));
  await look('return', post(4.667, -2.176), 0.173);
  await walk(post(12.225, -2.728));
  await look('tower', post(3.24, -1.945), 1.041);
  await walk(post(12.296, 4.225));
  await look('arches', post(3.49, -0.775), 0.304);
  await walk(post(11.31, 9.24));
  await look('east', post(2.771, -0.281), 0.187);
  await walk(post(11.695, 13.328));
  await look('spire', post(3.485, -0.834), 0.702);
  await walk(post(9.212, 9.732));
  await look('market', post(-0.188, 0), 0.35);
  await walk(post(8.34, 6.569));
  await look('west', post(0.248, 0), 0.15);
  await walk(post(5.51, 3.815));
  await walk(post(1.28, 1.804));
  await walk(post(-4.063, 1.824));
  await look('frieze', post(-6.49, 0), 0.598);
  await walk(post(-9.218, 1.837));
  await look('rail', post(-8.735, 0), 0.116);
  await walk(post(-14.769, 1.716));
  await look('step', post(-14.63, 0), 0.196);
  await walk(blick(1.817, 1.711));
  await walk(blick(0.674, 1.661));
  await look('entry', blick(0.706, 0), -0.145);
  const h = await page.evaluate(() => (window.scene.getObjectByName('PostKruidvat') ??
    window.scene.getObjectByName('Jodenstraat · Kruidvat')).position.y);
  console.log('Kruidvat height', h);
  if (!baseline) {
    await walk(blick(deBlick.door, 0.78));
    await threshold(blick(deBlick.door, 0), 'threshold');
    const count = await page.evaluate(() => ['Jodenstraat · De Blick',
      'Jodenstraat · Kruidvat', 'DeBlick', 'DeBlick_Door', 'DeBlick_Awning', 'PostKruidvat',
      'PostKruidvat_Door', 'PostKruidvat_Tower'].map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 0, 1, 1, 1, 1, 1, 1]);
  }
  await overhead(post(-9.81, -3.83), h + 46, -postKruidvat.yaw);
});
