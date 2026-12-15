import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { innoView } from '../../../web/src/game/wardrobe.ts';
await streetWalk('diest-005', async ({ page, arrive, walk, look, overhead, shot }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const pt = (x, z) => ({ x, z });
  const baseline = process.env.BASELINE === '1';
  const ready = baseline ? undefined : () => window.scene?.getObjectByName('DiestArcade_Frame')?.visible;
  await arrive(pt(263, -55.76), pt(272, -50), ready, process.env.SMALL === '1');
  async function stop(name, x, z, X, Z, p = 0.193, upper = true) {
    await walk(pt(x, z));
    await look(name, pt(X, Z), p);
    if (upper) await look(name + '-upper', pt(X, Z), 0.841);
  }
  await look('west', pt(272, -50), 0.201);
  await stop('memling', 270.55, -56.91, 272, -50.25);
  await stop('return', 282.46, -58.56, 272, -50, 0.19, false);
  await look('inno-west', pt(293, -64.21), 0.329);
  await stop('entry', 289.111, -57.784, 289.52, -64);
  await stop('approach', 298, -60.5, 309, -55.55, 0.222, false);
  await stop('jules', 308.2, -61.03, 308.7, -55.48);
  await look('gate', pt(307.91, -65.11), 0.122);
  await stop('jules-east', 318.54, -62.12, 309, -55.48, 0.21, false);
  await look('inno-east', pt(297, -64.83), 0.316);
  await walk(pt(334, -61.25));
  await look('cross', pt(346, -68.58), 0.234);
  await stop('corner', 335, -63.9, 340.65, -68.39, 0.225);
  await stop('side', 332.4, -71, 338.02, -73.14, 0.206);
  await stop('wing', 329.5, -78.2, 335.5, -79.37, 0.168, false);
  await walk(pt(332.4, -71));
  await walk(pt(335, -63.9));
  await stop('kamina', 344.6, -62.131, 343.42, -68.09);
  await stop('state', 350.8, -63.541, 349.53, -69.33);
  await stop('veritas', 357.39, -64.44, 356.05, -70.65);
  await stop('sac', 364.16, -66.157, 363, -72.06);
  await stop('calzedonia', 369.29, -67.43, 368.1, -73.1);
  await stop('east', 375.18, -68.28, 362.96, -72.05, 0.271, false);
  await walk(pt(355, -64.4));
  await look('back', pt(344.21, -68.11), 0.201);
  if (!baseline) {
    const [names, parts] = await page.evaluate(() => [
      window.scene.children
        .filter(
          (c) =>
            c.name.startsWith('Diestsestraat · ') &&
            [271.5, 290.87, 308.27, 343.42, 349.53, 356.05, 362.96, 368.11].includes(c.position.x),
        )
        .map((c) => c.name),
      window.scene
        .getObjectByName('Leuven winkelstraten')
        .children.filter((c) => /^(DiestArcade_|Inno)/.test(c.name) && c.visible)
        .map((c) => [c.name, c.count])
        .sort(),
    ]);
    assert.deepEqual(names, []);
    const arcade = ['Brick', 'Counter', 'Frame', 'Glas'].map((part) => 'DiestArcade_' + part);
    const inno = ['InnoWest', 'InnoEntrance', 'InnoEast'].flatMap((face) => [face, face + 'Glas']);
    assert.deepEqual(
      parts,
      [...arcade, ...inno].sort().map((name) => [name, 1]),
    );
  }
  for (const [x, z] of [
    [334, -61.25],
    [318.54, -62.12],
    [308.2, -61.03],
    [295.2, -61.05],
  ])
    await walk(pt(x, z));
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
  await overhead(pt(322, -61), 104, 0.144);
});
