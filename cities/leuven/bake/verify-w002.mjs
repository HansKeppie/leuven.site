import assert from 'node:assert/strict';
import { junctionSpot as at } from '../../../shared/diestWest.ts';
import { streetWalk } from './streetWalk.mjs';
await streetWalk('diest-junction', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  await arrive(at(-55.67, 11.94), at(-46.5, 16), undefined, process.env.SMALL === '1');
  await look('church', at(-46.5, 16), 0.15);
  async function stop(u, d, view, target = u, pitch = 0.19, depth = 0) {
    await walk(at(u, d));
    await look(view, at(target, depth), pitch);
  }
  await stop(-43.26, 7.23, 'cafe', -43.33, 0.183, 15.75);
  await look('brick', at(-43, 15.8), 0.786);
  await stop(-35.94, 9.24, 'awning', -43, 0.137, 15.75);
  await walk(at(-18, 6.6));
  await stop(-4.5, 6.36, 'west', 5, 0.29);
  await stop(2.5, 6.75, 'let', 2.41, 0.148);
  await stop(8.82, 6.41, 'jewels');
  await look('loft', at(8.82), 0.661);
  await stop(16.85, 6.8, 'health', 16.94);
  await look('floors', at(16.95), 0.988);
  await stop(23.4, 6.31, 'style');
  await look('opposite', at(28, 12.61), 0.148);
  await stop(28, 5.63, 'formen', 27, 0.205, 12.61);
  await look('balcony', at(27, 12.61), 0.881);
  await stop(33.42, 5.63, 'yves', 34, 0.24, 12.61);
  await look('roof', at(34, 12.61), 0.934);
  await look('approach', at(46), 0.206);
  await stop(40.61, 8.16, 'round', 35.81, 0.242, 13.153);
  await walk(at(42.617, 17.503));
  await look('entrance', at(38.33, 17.423), 0.245);
  await walk(at(40.61, 8.16));
  await stop(47.3, 6.46, 'angle', 46, 0.169);
  await look('return', at(39, 12.8), 0.223);
  await stop(52.55, 7.2, 'cook', 52.55, 0.181);
  await look('upper', at(51), 0.847);
  await stop(60.23, 6.984, 'east', 52.3, 0.183);
  await walk(at(38.5, 5.42));
  await walk(at(38.44, -4.43));
  await look('vaart', at(43.19, -3.31), 0.19);
  await walk(at(38.12, 3.54));
  await walk(at(21.86, 5.17));
  if (process.env.BASELINE !== '1') {
    const [names, parts] = await page.evaluate(() => [
      window.scene.children
        .filter(
          (c) =>
            c.name.startsWith('Diestsestraat · ') &&
            [119.61, 156.76, 162.48, 167.85, 175.73, 184.31, 189.67, 194.54].includes(c.position.x),
        )
        .map((c) => c.name),
      window.scene
        .getObjectByName('Leuven winkelstraten')
        .children.filter((c) => c.name.startsWith('DiestJunction_') && c.visible)
        .map((c) => [c.name, c.count])
        .sort(),
    ]);
    assert.deepEqual(names, []);
    assert.deepEqual(
      parts,
      ['Brick', 'Counter', 'Frame', 'Glas'].map((name) => ['DiestJunction_' + name, 1]),
    );
  }
  await overhead(at(33.09, 4.783), 75, 0.445);
});
