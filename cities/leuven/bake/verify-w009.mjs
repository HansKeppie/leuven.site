import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
await streetWalk('diest-009', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const baseline = process.env.BASELINE === '1';
  const pt = (x, z) => ({ x, z });
  await arrive(
    pt(488.07, -105.61),
    pt(496.18, -105.03),
    baseline
      ? () => window.scene?.getObjectByName('DiestGables_Frame')?.visible
      : () => window.scene?.getObjectByName('DiestCorner_Frame')?.visible,
    process.env.SMALL === '1',
  );
  const stop = async (name, x, z, X, Z, p = 0.193, upper = true) => {
    await walk(pt(x, z));
    await look(name, pt(X, Z), p);
    if (upper) await look(name + '-upper', pt(X, Z), 0.815);
  };
  await look('west', pt(496.18, -105.03), 0.225);
  await stop('hema', 492.83, -109.96, 495.4, -104.44, 0.24);
  await look('column', pt(495.11, -102.72), 0.16);
  if (!baseline) {
    await walk(pt(493.71, -103.69));
    const at = await position();
    assert.ok(Math.hypot(at.x - 494.38, at.z + 102.33) < 1.86, 'reach HEMA past the tree and sign');
    await look('entrance', pt(494.38, -102.33), 0.25);
    await walk(pt(492.83, -109.96));
  }
  await stop('wear', 504.17, -113.83, 501.31, -119.09);
  await look('east-hema', pt(497, -106.28), 0.3);
  await walk(pt(504.24, -117.13));
  await look('weekday', pt(506.81, -112.47), 0.235);
  await look('zinc', pt(509.22, -113.67), 0.871);
  await walk(pt(504.17, -113.83));
  await look('towards', pt(517.34, -128.22), 0.203);
  await stop('neon', 500.68, -114.25, 506.81, -112.47, 0.279, false);
  await walk(pt(504.17, -113.83));
  await stop('shoes', 512.1, -118.35, 509, -123.47);
  await look('west-wear', pt(501.31, -119.09), 0.17);
  await look('boxes', pt(506.81, -112.47), 0.787);
  await look('fashion', pt(506.81, -112.47), 0.238);
  await stop('medi', 520.09, -123.47, 517.34, -128.22);
  await look('east-shoes', pt(509, -123.47), 0.18);
  await look('neighbours', pt(529.56, -135.26), 0.246);
  await stop('vintage', 525.6, -126.66, 523.03, -131.48);
  await look('west-medi', pt(517.34, -128.22), 0.19);
  await stop('bershka', 532.51, -130.02, 529.56, -135.26, 0.224);
  await look('vinyl', pt(523.03, -131.48), 0.17);
  await look('passage', pt(535.69, -138.79), 0.16);
  await stop('axess', 538.14, -134.25, 535.69, -138.79, 0.141);
  await look('fins', pt(529.56, -135.26), 0.378);
  await look('shops', pt(547, -145.2), 0.221);
  await stop('retro', 543.24, -137.21, 540.75, -141.66);
  await look('right', pt(535.69, -138.79), 0.187);
  await look('corner', pt(553.94, -149.14), 0.254);
  await stop('glasses', 549.41, -140.59, 547, -145.2);
  await look('dresses', pt(540.75, -141.66), 0.187);
  await stop('cks', 556.87, -144.18, 553.94, -149.14);
  await look('anders', pt(547, -145.2), 0.297);
  await stop('chamfer', 563.03, -151.17, 557.99, -152.67, 0.17);
  if (!baseline) {
    await walk(pt(559.42, -152.4));
    const at = await position();
    assert.ok(Math.hypot(at.x - 558.135, at.z + 152.723) < 1.78, 'walk over the old CKS corner');
    await look('threshold', pt(558.135, -152.723), -0.19);
    await walk(pt(563.03, -151.17));
  }
  await stop('side', 562.01, -157.18, 556.68, -156.36);
  await look('balcony', pt(557.99, -152.67), 0.637);
  await walk(pt(562.77, -149.17));
  await look('back', pt(548, -145.77), 0.154);
  if (!baseline) {
    const [old, sections] = await page.evaluate(() => {
      const root = window.scene.getObjectByName('Leuven winkelstraten');
      const positions = [498.75, 505.52, 501.34, 515.01, 530.78, 536.31, 542.55, 555.42];
      return [
        window.scene.children
          .filter((c) => c.name.startsWith('Diestsestraat · ') && positions.includes(c.position.x))
          .map((c) => c.name),
        ['Brick', 'Frame', 'Counter', 'Glas'].map((part) =>
          root.children.filter((c) => c.name === 'DiestCorner_' + part && c.visible).reduce((n, c) => n + c.count, 0),
        ),
      ];
    });
    assert.deepEqual(old, []);
    assert.deepEqual(sections, [1, 1, 1, 1]);
  }
  await overhead(pt(527, -128), 94, 0.515);
});
