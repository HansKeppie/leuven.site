import { streetWalk } from './streetWalk.mjs';
import assert from 'node:assert/strict';
import { collegePoint, collegeRows } from '../../../shared/hogeschoolplein.ts';
await streetWalk('hogeschoolplein', async ({ page, arrive, look, overhead, walk, shot, position }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () =>
    ['Geometria', 'Aritmetica', 'Musica', 'Retorica'].every((n) => window.scene.getObjectByName(n)?.count === 1) &&
    window.scene.getObjectByName('Hogeschoolplein · lawn')?.visible;
  for (const [name, x, z, X, Z, pitch] of [
    ['approach', 7.9, 253.7, 66, 261, 0.07],
    ['mouth', 64.87, 264.28, 93, 266, 0.07],
    ['south', 72.61, 273.74, 97, 246, 0.04],
    ['edge', 96.3, 237.8, 73, 276, 0.08],
    ['from-college', 111.14, 272.42, 77, 257, 0.07],
    ['lawn', 89, 257, 81, 278, 0.01],
  ]) {
    await arrive({ x, z }, { x: X, z: Z }, ready, name === 'edge');
    await look(name, { x: X, z: Z }, pitch);
  }
  await overhead({ x: 84, z: 258 }, 123);
  for (const row of collegeRows) {
    const near = collegePoint(row, 2.25, 1.56),
      seat = collegePoint(row, 2.25, 0.074);
    await arrive(near, seat, ready);
    await look(row.name, collegePoint(row, 1.78), -0.51);
    await page.keyboard.press('e');
    await page.waitForFunction(
      ({ x, z }) => Math.hypot(window.lb.U.uTorch.value.x - x, window.lb.U.uTorch.value.z - z) < 0.15,
      seat,
      { timeout: 3500 },
    );
    await shot('seated-' + row.name);
    await page.keyboard.press('e');
    await page.waitForFunction(
      ({ x, z }) => Math.hypot(window.lb.U.uTorch.value.x - x, window.lb.U.uTorch.value.z - z) < 0.15,
      near,
      { timeout: 3500 },
    );
    console.log(row.name, 'returned to', await position());
  }
  const path = [
    [8, 252.29],
    [14.4, 253.68],
    [33.5, 256.94],
    [59, 263.5],
    [65, 265.5],
    [71.46, 268.23],
    [74.78, 268.36],
    [80.6, 268.27],
    [88.4, 261.08],
    [97.46, 249.58],
    [107, 234],
  ].map(([x, z]) => ({ x, z }));
  await arrive(path[0], path[1], ready);
  for (const p of path.slice(1)) {
    await walk(p);
    if (p.x === 65) await look('enter', { x: 80, z: 264 }, 0.02);
    if (p.x === 80.6) await look('first-row', { x: 74, z: 263 }, -0.13);
    if (p.x === 97.46) await look('cross', { x: 81, z: 261 }, -0.046);
  }
  const p = await position();
  assert.ok(Math.hypot(p.x - 107, p.z - 234) < 0.45);
});
