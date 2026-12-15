import { streetWalk } from './streetWalk.mjs';
import { alongPhilips as along, localPhilips, southHomes } from '../../../shared/philipsSouth.ts';

await streetWalk('philips-south', async ({ page, arrive, look, walk, overhead }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const lower = () => window.scene.getObjectByName('Philipslaan · Spaanse-Burchtlaan')?.children.length === 18;
  const upper = () => window.scene.getObjectByName('Philipslaan · terraces')?.children.length === 17;
  async function day() {
    for (let i = 0; i < 4; i++) {
      if ((await page.getByLabel('Street lighting').inputValue()) === 'day') break;
      await page.keyboard.press('l');
    }
    await page.waitForFunction(() => window.lb.U.uNight.value < 0.1);
  }
  for (const [name, v, s] of [
    ['burcht', 76, -1],
    ['first', 62, 1],
    ['mid', 158, 1],
    ['last', 283, -1],
  ]) {
    await arrive(along(0, v), along(0, v + 26 * s), v > 140 ? upper : lower);
    await day();
    await look(name, along(0, v + 26 * s), 0.051);
    await look(name + '-even', along(-13, v + 18 * s), 0.098);
    await look(name + '-odd', along(13, v + 15 * s), 0.136);
  }
  for (const n of [117, 62, 56, 71]) {
    const h = southHomes.find((h) => h.number === n);
    const target = h.point(h.door, 1.3);
    const { v } = localPhilips(target.x, target.z);
    const start = along((n % 2 ? 4 : -4.8) + v * 0.004, v);
    await arrive(start, target, h.x < 1855 ? lower : upper, n === 71);
    await day();
    await look('front-' + n, h, 0.23);
    await walk(target);
    await look('door-' + n, h.point(h.door, 0), -0.023);
    await walk(start);
    await look('reverse-' + n, along(0, v - 23), 0.032);
  }
  await overhead(along(0, 148), 260);
});
