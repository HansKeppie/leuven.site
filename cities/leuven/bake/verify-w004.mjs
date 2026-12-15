import assert from 'node:assert/strict';
import { junctionSpot as at } from '../../../shared/diestWest.ts';
import { streetWalk } from './streetWalk.mjs';
await streetWalk('diest-004', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  await arrive(at(55, 6.1), at(65, 0.21), undefined, process.env.SMALL === '1');
  await look('west', at(65, 0.21), 0.208);
  async function stop(u, d, view, target = u, depth = 0, upper = true) {
    await walk(at(u, d));
    await look(view, at(target, depth), 0.195);
    if (upper) await look(view + '-upper', at(target, depth), 0.855);
  }
  await stop(63.2, 6.44, 'etam');
  await stop(71.12, 6.4, 'eyes');
  await stop(77.06, 5.78, 'neckermann');
  await stop(83.112, 6.108, 'neighbour');
  await walk(at(102, 6.12));
  await look('approach', at(115, 2), 0.248);
  await stop(112.7, 7.44, 'spring', 113.934, 1.767);
  await stop(117.4, 8.314, 'field', 118.835, 2.733);
  await stop(122, 9.643, 'orange', 123.603, 4.141);
  await stop(126.56, 11.616, 'phone', 128.322, 5.623);
  await stop(131.25, 12.328, 'foot', 132.517, 6.948);
  await look('mano', at(129.654, 17.521), 0.229);
  await look('mano-upper', at(129.654, 17.521), 0.854);
  await stop(139, 14.48, 'east', 129.77, 6.61, false);
  await look('south', at(129.722, 17.642), 0.23);
  await stop(118, 8.67, 'north', 129.744, 17.434, false);
  await walk(at(100, 6.47));
  await stop(87.865, 5.48, 'back', 75.11, 0, false);
  if (process.env.BASELINE !== '1') {
    const [names, parts] = await page.evaluate(() => [
      window.scene.children
        .filter(
          (c) =>
            c.name.startsWith('Diestsestraat · ') &&
            [211.52, 218.76, 224.13, 256.92, 266.29, 271, 275.99, 280.52].includes(c.position.x),
        )
        .map((c) => c.name),
      window.scene
        .getObjectByName('Leuven winkelstraten')
        .children.filter((c) => c.name.startsWith('DiestEast_') && c.visible)
        .map((c) => [c.name, c.count])
        .sort(),
    ]);
    assert.deepEqual(names, []);
    assert.deepEqual(
      parts,
      ['Brick', 'Counter', 'Frame', 'Glas'].map((name) => ['DiestEast_' + name, 1]),
    );
  }
  await overhead(at(99, 7.48), 89, 0.445);
});
