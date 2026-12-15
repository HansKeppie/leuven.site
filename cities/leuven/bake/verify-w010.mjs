import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
await streetWalk('diest-010', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const baseline = process.env.BASELINE === '1';
  const pt = (x, z) => ({ x, z });
  await arrive(
    pt(525.6, -126.66),
    pt(535.34, -125.78),
    baseline
      ? () => window.scene?.getObjectByName('DiestCorner_Frame')?.visible
      : () => window.scene?.getObjectByName('DiestSalon_Frame')?.visible,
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
  await look('west', pt(535.34, -125.78), 0.19);
  await stop('apotheek', 532.51, -130.02, 535.34, -125.78, 0.27);
  await look('row', pt(550.4, -134.68), 0.187);
  await stop('job', 538.14, -134.25, 540.03, -128.53);
  await look('cross', pt(535.34, -125.78), 0.4);
  await stop('gold', 543.24, -137.21, 544.22, -131.06);
  await look('white', pt(547.81, -133.19), 0.179);
  await stop('akiba', 549.41, -140.59, 552.34, -135.75);
  await look('snack', pt(556.91, -138.36), 0.115);
  await stop('josephine', 554.07, -143.04, 556.91, -138.36);
  await look('salon', pt(563.2, -142), 0.18);
  await stop('liberty', 559.62, -146.47, 562.5, -141.56);
  await look('reverse', pt(552.34, -135.75), 0.188);
  await stop('bend', 566.01, -149.33, 565.91, -143.41, 0.1);
  await look('junction', pt(577.8, -151.4), 0.158);
  await approach('salon-door', 566.38, -143.92, 566.192, -142.541);
  await approach('wrap-door', 575.62, -149.809, 577.059, -149.61);
  await stop('cafe', 571.24, -152.65, 570.44, -159.16, 0.189);
  await approach('pub-door', 568.061, -158.26, 568.605, -159.599);
  await look('watch', pt(574, -160.5), 0.12);
  await stop('borduur', 576.08, -155.23, 574, -160.5);
  await look('canopies', pt(583, -164), 0.21);
  await stop('wraps', 578.41, -156.35, 579.22, -152.09);
  await stop('stair', 580.74, -156.92, 578.25, -162.12, 0.24);
  await approach('stair-door', 577.69, -160.37, 577.196, -161.73);
  await look('awning', pt(574, -160.5), 0.1);
  await stop('cyaan', 584.76, -158.77, 582.75, -163.84);
  await look('east', pt(595.7, -159.51), 0.17);
  await stop('habibi', 583.22, -159.26, 585.72, -155.03);
  await stop('planet', 588.96, -162.48, 591.21, -157.51, 0.121);
  await look('marquee', pt(600.45, -161.69), 0.12);
  await stop('nba', 593.98, -164.61, 596.05, -159.69);
  await look('phones', pt(591.21, -157.51), 0.152);
  await stop('palbu', 598.85, -166.21, 600.45, -161.69);
  await stop('clothes', 605.07, -168.91, 600.45, -161.69, 0.149, false);
  await look('back', pt(591.21, -157.51), 0.13);
  if (!baseline) {
    const [old, sections] = await page.evaluate(() => {
      const root = window.scene.getObjectByName('Leuven winkelstraten');
      const positions = [535.32, 556.91, 562.52, 574, 578.26, 591.21, 596.05, 600.45];
      return [
        window.scene.children
          .filter((c) => c.name.startsWith('Diestsestraat · ') && positions.includes(c.position.x))
          .map((c) => c.name),
        ['Brick', 'Frame', 'Counter', 'Glas'].map((part) =>
          root.children.filter((c) => c.name === 'DiestSalon_' + part && c.visible).reduce((n, c) => n + c.count, 0),
        ),
      ];
    });
    assert.deepEqual(old, []);
    assert.deepEqual(sections, [1, 1, 1, 1]);
  }
  await overhead(pt(566, -146), 93, 0.456);
});
