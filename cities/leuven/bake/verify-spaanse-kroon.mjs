import assert from 'node:assert/strict';
import { apotheek as site } from '../../../shared/spaanseKroon.ts';
import { streetWalk } from './streetWalk.mjs';
await streetWalk('spaanse-kroon', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () => window.scene.getObjectByName('Apotheek Spaanse Kroon · door lettering')?.parent.visible;
  const { avenue, entrance, side } = site;
  const front = entrance.point(0, 3.8);
  const target = ({ x, z }) => ({ x, z });
  await arrive(entrance.point(0, 10), target(entrance), ready);
  await look('corner', target(entrance), 0.214);
  await look('roof', target(avenue), 0.27);
  for (const [name, path] of [
    ['oudebaan', [avenue.point(7, 2.4), avenue.point(-6.8, 2.4)]],
    ['spaanse-lindelaan', [side.point(-8, 2.4), side.point(8.15, 2.4)]],
  ]) {
    await arrive(path[0], target(entrance), ready, name === 'spaanse-lindelaan');
    await look(name, target(entrance), 0.123);
    await walk(path[1]);
    await walk(front);
    await look(name + '-door', target(entrance), -0.067);
    assert.ok(
      await page.evaluate(() =>
        window.scene.getObjectsByProperty('name', 'Oudebaan · Apotheek Spaanse Kroon').every((o) => o.isGroup),
      ),
    );
    await walk(entrance.point(0, 1.26));
    const p = await position();
    assert.ok(Math.hypot(p.x - entrance.x, p.z - entrance.z) < 1.55);
    await look(name + '-glass', target(entrance), -0.225);
    await walk(front);
    await walk(path[1]);
    await walk(path[0]);
  }
  await overhead({ x: 1810, z: 1251 }, 69);
});
