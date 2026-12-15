import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { westEastWalk } from './westEastWalk.ts';

await streetWalk('west-east', async ({ page, arrive, walk, shot, position }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const { path } = westEastWalk[0];
  await arrive(path[0], path[1], undefined, true);
  await page.keyboard.press('h');
  await shot('0-Kruidtuin');
  for (const [i, { start, end, path }] of westEastWalk.entries()) {
    const p = await position();
    assert.ok(Math.hypot(p.x - start.x, p.z - start.z) < 0.44, JSON.stringify(p));
    console.log(start.name, '→', end.name);
    for (const to of path.slice(1)) {
      try {
        await walk(to);
      } catch (error) {
        console.error('First obstruction', start.name, '→', end.name, await position(), 'towards', to);
        await shot('blocked-' + (i + 1));
        throw error;
      }
    }
    await shot(i + 1 + '-' + end.name);
    console.log('Reached', end.name, 'without obstruction', await position());
  }
});
