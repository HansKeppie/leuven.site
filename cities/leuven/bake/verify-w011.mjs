import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
await streetWalk('diest-011', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const baseline = process.env.BASELINE === '1';
  const pt = (x, z) => ({ x, z });
  await arrive(
    pt(589.24, -162.43),
    pt(598.28, -169.73),
    baseline
      ? () => window.scene?.getObjectByName('DiestSalon_Frame')?.visible
      : () => window.scene?.getObjectByName('DiestCoffee_Frame')?.visible,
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
  await look('west', pt(598.28, -169.73), 0.173);
  await stop('falafel', 599.84, -165.27, 598.28, -169.73);
  await approach('falafel-door', 597.887, -168.168, 597.428, -169.401);
  await look('row', pt(609, -173.52), 0.209);
  await stop('onoff', 603.12, -166.21, 601.56, -170.97);
  await approach('onoff-door', 600.951, -169.316, 600.482, -170.544);
  await stop('arch', 606.56, -167.6, 605.13, -172.22);
  await look('lime', pt(598.28, -169.73), 0.227);
  await stop('shutters', 613.81, -169.58, 612.11, -174.44);
  await look('gate', pt(621.25, -177.19), 0.19);
  await stop('school', 622.14, -172.21, 620.11, -176.87);
  await stop('chapel', 626.489, -173.22, 624.8, -178.23);
  await approach('chapel-door', 625.19, -176.975, 624.817, -178.236);
  await look('east', pt(644.1, -183.92), 0.195);
  await stop('glass', 634.49, -175.87, 632.38, -180.47);
  if (!baseline) {
    // Look back at the chapel ridge from the opposite kerb.
    const back = await position();
    await walk(pt(634.555, -173.467));
    await look('lantern', pt(629.46, -185.53), 0.904);
    await walk(back);
  }
  await look('tower', pt(626.5, -179.03), 0.617);
  await stop('tables', 639.6, -177.28, 641.3, -183.16);
  await stop('mok', 645.76, -178.78, 644.1, -183.92);
  await approach('mok-door', 643.161, -182.283, 642.79, -183.545);
  await look('nave', pt(632.38, -180.47), 0.26);
  await stop('zeeman', 652.1, -180.84, 650.53, -185.77);
  await approach('zeeman-door', 652.853, -185.07, 652.494, -186.335);
  await stop('station', 660, -183.7, 650.53, -185.77, 0.153, false);
  await look('return', pt(652.6, -177.79), 0.14);
  await stop('bake', 651.08, -182.9, 652.6, -177.79);
  await approach('bake-door', 652.632, -179.162, 653.001, -177.9);
  await look('awning', pt(644.19, -175.34), 0.18);
  await stop('nails', 646.95, -181.79, 648.48, -176.59);
  await stop('anders', 642.48, -180.31, 644.19, -175.34);
  await approach('anders-door', 645.178, -177.017, 645.551, -175.756);
  await stop('doekjes', 636.18, -178.45, 637.7, -173.34);
  await approach('doekjes-door', 633.58, -173.43, 633.976, -172.176);
  await look('flag', pt(644.19, -175.34), 0.156);
  await stop('work', 624.67, -175.13, 626.28, -169.81);
  await look('boundary', pt(619.94, -167.88), 0.179);
  await stop('accent', 612.78, -171.3, 614.56, -166.19);
  await look('lobby', pt(605.11, -163.39), 0.112);
  await stop('studio', 604.66, -168.74, 606.01, -163.67);
  await approach('studio-door', 603.558, -164.301, 603.943, -163.044);
  await look('join', pt(600.45, -161.69), 0.15);
  await stop('back', 598.85, -166.21, 606.01, -163.67, 0.169, false);
  if (!baseline) {
    const [old, sections] = await page.evaluate(() => {
      const root = window.scene.getObjectByName('Leuven winkelstraten');
      const positions = [598.28, 601.56, 607.09, 637.7, 644.19, 644.1, 650.53, 652.6];
      return [
        window.scene.children
          .filter((c) => c.name.startsWith('Diestsestraat · ') && positions.includes(c.position.x))
          .map((c) => c.name),
        ['Brick', 'Frame', 'Counter', 'Glas'].map((part) =>
          root.children.filter((c) => c.name === 'DiestCoffee_' + part && c.visible).reduce((n, c) => n + c.count, 0),
        ),
      ];
    });
    assert.deepEqual(old, []);
    assert.deepEqual(sections, [1, 1, 1, 1]);
  }
  await overhead(pt(626, -174), 94, 0.294);
});
