import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { playableGrid } from '../tests/playableGrid.ts';
import { clearPath } from '../../../shared/game.ts';
import { cycleMotion, makeRoom } from '../../../web/src/game/cycling.ts';

const nav = playableGrid();
await streetWalk('bike-bell', async ({ page, arrive, position, shot }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  for (const [label, x, z, yaw] of [
    ['Grote-Markt', 43.5, 69.03, -Math.PI / 2],
    ['Diestsestraat', 485.83, -103.48, -1.185],
  ]) {
    const wall = label === 'Diestsestraat';
    await arrive({ x, z }, { x: x - Math.sin(yaw), z: z - Math.cos(yaw) },
      () => window.scene.getObjectByName('walking'), true);
    await page.keyboard.press('h');
    await page.keyboard.press('c');
    await page.waitForSelector('.street-head span:text("Cycling")');
    const p = await position();
    const from = await page.evaluate((wall) => {
      const e = window.lb.e;
      e.manual = true;
      const snapshot = () => window.scene.children
        .filter((a) => a.name === 'walking' && a.visible)
        .map((a) => ({ id: a.id, x: a.position.x, z: a.position.z, heading: a.rotation.y }));
      window.walkers = snapshot;
      if (wall) {
        const render = e.post.render;
        e.post.render = () => {};
        const now = performance.now();
        for (let i = 0; i < 80; i++) {
          if (snapshot().some((a) => a.x > 496.07 && a.x < 496.18 && Math.abs(a.z + 107.1) < 0.06)) break;
          e.frame(0.05, now + i * 50);
        }
        e.post.render = render;
      }
      return snapshot();
    }, wall);
    const bike = cycleMotion(yaw);
    const distance = (q) => Math.hypot(q.x - p.x, q.z - p.z);
    const near = from.filter((q) => makeRoom(p, bike, q, q.heading, true) && clearPath(nav, p, q, 0.1))
      .sort((a, b) => distance(a) - distance(b))[0];
    assert.ok(near && distance(near) > 6, 'The ring must reach beyond normal close avoidance');
    const dx = -Math.cos(near.heading), dz = Math.sin(near.heading);
    const shoulder = { x: near.x + dx * 0.32, z: near.z + dz * 0.32 };
    assert.equal(nav.wallClear(shoulder), !wall);
    await page.keyboard.press('Space');
    const frames = await page.evaluate((id) => {
      const e = window.lb.e, rows = [], now = performance.now();
      for (let i = 0; i < 18; i++) {
        e.frame(0.05, now + 50 * i);
        rows.push(window.walkers().find((a) => a.id === id));
      }
      return rows;
    }, near.id);
    await shot(label);
    let prev = near;
    const steps = [];
    for (const q of frames) {
      assert.ok(q && nav.positionOpen(q) && clearPath(nav, prev, q, 0.01));
      steps.push((q.x - near.x) * dx + (q.z - near.z) * dz);
      prev = q;
    }
    console.log(label, { near, distance: distance(near), first: steps[0], peak: Math.max(...steps), last: steps.at(-1) });
    if (wall) assert.ok(Math.max(...steps.slice(0, 5)) < 0.05);
    else assert.ok(steps.at(-1) > 0.55);
  }
});
