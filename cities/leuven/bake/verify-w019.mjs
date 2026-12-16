import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
await streetWalk('bond-019', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const baseline = process.env.BASELINE === '1';
  const pt = (x, z) => ({ x, z });
  await arrive(
    pt(268, 33),
    pt(278, 25),
    baseline ? undefined : () => window.scene?.getObjectByName('BondCrossing_Frame')?.visible,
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
  await look('west', pt(278, 25), 0.173);
  await stop('lap', 279.1, 29.435, 277.781, 25.219);
  await walk(pt(283, 28.27));
  await stop('glass', 286.332, 23.83, 281.562, 21.781);
  await approach('glass-door', 281.839, 24.058, 280.617, 23.296);
  await walk(pt(292, 24.33));
  await look('lap-east', pt(280, 24), 0.326);
  await walk(pt(301, 22.17));
  await walk(pt(313, 19.82));
  await look('key-west', pt(326, 11), 0.256);
  await stop('key', 323.108, 15.333, 326.062, 10.844);
  await approach('key-door', 325.932, 12.436, 326.659, 11.193);
  await walk(pt(326.74, 14.48));
  await walk(pt(331, 15.48));
  await look('key-east', pt(326.13, 11.02), 0.327);
  await walk(pt(336, 14.67));
  await walk(pt(344, 12.743));
  await look('bank-west', pt(354, 6), 0.421);
  await stop('ing', 355.421, 12.462, 354.625, 6.281);
  await approach('ing-door', 352.668, 8.234, 352.331, 6.834);
  await walk(pt(360, 9.759));
  await stop('tower', 365.796, 5.599, 360.156, 3.938);
  await walk(pt(368, 11));
  await look('bank-east', pt(355, 6), 0.533);
  await look('shoes-east', pt(363, 23), 0.416);
  await stop('shoes', 362.273, 16.186, 362.594, 22.969);
  await walk(pt(355.85, 17.92));
  await look('shoes-west', pt(365, 23), 0.352);
  await walk(pt(363, 19.986));
  await stop('corner', 368.98, 16.334, 369.219, 21.875);
  await approach('corner-door', 369.729, 20.528, 369.219, 21.875);
  await walk(pt(374.989, 20.081));
  await stop('case', 375.906, 22.201, 371.344, 24.281);
  await look('shoes-side', pt(369, 22), 0.328);
  await look('george-west', pt(386, 16), 0.339);
  await stop('george', 377.4, 17.13, 382.094, 18.906);
  await approach('george-door', 380.759, 18.365, 382.094, 18.906);
  await walk(pt(382.21, 13.69));
  await stop('jewels', 385.49, 10.903, 386.312, 16.75);
  await walk(pt(389.78, 12.22));
  await look('dan-west', pt(394, 15), 0.331);
  await stop('dan', 393.455, 8.978, 393.375, 14.844);
  await approach('dan-door', 393.055, 13.439, 393.435, 14.828);
  await walk(pt(397.78, 10.06));
  await stop('sale', 397.828, 8.453, 399.906, 13.062);
  await approach('sale-door', 397.76, 12.153, 398.138, 13.543);
  await look('george-east', pt(386, 17), 0.309);
  await stop('twin', 405.984, 6.277, 406.438, 11.312);
  await walk(pt(410, 5.3));
  await look('river-west', pt(419, 8), 0.343);
  await stop('red', 413.611, 4.011, 413.0, 9.594);
  await walk(pt(416, 5.624));
  await stop('river', 418.246, 2.964, 419.25, 7.969);
  await approach('river-door', 418.779, 6.604, 419.142, 7.997);
  await walk(pt(425, 2.017));
  await look('river-east', pt(419, 8), 0.298);
  await walk(pt(419, -0.693));
  await walk(pt(405, -0.332));
  await look('we-east', pt(397, -3), 0.294);
  await stop('we', 395.999, 2.677, 397.594, -3.344);
  await approach('we-door', 397.489, -1.829, 397.127, -3.223);
  await walk(pt(388, 4.42));
  await look('we-west', pt(398, -3), 0.298);
  if (!baseline) {
    const [old, sections] = await page.evaluate(() => {
      const root = window.scene.getObjectByName('Leuven winkelstraten');
      const positions = [277.78, 326.09, 353.63, 363.77, 386.3, 393.36, 399.91, 397.58];
      return [
        window.scene.children
          .filter((c) => c.name.startsWith('Bondgenotenlaan · ') && positions.includes(c.position.x))
          .map((c) => c.name),
        ['Brick', 'Frame', 'Counter', 'Glas'].map((part) =>
          root.children.filter((c) => c.name === 'BondCrossing_' + part && c.visible).reduce((n, c) => n + c.count, 0),
        ),
      ];
    });
    assert.deepEqual(old, []);
    assert.deepEqual(sections, [1, 1, 1, 1]);
  }
  if (!baseline) await overhead(pt(351, 15), 136, 0.247);
});
