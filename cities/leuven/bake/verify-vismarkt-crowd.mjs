import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { marketSpot } from '../../../shared/vismarkt.ts';
import { clearPath } from '../../../shared/game.ts';
import { playableGrid } from '../tests/playableGrid.ts';

const nav = playableGrid();
const path = [[-4, 6.35], [-34, 6.35], [-68, 6.35], [-68, 18.55],
  [-34, 18.55], [-4, 18.55], [-4, 6.35]].map(([u, d]) => marketSpot(u, d));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
await streetWalk('vismarkt-crowd', async ({ page, arrive, aim, position, shot }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await arrive(path[0], path[1], () => window.scene.getObjectByName('Vismarkt')?.visible, true);
  await page.evaluate(() => {
    const e = window.lb.e, post = e.post, render = post.render;
    e.manual = true;
    window.clock = performance.now();
    window.high = 0;
    window.meters = 0;
    let last = window.lb.U.uTorch.value.clone();
    post.render = function (scene, camera, ...args) {
      if (window.capture) render.call(this, scene, camera, ...args);
      const p = window.lb.U.uTorch.value;
      window.meters += Math.hypot(p.x - last.x, p.z - last.z);
      last.copy(p);
      const walkers = scene.children.filter((a) => a.name === 'walking');
      window.high = Math.max(window.high, walkers.length);
      window.row = walkers.map((a) => {
        const q = a.position.clone();
        q.y += 1.24;
        q.project(camera);
        const shown = a.visible && Math.abs(q.x) < 0.94 && Math.abs(q.y) < 0.94 && q.z < 1;
        return { id: a.id, x: a.position.x, z: a.position.z, yaw: a.rotation.y, shown, visible: a.visible };
      });
    };
    window.advance = (capture) => {
      window.capture = capture;
      e.frame(0.1, window.clock += 100);
      return window.row;
    };
  });

  // Issue only ordinary walking and camera commands. Keep tracking actors
  // outside the frustum as well, including on population refresh frames.
  const looked = new Set(), observed = new Set();
  let step = 0, turn = 0, glimpses = 0;
  for (const [i, to] of path.entries()) {
    if (i) {
      await aim(to);
      await page.evaluate(() => window.advance(false));
      await page.keyboard.down('w');
      try {
        await page.evaluate((to) => {
          for (let i = 0; i < 160; i++) {
            const p = window.lb.U.uTorch.value;
            if (Math.hypot(p.x - to.x, p.z - to.z) < 0.23) return;
            window.advance(false);
          }
        }, to);
      } finally {
        await page.keyboard.up('w');
      }
    }
    const p = await position();
    console.log('Gate', i, p, 'error', distance(to, p));
    assert.ok(distance(to, p) < 0.31);
    const all = await page.evaluate(() => window.advance(true));
    const subjects = all.filter((q) => q.visible && distance(q, p) > 5 && distance(q, p) < 33 &&
      clearPath(nav, p, q, 0.1)).sort((a, b) => Number(looked.has(a.id)) - Number(looked.has(b.id)) ||
        distance(a, p) - distance(b, p));
    if (!subjects.length) continue;
    const target = subjects[0];
    await aim(target);
    const samples = [await page.evaluate(() => window.advance(true))];
    await shot(i + '-before');
    await aim({ x: p.x * 2 - target.x, z: p.z * 2 - target.z });
    samples.push(...await page.evaluate(() => Array.from({ length: 18 }, (_, i) => window.advance(i === 17))));
    await shot(i + '-away');
    await aim(target);
    samples.push(await page.evaluate(() => window.advance(true)));
    await shot(i + '-back');
    const track = samples.map((row) => row.find((q) => q.id === target.id));
    assert.ok(track.every((a) => a?.visible), 'Lost a nearby walker when turning away');
    assert.ok(track[0].shown && !track.at(-2).shown && track.at(-1).shown, 'Walker did not leave and re-enter the camera');
    for (const q of samples[0]) {
      if (!q.shown || distance(q, p) > 33 || !clearPath(nav, p, q, 0.1)) continue;
      observed.add(q.id);
      let prev = q;
      for (const row of samples.slice(1)) {
        const next = row.find((a) => a.id === q.id);
        assert.ok(next, 'A recently visible walker was removed');
        step = Math.max(step, distance(prev, next));
        turn = Math.max(turn, Math.acos(Math.cos(prev.yaw - next.yaw)));
        prev = next;
      }
    }
    looked.add(target.id);
    glimpses++;
  }
  const { high, metres } = await page.evaluate(() => ({ high: window.high, metres: window.meters }));
  console.log({ metres, high, glimpses, distinct: looked.size, observed: observed.size, step, turn });
  assert.ok(metres > 150 && metres < 155);
  assert.ok(glimpses >= 4 && looked.size >= 3 && observed.size >= looked.size);
  assert.ok(high <= 30 && step < 0.27 && turn <= 0.641);
});
