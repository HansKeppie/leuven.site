import assert from 'node:assert/strict';
import { berlinDisplays } from '../../../shared/brusselsBerlin.ts';
import { frontPoint } from '../../../shared/fittedFronts.ts';
import { streetWalk } from './streetWalk.mjs';
await streetWalk('brussels-028', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const baseline = process.env.BASELINE === '1',
    small = process.env.SMALL === '1';
  const ready = baseline ? undefined : () => window.scene?.getObjectByName('BrusselsBerlin_Frame')?.visible;
  const pt = (x, z) => ({ x, z }),
    along = (x, d) => pt(x, Math.round((x * 0.24 + d) * 100) / 100);
  await arrive(along(-594, 25.8), pt(-582.36, -108.79), ready, small);
  const sites = [
    ['pharmacy', -582.36, -108.79],
    ['berlin', -553.49, -99.95],
    ['jeveux', -539.19, -96.19],
    ['alpha', -531.76, -94.24],
    ['mauro', -511.16, -104.91],
    ['amin', -528.05, -103.06],
    ['kebab', -544.54, -107.3],
    ['market', -562.56, -111.98],
  ];
  for (const [k, name] of sites.entries()) {
    const [label, x, z] = name,
      dir = k < 4 ? 1 : -1,
      center = x + dir * 1.35;
    const d = k < 4 ? 25.61 : k === 4 ? 29.28 : 30.06;
    for (const [suffix, offset] of [
      ['-approach', -5.3],
      ['', 0],
      ['-return', 5.3],
    ]) {
      const p = along(center + dir * offset, d);
      await walk(p);
      await look(label + suffix, pt(x, z), 0.183);
      if (!offset) await look(label + '-upper', pt(x, z), k === 4 ? 0.65 : 0.826);
    }
  }

  if (baseline) return;
  const parts = await page.evaluate(() => {
    const list = [];
    window.scene.traverseVisible((o) => {
      if (o.isMesh && o.name.startsWith('BrusselsBerlin_')) list.push([o.name, o.count]);
      if (o.name.startsWith('Brusselsestraat · ') && o.position.x > -588 && o.position.x < -505) list.push(o.name);
    });
    return list.sort();
  });
  assert.deepEqual(
    parts,
    ['Brick', 'Counter', 'Frame', 'Glas'].map((part) => ['BrusselsBerlin_' + part, 1]),
  );
  const front = (i, u, d) => frontPoint(berlinDisplays[i], u, d);
  async function enter(i, u, d, name) {
    const start = front(i, u, 1.774),
      target = front(i, u, d);
    await walk(start);
    await look(name + '-door', front(i, u, -1.7), 0.044);
    await walk(target);
    const at = await position();
    assert.ok(Math.hypot(at.x - target.x, at.z - target.z) < 0.356, name);
    await look(name + '-inside', front(i, u + 0.33, 1.67), 0.112);
    await walk(start);
  }
  await arrive(front(0, 2.4, 1.81), front(0, -2.14, -1), ready, small);
  await enter(0, -2.134, -0.897, 'pharmacy');
  await walk(front(0, -2.134, 3.636));
  await walk(along(-565, 27));
  await look('terrace', front(5, 0, 1.76), 0.112);
  await walk(front(1, 3.541, 2.078));
  await walk(front(1, 1.236, 1.6));
  await look('berlin-door', front(1, 1.215, 0), 0.165);
  await enter(2, 1.303, -0.978, 'office');
  await enter(3, 0, -0.967, 'salon');
  await enter(4, 0, -0.97, 'alpha');
  await arrive(front(14, 3.481, 3.16), front(14, 3.48, 0.2), ready, small);
  await walk(front(14, 3.48, 1.53));
  await look('mauro-door', front(14, 3.48, 0), 0.144);
  await walk(front(14, 2.124, 7.122));
  await walk(front(13, 2.19, 2.245));
  await walk(front(12, 1.955, 1.82));
  await look('amin-door', front(12, 1.953, 0), 0.183);
  await walk(front(9, -2.19, 1.839));
  await look('kebab-door', front(9, -2.175, 0), 0.175);
  await enter(7, -1.611, -5.911, 'drive');
  await walk(front(6, 0, 1.831));
  await look('market-sign', front(6, 0, 0), 0.571);
  await overhead(pt(-546, -103), 119, -0.24);
});
