import { streetWalk } from './streetWalk.mjs';
import { alongPhilips as along } from '../../../shared/philipsSouth.ts';

await streetWalk('philips-gardens', async ({ page, arrive, look, walk, overhead }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  for (const [name, side, v, to] of [
    ['burcht', -1, 45, 73],
    ['terraces', 1, 102, 128],
    ['drive', 1, 147, 172],
    ['gardens', -1, 236, 206],
  ]) {
    const path = (d) => along(-1.24 + 0.008 * d + side * 4.5, d);
    const target = along(15 * side, (v + to) / 2);
    await arrive(
      path(v),
      target,
      () => window.scene.getObjectByName('Spaanse-Burchtlaan · Philipslaan'),
      name === 'drive',
    );
    await look(name, path(to), -0.017);
    await look(name + '-front', target, 0.04);
    await walk(path(to));
    await look(name + '-reverse', target, 0.026);
    await look(name + '-opposite', along(-16 * side, (v + to) / 2), 0.052);
  }
  await overhead(along(0, 148), 260);
});
