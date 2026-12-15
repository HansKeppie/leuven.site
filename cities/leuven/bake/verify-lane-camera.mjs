import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { playableGrid } from '../tests/playableGrid.ts';

const nav = playableGrid();
await streetWalk('lane-camera', async ({ page, arrive, aim, walk, shot, syncAim, position }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const turn = { x: 142.5, z: 185.8 };
  await arrive({ x: 131, z: 181 }, turn, undefined, true);
  await page.keyboard.press('v');
  await page.waitForFunction(() => window.scene.getObjectByName('Local player')?.visible);
  await page.evaluate(() => {
    const post = window.lb.e.post,
      draw = post.render;
    const player = window.scene.getObjectByName('Local player');
    const v = window.cam.position.clone();
    window.lane = [];
    post.render = function (scene, cam, ...args) {
      const result = draw.call(this, scene, cam, ...args);
      const { x, z } = window.lb.U.uTorch.value;
      const head = player.getObjectByName('neck');
      window.lane.push({
        x,
        z,
        cam: cam.position.toArray(),
        yaw: cam.rotation.y,
        shown: player.visible,
        neck: head && player.visible ? head.getWorldPosition(v).distanceTo(cam.position) : null,
        offset: Math.hypot(x - cam.position.x, z - cam.position.z),
      });
      return result;
    };
  });
  await walk(turn);
  await walk({ x: 142, z: 191 });
  await walk({ x: 141.5, z: 193 });
  const p = await position();
  await aim({ x: 151, z: p.z }, -0.09);
  await page.keyboard.down('s');
  try {
    await page.waitForFunction(() => window.lane.at(-1)?.offset < 0.15, undefined, { timeout: 6000 });
    await page.waitForTimeout(300);
  } finally {
    await page.keyboard.up('s');
  }
  const wall = await position();
  await shot('backed-in');
  const start = await page.evaluate(() => window.lane.at(-1).yaw);
  await page.keyboard.down('ArrowLeft');
  try {
    await page.waitForFunction((a) => window.lane.at(-1).yaw - a > Math.PI - 0.015, start, { timeout: 8000 });
  } finally {
    await page.keyboard.up('ArrowLeft');
  }
  const yaw = await page.evaluate(() => window.lane.at(-1).yaw);
  assert.ok(Math.abs(yaw - start - Math.PI) < 0.17);
  await page.waitForTimeout(450);
  await shot('half-turn');
  await syncAim();
  await walk({ x: 141.5, z: 193 });
  await walk({ x: 138.7, z: 202 });
  await page.waitForTimeout(550);
  await shot('leaving');
  const rows = await page.evaluate(() => window.lane);
  const closed = rows.filter(({ cam: [x, , z] }) => !nav.positionOpen({ x, z }));
  const nearest = Math.min(...rows.map((r) => r.neck ?? Infinity));
  const closest = Math.min(...rows.map((r) => r.offset));
  console.log({
    wall,
    angle: yaw - start,
    frames: rows.length,
    closed: closed.length,
    first: closed[0],
    nearest,
    closest,
    end: rows.at(-1),
  });
  assert.equal(closed.length, 0);
  assert.ok(closest < 0.15 && rows.some((r) => !r.shown && r.offset < 0.15));
  assert.ok(nearest > 1.3);
  assert.ok(rows.at(-1).shown && rows.at(-1).offset > 3.5);
  assert.ok(await page.locator('.street-ui button').filter({ hasText: 'First person' }).count());
});
