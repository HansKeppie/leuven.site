import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
await streetWalk('diest-013', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const baseline = process.env.BASELINE === '1';
  const pt = (x, z) => ({ x, z });
  await arrive(
    pt(720.1, -201.76),
    pt(729.375, -209.469),
    baseline
      ? () => window.scene?.getObjectByName('DiestSpar_Frame')?.visible
      : () => window.scene?.getObjectByName('DiestCinema_Frame')?.visible,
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
  await look('west', pt(729.375, -209.469), 0.173);
  await stop('rent', 730.8, -204.793, 729.375, -209.469);
  await look('north', pt(742, -213), 0.163);
  await stop('narrow', 734.598, -205.909, 733.312, -210.625);
  await stop('wibra', 743.96, -208.066, 742.344, -213.344);
  await approach('wibra-door', 742.23, -211.934, 741.845, -213.191);
  await look('east', pt(753.41, -216.73), 0.163);
  await stop('riot', 754.881, -212.08, 753.438, -216.75);
  await approach('riot-door', 753.276, -215.324, 752.888, -216.58);
  await look('ledger', pt(742.06, -213.23), 0.17);
  await stop('grey', 761.032, -213.877, 759.75, -218.594);
  await stop('red', 767.271, -215.66, 765.875, -220.344);
  await look('vista', pt(753.41, -216.73), 0.27);
  await stop('brown', 773.503, -217.548, 772.062, -222.219);
  await stop('kreta', 778.691, -219.132, 777.281, -223.812);
  await approach('kreta-door', 778.974, -222.949, 778.595, -224.208);
  await look('gable', pt(781.84, -225.15), 0.608);
  await stop('gate', 783.195, -220.459, 781.844, -225.156);
  if (!baseline) {
    const back = await position();
    await walk(pt(781.377, -227.311));
    await look('under', pt(779.527, -233.74), 0.063);
    await walk(pt(779.913, -232.401));
    await look('gate-door', pt(779.527, -233.74), 0.146);
    await look('out', back, 0.051);
    await walk(back);
  }
  await stop('jewels', 787.692, -221.799, 786.25, -226.469);
  await approach('jewels-door', 785.442, -224.843, 785.054, -226.099);
  await look('westward', pt(777.28, -223.81), 0.163);
  await walk(pt(791, -223.65));
  await look('cross', pt(779.5, -224.5), 0.163);
  await walk(pt(783.58, -222.13));
  await look('return', pt(775.6, -214.84), 0.163);
  await stop('jacobs', 774.209, -219.509, 775.562, -214.812);
  await approach('jacobs-door', 775.878, -216.272, 776.242, -215.008);
  await look('stripes', pt(758, -209), 0.359);
  await stop('ramp', 765.721, -217.341, 768.966, -212.874);
  await stop('flowers', 760.879, -216.659, 762.05, -210.79);
  await approach('flowers-door', 762.453, -208.855, 762.833, -207.596);
  await look('racks', pt(751, -207), 0.104);
  await stop('cinema', 751.753, -213.437, 753.349, -208.153);
  await approach('cinema-door', 754.154, -206.349, 754.534, -205.09);
  await look('jacqueline', pt(762.05, -210.79), 0.138);
  await walk(pt(746.14, -211.35));
  await look('canopy', pt(753.349, -208.153), 0.275);
  await look('blue', pt(738.44, -203.66), 0.163);
  await stop('tile', 736.845, -208.941, 738.438, -203.656);
  await approach('tile-door', 738.747, -205.123, 739.127, -203.864);
  await look('white', pt(731.17, -201.46), 0.163);
  await stop('book', 729.775, -206.148, 731.188, -201.469);
  await approach('book-door', 732.031, -203.097, 732.411, -201.838);
  await look('join', pt(720.9, -198.44), 0.163);
  await walk(pt(724.2, -203.9));
  await look('back', pt(731.17, -201.46), 0.163);
  if (!baseline) {
    const [old, sections] = await page.evaluate(() => {
      const root = window.scene.getObjectByName('Leuven winkelstraten');
      const positions = [731.17, 742.06, 747.64, 753.41, 762.05, 775.6, 779.29, 786.28];
      return [
        window.scene.children
          .filter((c) => c.name.startsWith('Diestsestraat · ') && positions.includes(c.position.x))
          .map((c) => c.name),
        ['Brick', 'Frame', 'Counter', 'Glas'].map((part) =>
          root.children.filter((c) => c.name === 'DiestCinema_' + part && c.visible).reduce((n, c) => n + c.count, 0),
        ),
      ];
    });
    assert.deepEqual(old, []);
    assert.deepEqual(sections, [1, 1, 1, 1]);
  }
  await overhead(pt(757, -213), 94, 0.294);
});
