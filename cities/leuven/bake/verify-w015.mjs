import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
await streetWalk('diest-015', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const baseline = process.env.BASELINE === '1';
  const pt = (x, z) => ({ x, z });
  await arrive(
    pt(900.51, -255.81),
    pt(911, -270),
    baseline
      ? () => window.scene?.getObjectByName('DiestPiano_Frame')?.visible
      : () => window.scene?.getObjectByName('DiestGate_Frame')?.visible,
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
  await look('west', pt(911, -270), 0.173);
  await look('other', pt(897, -248), 0.19);
  await walk(pt(907, -259.85));
  await look('approach', pt(922, -264), 0.241);
  await stop('shutter', 914.314, -265.688, 911.312, -270.031);
  await approach('shutter-door', 910.633, -267.938, 909.873, -269.037);
  await look('stone', pt(916.12, -272.81), 0.163);
  await stop('adecco', 918.741, -268.16, 915.688, -272.938);
  await look('bay', pt(911.3, -270), 0.477);
  if (!baseline) {
    // Stay on the narrow strip between both parked bikes and the glass.
    await walk(pt(914.998, -270.912));
    await look('adecco-door', pt(914.279, -272.038), 0.146);
    await walk(pt(916.151, -271.691));
    await look('bikes', pt(922.234, -275.763), 0.018);
    await walk(pt(918.03, -272.856));
    await walk(pt(921.078, -274.945));
    await walk(pt(922.234, -275.763));
    await look('takeaway-door', pt(921.466, -276.856), 0.146);
  }
  await walk(pt(921.93, -268.97));
  await look('flags', pt(925, -279), 0.163);
  await stop('pizza', 926.905, -271.916, 922.781, -277.781);
  await approach('pizza-door', 926.843, -279.004, 926.074, -280.097);
  await walk(pt(932.14, -277.321));
  await look('white', pt(918, -274), 0.163);
  await look('meeting', pt(934, -269), 0.163);
  await walk(pt(933, -283));
  await stop('vest', 931.848, -290.731, 924.531, -285.594);
  await look('corner', pt(926, -281), 0.452);
  await walk(pt(936, -280.565));
  await look('east', pt(918, -266), 0.163);
  await walk(pt(941, -274.174));
  await stop('square', 943.54, -271.285, 937.15, -267.024);
  await walk(pt(939.62, -273.831));
  await stop('coffee', 934.592, -276.443, 933.817, -269.798);
  await approach('coffee-door', 933.972, -271.125, 933.817, -269.798);
  await look('doors', pt(922, -278), 0.163);
  await walk(pt(929.214, -274.072));
  await look('back', pt(913, -269), 0.284);
  await stop('brew', 925.886, -272.614, 929.449, -267.899);
  await approach('brew-door', 930.545, -270.402, 931.351, -269.336);
  await look('canopy', pt(923, -264), 0.163);
  await walk(pt(925.236, -270.12));
  await stop('fries', 920.298, -268.589, 923.594, -263.719);
  await approach('fries-door', 922.529, -264.611, 923.278, -263.505);
  await look('java', pt(931, -269), 0.241);
  await stop('grill', 914.527, -264.485, 917.719, -259.75);
  await approach('grill-door', 915.572, -259.914, 916.319, -258.806);
  await look('yellow', pt(925, -265), 0.479);
  await stop('blind', 910.135, -261.422, 912.719, -256.669);
  await approach('blind-door', 913.264, -258.486, 913.902, -257.312);
  await look('sofa', pt(905, -252), 0.163);
  await walk(pt(911.284, -263.24));
  await look('grill-sign', pt(918, -260), 0.163);
  await stop('loncin', 901.033, -258.741, 904.594, -252.232);
  await approach('loncin-door', 904.928, -253.938, 905.57, -252.766);
  await look('screen', pt(896, -248), 0.163);
  await stop('repair', 894.286, -252.647, 896.625, -247.969);
  await approach('repair-door', 894.984, -248.642, 895.581, -247.447);
  await look('garage', pt(902, -251), 0.163);
  await stop('blue', 889.922, -250.283, 892.281, -245.75);
  await approach('blue-door', 891.037, -246.609, 891.654, -245.424);
  await look('long', pt(906, -253), 0.163);
  await walk(pt(886.33, -249.563));
  await look('westward', pt(894.19, -247), 0.163);
  await walk(pt(900.2, -256.56));
  await look('final', pt(916, -258), 0.348);
  if (!baseline) {
    const [old, sections] = await page.evaluate(() => {
      const root = window.scene.getObjectByName('Leuven winkelstraten');
      const positions = [896.57, 905.05, 911, 912.98, 917.74, 923.62, 923.95, 929.69];
      return [
        window.scene.children
          .filter((c) => c.name.startsWith('Diestsestraat · ') && positions.includes(c.position.x))
          .map((c) => c.name),
        ['Brick', 'Frame', 'Counter', 'Glas'].map((part) =>
          root.children.filter((c) => c.name === 'DiestGate_' + part && c.visible).reduce((n, c) => n + c.count, 0),
        ),
      ];
    });
    assert.deepEqual(old, []);
    assert.deepEqual(sections, [1, 1, 1, 1]);
  }
  await overhead(pt(916, -266), 91, 0.556);
});
