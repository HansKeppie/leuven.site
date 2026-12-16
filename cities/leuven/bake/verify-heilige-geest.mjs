import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, dewit, grotteke } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const salon = (u, d) => frontPoint(dewit, u, d);
const frituur = (u, d) => frontPoint(grotteke, u, d);

await streetWalk('heilige-geest', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Heilige-Geeststraat · Coiffeur Dewit')
    : () => window.scene.getObjectByName('Dewit_Door');
  async function threshold(door, name) {
    const p = await position();
    assert.ok(Math.hypot(p.x - door.x, p.z - door.z) < 1.16, 'reach ' + name);
    await look(name, door, -0.318);
  }
  await arrive(salon(-7.6, -10.51), salon(-3.59, -3.48), ready, process.env.SMALL === '1');
  console.log('Salon height', await page.evaluate(() => (window.scene.getObjectByName('Dewit') ??
    window.scene.getObjectByName('Heilige-Geeststraat · Coiffeur Dewit')).position.y));
  await look('bank', salon(-3.59, -3.48), 0.168);
  await walk(salon(-7.77, -4.894));
  await look('return', salon(-3.59, -4.32), 0.203);
  await walk(salon(-6.089, -2.548));
  await look('glass', salon(-3.59, -3.97), 0.091);
  await walk(salon(-6.164, 0.764));
  await look('plaques', salon(-2.762, -0.909), 0.163);
  await walk(salon(-9.4, 5.265));
  await look('north', salon(-2, 0), 0.14);
  await walk(salon(-5.01, 4.78));
  await look('corner', salon(-2.56, -0.74), 0.218);
  await walk(salon(-2.65, 4.97));
  await look('upper', salon(-1.42, 0), 0.567);
  await walk(salon(-0.103, 4.324));
  await look('salon', salon(-0.099, 0), 0.126);
  await walk(salon(4.72, 3.994));
  await look('house', salon(1.72, 0), 0.208);
  await walk(salon(9.263, 4.014));
  await look('reverse', salon(-0.045, 0), 0.155);
  await walk(salon(6.25, 1.699));
  await look('along', salon(-0.094, 0), 0.113);
  await walk(salon(3.41, 1.628));
  await look('cabinet', salon(1.974, 0), -0.109);
  await walk(salon(-0.125, 1.579));
  await look('entry', salon(-0.107, 0), -0.145);
  if (!baseline) {
    await walk(salon(dewit.door, 0.83));
    await threshold(salon(dewit.door, 0), 'haircut');
    await walk(salon(dewit.door, 1.579));
  }
  await walk(salon(-2.435, 1.675));
  await look('chamfer', salon(-2.85, -0.863), 0.114);
  await walk(salon(0.941, 1.762));
  await walk(salon(5.876, 1.736));
  await walk(salon(9.714, 2.573));
  await walk(frituur(-9.742, 7.556));
  await look('south', frituur(-0.177, 0), 0.203);
  await page.waitForFunction(() => window.scene.getObjectByName('Grotteke_Door') ??
    window.scene.getObjectByName('Heilige-Geeststraat · Frituur Het Grotteke'));
  await walk(frituur(-6.31, 7.12));
  await look('brick', frituur(-0.411, 0), 0.174);
  await walk(frituur(-3.289, 6.148));
  await look('stucco', frituur(-0.45, 0), 0.289);
  await walk(frituur(-0.361, 7.401));
  await look('shop', frituur(0.159, 0), 0.194);
  await walk(frituur(2.52, 6.925));
  await look('blade', frituur(1.791, 0), 0.411);
  await walk(frituur(6.834, 6.211));
  await look('bay', frituur(3.11, 0), 0.279);
  await walk(frituur(9.632, 6.685));
  await look('approach', frituur(0.814, 0), 0.173);
  await walk(frituur(8.812, 1.741));
  await look('bikes', frituur(0.77, 0), 0.16);
  await walk(frituur(4.811, 1.429));
  await look('projecting', frituur(1.995, 0.622), 0.68);
  await walk(frituur(1.935, 1.486));
  await look('doors', frituur(1.198, 0), -0.149);
  await walk(frituur(0.651, 1.565));
  await look('handle', frituur(0.702, 0), -0.1);
  await walk(frituur(-0.583, 1.717));
  await look('fries', frituur(-0.64, 0), -0.016);
  await walk(frituur(-2.441, 1.782));
  await look('boxes', frituur(-1.894, 0), -0.178);
  await walk(frituur(-6.694, 1.662));
  await look('walk', frituur(-0.36, 0), 0.16);
  await walk(frituur(-0.886, 2.1));
  await walk(frituur(0.766, 1.659));
  const h = await page.evaluate(() => (window.scene.getObjectByName('Grotteke') ??
    window.scene.getObjectByName('Heilige-Geeststraat · Frituur Het Grotteke')).position.y);
  console.log('Frituur height', h);
  if (!baseline) {
    await walk(frituur(grotteke.door, 0.828));
    await threshold(frituur(grotteke.door, 0), 'threshold');
    const count = await page.evaluate(() => ['Heilige-Geeststraat · Coiffeur Dewit',
      'Heilige-Geeststraat · Frituur Het Grotteke', 'Dewit', 'Dewit_Door', 'Dewit_Screen', 'Grotteke',
      'Grotteke_Door', 'Grotteke_Blade'].map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 0, 1, 1, 1, 1, 1, 1]);
  }
  await overhead(frituur(1.1, 5.85), h + 29, -grotteke.yaw);
});
