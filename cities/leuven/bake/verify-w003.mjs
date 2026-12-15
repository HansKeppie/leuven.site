import assert from 'node:assert/strict';
import { junctionSpot as at } from '../../../shared/diestWest.ts';
import { streetWalk } from './streetWalk.mjs';
await streetWalk('diest-003', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  await arrive(at(-1.3, 5.84), at(8.54, 12.62), undefined, process.env.SMALL === '1');
  await look('west', at(8.54, 12.62), 0.208);
  async function stop(u, d, view, target = u, pitch = 0.21, depth = 12.32) {
    await walk(at(u, d));
    await look(view, at(target, depth), pitch);
  }
  await stop(6.9, 5.95, 'promod', 6.62);
  await look('promod-upper', at(6.62, 12.66), 0.873);
  await stop(16.42, 6.12, 'neighbour', 7.46);
  await walk(at(34.15, 6));
  await stop(43.389, 6.223, 'corner', 50.91);
  await walk(at(42.85, 16.715));
  await look('makeup', at(48.641, 17.806), 0.243);
  await walk(at(43.389, 6.223));
  await stop(54.95, 5.84, 'kiko', 55.04);
  await look('kiko-upper', at(55, 12.16), 0.928);
  await stop(62.23, 5.63, 'sons', 65.372, 0.216, 11.67);
  await stop(65.085, 5.209, 'celio');
  await look('celio-upper', at(65.085, 11.67), 0.841);
  await stop(68.86, 7.79, 'only', 64.144, 0.234, 11.69);
  await look('gable', at(64.112, 11.69), 0.868);
  await stop(68.86, 9.87, 'annex', 64.144, 0.217, 11.69);
  await stop(63.828, 9.305, 'label', 64.112, 0.512, 11.69);
  await walk(at(68.86, 9.87));
  await walk(at(68.86, 6.371));
  await stop(75.16, 5.885, 'jack');
  await look('jack-upper', at(75.16, 12.14), 0.676);
  await stop(83.364, 5.928, 'entrance');
  await look('chamfer', at(87.643, 12.27), 0.387);
  await stop(90.533, 6.381, 'grand', 90.61, 0.191, 0.314);
  await look('optical', at(90.61, 0.314), 0.957);
  await look('torfs', at(92.36, 12.4), 0.208);
  await stop(94.395, 4.206, 'bay', 97.31, 0.239, 0.577);
  await look('oriel', at(97.546, 0.598), 1.019);
  await walk(at(94.395, 6.58));
  await stop(97.42, 6.83, 'pull', 97.54, 0.244, 0.567);
  await look('bear', at(97.54, 0.567), 0.816);
  await look('shoes', at(97.21, 12.5), 0.227);
  await stop(101.531, 6.449, 'grille', 97.393, 0.224, 0.56);
  await look('attic', at(97.393, 0.56), 0.913);
  await look('palace', at(95.961, 12.41), 0.749);
  await look('arch', at(95.961, 12.41), 0.191);
  await stop(106.296, 7.36, 'station', 96.113, 0.223, 0.43);
  await look('doors', at(104.793, 0.833), 0.186);
  await look('stone', at(104.793, 0.833), 0.843);
  await look('east', at(96.204, 12.653), 0.225);
  await walk(at(85.44, 6.323));
  await look('back', at(72.024, 12.1), 0.213);
  if (process.env.BASELINE !== '1') {
    const [names, parts] = await page.evaluate(() => [
      window.scene.children
        .filter(
          (c) =>
            c.name.startsWith('Diestsestraat · ') &&
            [165.09, 208.48, 218.33, 226.32, 235.49, 246.07, 236.48, 242.82].includes(c.position.x),
        )
        .map((c) => c.name),
      window.scene
        .getObjectByName('Leuven winkelstraten')
        .children.filter((c) => c.name.startsWith('DiestFashion_') && c.visible)
        .map((c) => [c.name, c.count])
        .sort(),
    ]);
    assert.deepEqual(names, []);
    assert.deepEqual(
      parts,
      ['Brick', 'Counter', 'Frame', 'Glas'].map((name) => ['DiestFashion_' + name, 1]),
    );
  }
  await overhead(at(74.04, 7), 86, 0.445);
});
