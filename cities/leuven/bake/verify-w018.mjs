import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
await streetWalk('bond-018', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const baseline = process.env.BASELINE === '1';
  const pt = (x, z) => ({ x, z });
  await arrive(
    pt(208, 58),
    pt(215, 62),
    baseline ? undefined : () => window.scene?.getObjectByName('BondTheatre_Frame')?.visible,
    process.env.SMALL === '1',
  );
  const stop = async (name, x, z, X, Z, p = 0.193, upper = true) => {
    await walk(pt(x, z));
    await look(name, pt(X, Z), p);
    if (upper) await look(name + '-upper', pt(X, Z), 0.815);
  };
  const approach = async (name, x, z, X, Z) => {
    if (baseline) return;
    const back = await position();
    await walk(pt(x, z));
    const at = await position();
    assert.ok(Math.hypot(at.x - X, at.z - Z) < 1.86, name);
    await look(name, pt(X, Z), 0.146);
    await walk(back);
  };
  await look('west', pt(215, 62), 0.173);
  await stop('service', 215.697, 56.43, 215.344, 61.75);
  await approach('service-door', 217.207, 59.744, 217.59, 61.132);
  await walk(pt(223, 55));
  await look('service-east', pt(215, 62), 0.236);
  await walk(pt(240, 51));
  await walk(pt(256, 48));
  await walk(pt(268, 42.56));
  await look('hotel-west', pt(295, 41), 0.282);
  await walk(pt(274, 41.02));
  await stop('arch', 278.121, 39.935, 278.125, 45.094);
  await approach('arch-door', 279.268, 43.268, 279.665, 44.652);
  await stop('porto', 283.405, 38.482, 284.688, 43.312);
  await approach('porto-door', 283.167, 42.214, 283.522, 43.609);
  await look('hotel', pt(290, 42), 0.226);
  await walk(pt(286, 41.12));
  await walk(pt(289, 40.31));
  await stop('leffe', 291.699, 36.159, 295.562, 40.531);
  await approach('leffe-door', 296.084, 38.911, 296.442, 40.306);
  await approach('hotel-door', 289.369, 40.631, 289.726, 42.026);
  await walk(pt(294.79, 38.93));
  await walk(pt(300.96, 37.263));
  await look('facade', pt(295, 41), 0.213);
  await walk(pt(304.37, 36.136));
  await walk(pt(307, 33));
  await look('hotel-east', pt(295, 41), 0.293);
  await look('kids-west', pt(315, 36), 0.298);
  await stop('kids', 310.718, 31.289, 313.062, 36.031);
  await approach('kids-door', 313.247, 34.491, 313.618, 35.882);
  await walk(pt(314.81, 33.962));
  await walk(pt(317.96, 32.942));
  await stop('jewels', 318.486, 29.96, 318.844, 34.5);
  await approach('jewels-door', 317.328, 33.407, 317.692, 34.801);
  await walk(pt(324, 28.86));
  await look('kids-east', pt(313, 36), 0.392);
  await look('arcade', pt(333, 31), 0.297);
  await stop('shutters', 327.606, 27.081, 328.812, 31.906);
  await look('gallery', pt(344, 28), 0.273);
  await stop('susula', 331.976, 26.663, 334.062, 30.531);
  await approach('susula-door', 332.954, 29.348, 333.346, 30.734);
  await walk(pt(335, 28.724));
  await walk(pt(338.01, 27.526));
  await stop('stone', 338.969, 24.384, 338.906, 29.219);
  await approach('stone-door', 337.605, 28.072, 337.972, 29.465);
  await stop('fnac', 344.132, 22.765, 344.719, 27.656);
  await approach('fnac-door', 344.254, 26.29, 344.635, 27.679);
  await walk(pt(353, 21.14));
  await look('east', pt(344, 28), 0.227);
  await look('blue', pt(339, 10), 0.153);
  await walk(pt(348, 13.269));
  await stop('chocolate', 339.767, 15.557, 339.094, 10.031);
  await approach('chocolate-door', 339.547, 11.402, 339.195, 10.006);
  await look('opposite', pt(335, 30), 0.301);
  await walk(pt(332, 14.84));
  await walk(pt(328, 15.92));
  await look('awn', pt(339, 10), 0.237);
  if (!baseline) {
    const [old, sections] = await page.evaluate(() => {
      const root = window.scene.getObjectByName('Leuven winkelstraten');
      const positions = [215.34, 282.53, 295, 313.07, 318.84, 334.07, 344.74, 339.1];
      return [
        window.scene.children
          .filter((c) => c.name.startsWith('Bondgenotenlaan · ') && positions.includes(c.position.x))
          .map((c) => c.name),
        ['Brick', 'Frame', 'Counter', 'Glas'].map((part) =>
          root.children.filter((c) => c.name === 'BondTheatre_' + part && c.visible).reduce((n, c) => n + c.count, 0),
        ),
      ];
    });
    assert.deepEqual(old, []);
    assert.deepEqual(sections, [1, 1, 1, 1]);
  }
  if (!baseline) await overhead(pt(283, 32), 136, 0.247);
});
