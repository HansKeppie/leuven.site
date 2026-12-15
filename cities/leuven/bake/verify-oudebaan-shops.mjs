import assert from 'node:assert/strict';
import { besideCafe, bureau, look as salon, patio, smets } from '../../../shared/oudebaanShops.ts';
import { streetWalk } from './streetWalk.mjs';
await streetWalk('oudebaan-shops', async ({ page, arrive, walk, look, position }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  for (const [site, name] of [
    [bureau, 'cafe'],
    [salon, 'hair'],
    [smets, 'bike'],
  ]) {
    const { x, z, point, door, width } = site;
    const target = { x, z };
    const ready =
      site === smets
        ? () => window.scene.getObjectByName('Jos Smets · lettering')?.parent.visible
        : () => window.scene.getObjectByName('Kapsalon Look · lettering')?.parent.visible;
    await arrive(point(0, 10), target, ready);
    await look(name + '-front', target, 0.228);
    if (site === smets) {
      await look('bike-upper', target, 0.41);
      await walk(point(-0.784, 3.12));
      await look('bike-display', point(-0.784, 0), -0.116);
    }
    for (const dir of [-1, 1]) {
      const suffix = dir * Math.cos(site.angle) < 0 ? 'west' : 'east';
      await arrive(point(dir * 8, 3.98), target, ready, dir > 0);
      await look(name + '-' + suffix, target, 0.134);
      const fitted = await page.evaluate((name) => {
        const label = window.scene.getObjectByName(name + ' · lettering');
        return (
          label?.parent.parent.visible &&
          !window.scene.getObjectByName('Oudebaan · ' + name) &&
          !window.scene.getObjectByName('Oudebaan · Kapsaloon Look')
        );
      }, site.name);
      assert.ok(fitted);
      await walk(point(dir * (width / 2 - 0.16), 2.52));
      if (site === bureau) {
        const corner = besideCafe(-1.92, patio.width + 1.15);
        const gap = besideCafe(door + 0.18, patio.width + 1.15);
        const entry = besideCafe(door, 0);
        await walk(corner);
        await look('cafe-patio-' + suffix, besideCafe(3, 0), 0.139);
        await look('cafe-gable-' + suffix, besideCafe(4.5, 0), 0.618);
        await walk(gap);
        await look('cafe-side-' + suffix, besideCafe(5.58, 0), -0.07);
        await walk(besideCafe(door, 1.28));
        const p = await position();
        assert.ok(Math.hypot(p.x - entry.x, p.z - entry.z) < 1.56);
        await look('cafe-door-' + suffix, entry, -0.116);
        await walk(gap);
        await walk(corner);
        await walk(point(-dir * (width / 2 - 0.16), 1.55));
        await look('cafe-return-' + suffix, target, 0.16);
        continue;
      }
      await walk(point(door, 1.28));
      const p = await position(),
        entry = point(door, 0);
      assert.ok(Math.hypot(p.x - entry.x, p.z - entry.z) < 1.56);
      await look(name + '-door-' + suffix, entry, -0.116);
      await walk(point(door, 2.18));
      await walk(point(-dir * (width / 2 - 0.16), 1.55));
      await look(name + '-return-' + suffix, target, 0.16);
    }
  }
});
