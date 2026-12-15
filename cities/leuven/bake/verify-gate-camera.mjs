import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { castle, gateway, court, gateCameraOpen } from '../../../shared/arenberg.ts';

await streetWalk('gate-camera', async ({ page, arrive, shot, aim }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await arrive(gateway, court, () => window.scene?.getObjectByName('Arenbergkasteel')?.visible, true);
  await page.keyboard.press('v');
  await page.keyboard.press('h');
  await page.waitForFunction(() => window.scene.getObjectByName('Local player')?.visible);
  await page.keyboard.press('m');
  await page.getByLabel('How to explore').selectOption('mark');
  await page.locator('.roam-guide').getByRole('button', { name: 'Groot Begijnhof', exact: true }).click();
  await page.locator('.roam-marker').filter({ hasText: 'Groot Begijnhof' }).waitFor();
  await page.evaluate((castle) => {
    const post = window.lb.e.post,
      draw = post.render;
    const player = window.scene.getObjectByName('Local player');
    const marker = document.querySelector('.roam-marker');
    const s = Math.sin(castle.yaw),
      c = Math.cos(castle.yaw);
    window.crossings = [];
    post.render = function (scene, cam, ...args) {
      const result = draw.call(this, scene, cam, ...args);
      const { x, z } = window.lb.U.uTorch.value;
      const d = (x - castle.x) * s + (z - castle.z) * c;
      window.crossings.push({
        d,
        time: performance.now(),
        cam: cam.position.toArray(),
        shown: player.visible,
        offset: Math.hypot(x - cam.position.x, z - cam.position.z),
        destination: !marker.hidden && marker.textContent.includes('Groot Begijnhof'),
      });
      return result;
    };
  }, castle);
  async function cross(name, sign, end) {
    await page.waitForTimeout(600);
    const start = await page.evaluate(() => window.crossings.length);
    await page.keyboard.down('w');
    try {
      const until = (target) =>
        page.waitForFunction(
          ({ target, sign }) => sign * (window.crossings.at(-1).d - target) > 0,
          { sign, target },
          { timeout: 40000 },
        );
      await until(-5);
      await shot(name + '-gate');
      await until(end);
    } finally {
      await page.keyboard.up('w');
    }
    await page.waitForTimeout(500);
    const rows = await page.evaluate((start) => window.crossings.slice(start), start);
    const inside = rows.filter((r) => r.d < 1 && r.d > -12);
    const closed = rows.filter(({ cam: [x, y, z] }) => gateCameraOpen({ x, y, z }) === false);
    const jumps = rows.slice(1).map((r, i) => Math.abs(r.offset - rows[i].offset));
    const metrics = {
      frames: rows.length,
      start: rows[0].offset,
      end: rows.at(-1).offset,
      interior: [Math.min(...inside.map((r) => r.offset)), Math.max(...inside.map((r) => r.offset))],
      lost: rows.filter((r) => !r.shown || !r.destination).length,
      jump: Math.max(...jumps),
      closed: closed.length,
      first: closed[0],
    };
    console.log(name, metrics);
    assert.ok(inside.length > 15);
    assert.equal(metrics.lost, 0);
    assert.equal(closed.length, 0);
    assert.ok(metrics.start > 3.35 && metrics.end > 3.35);
    assert.ok(metrics.interior[0] > 1.8 && metrics.interior[1] < 2.5);
    assert.ok(metrics.jump < 0.16);
    assert.ok(await page.getByRole('button', { name: 'First person', exact: true }).isVisible());
    await shot(name + '-out');
  }
  await cross('court', -1, -23);
  await aim(gateway, -0.29);
  await cross('bridge', 1, 17.1);
});
