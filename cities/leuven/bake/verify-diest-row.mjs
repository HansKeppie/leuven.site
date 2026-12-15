import { streetWalk } from './streetWalk.mjs';
import { innoView } from '../../../web/src/game/wardrobe.ts';
await streetWalk('diest-row', async ({ page, arrive, look, walk, shot, overhead }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () =>
    ['Diest56', 'Diest58', 'Diest60', 'Diest62', 'Vital24', 'Steeg62', 'InnoEntrance'].every(
      (n) => window.scene.getObjectByName('Leuven winkelstraten')?.getObjectByName(n)?.visible,
    );
  for (const [name, x, z, X, Z, pitch] of [
    ['corner', 335, -66, 346.18, -57.8, 0.33],
    ['Marengo', 344.7, -67, 346.1, -58, 0.43],
    ['row', 350, -68.05, 354.7, -59.6, 0.47],
    ['side', 336, -55.77, 346.83, -49.76, 0.36],
    ['alley', 364.71, -70.98, 359, -60.65, 0.45],
    ['from-inno', 309, -60.4, 346, -57.4, 0.15],
  ]) {
    await arrive({ x, z }, { x: X, z: Z }, ready);
    await look(name, { x: X, z: Z }, pitch);
  }
  await overhead({ x: 351, z: -53 }, 67);
  const cross = { x: 339.62, z: -58.7 };
  const along = [
    [364.2, -63.13],
    [360, -63.74],
    [355, -62.97],
    [350, -62.85],
    [343, -61.35],
    [339.62, -58.7],
    [344.32, -47.6],
  ].map(([x, z]) => ({ x, z }));
  for (const small of [true, false]) {
    const way = small ? [...along].reverse() : along;
    await arrive(way[0], way[1], ready, small);
    for (const at of way.slice(1)) await walk(at);
    await look(small ? 'east-end' : 'west-end', cross, 0.23);
  }
  await walk(cross);
  for (const [x, z] of [
    [334, -60.75],
    [321, -62.8],
    [311, -61.45],
    [295.2, -61.05],
  ])
    await walk({ x, z });
  await walk(innoView);
  await look('entrance', { x: 289.48, z: -64 }, 0.06);
  await page.keyboard.press('e');
  await page.locator('.fitting-room[open]').waitFor();
  await page.waitForFunction(() => window.scene.getObjectByName('Paskamer')?.visible && window.cam.fov < 46.5);
  await shot('fitting-room');
  await page.keyboard.press('Escape');
  await page.locator('.fitting-room[open]').waitFor({ state: 'hidden' });
  await page.waitForFunction(
    ({ x, z }) => Math.hypot(window.lb.U.uTorch.value.x - x, window.lb.U.uTorch.value.z - z) < 0.55,
    innoView,
  );
});
