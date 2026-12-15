import { streetWalk } from './streetWalk.mjs';
import assert from 'node:assert/strict';
import { diestSpot as at } from '../../../shared/diestWest.ts';
await streetWalk('diest-start', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  await arrive(
    at(-5.3, 6.11),
    at(4),
    process.env.BASELINE === '1' ? undefined : () => window.scene?.getObjectByName('DiestWest_Frame')?.visible,
    process.env.SMALL === '1',
  );
  await look('west', at(4), 0.287);
  async function stop(u, d, view, target = u, pitch = 0.19) {
    await walk(at(u, d));
    await look(view, at(target), pitch);
  }
  await stop(2, 6.34, 'telecom', 2.92);
  await look('gables', at(3.96), 0.87);
  await stop(8.35, 5.75, 'pink');
  await stop(17.2, 7.56, 'bristol');
  await look('roof', at(17), 0.863);
  await stop(21.9, 5.73, 'square', 12, 0.316);
  await stop(26, 6.1, 'stone');
  await stop(33.55, 7.13, 'shops');
  await look('join', at(34), 0.934);
  await stop(41.37, 6.24, 'door');
  await stop(47, 6.28, 'display');
  await stop(54.44, 6.62, 'end');
  await look('upper', at(53), 0.826);
  await stop(62, 6, 'east', 52, 0.26);
  if (process.env.BASELINE !== '1') {
    const [names, parts] = await page.evaluate(() => [
      window.scene.children
        .filter(
          (c) => c.name.startsWith('Diestsestraat · ') && c.position.x > 100 && c.position.x < 154 && c.rotation.y > 0,
        )
        .map((c) => c.name),
      window.scene
        .getObjectByName('Leuven winkelstraten')
        .children.filter((c) => c.name.startsWith('DiestWest_') && c.visible)
        .map((c) => [c.name, c.count])
        .sort(),
    ]);
    assert.deepEqual(names, []);
    assert.deepEqual(
      parts,
      ['Brick', 'Counter', 'Frame', 'Glas'].map((name) => ['DiestWest_' + name, 1]),
    );
  }
  await overhead(at(31, -3), 74, 0.55);
});
