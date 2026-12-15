import assert from 'node:assert/strict';
import { tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { clearPath } from '../../../shared/game.ts';
import { playableGrid } from '../tests/playableGrid.ts';
import { streetWalk } from './streetWalk.mjs';

// The right side of the rider faces an occupied rack on Martelarenplein.
const start = { x: 977.748, z: -150.626 };
const yaw = 0.248 + Math.PI / 2;
const nav = playableGrid();
const height = readStreetGround(tilesDir());
await streetWalk('bike-dismount', async ({ page, arrive, position, shot }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await arrive(start, { x: start.x - Math.sin(yaw), z: start.z - Math.cos(yaw) }, undefined, true);
  await page.keyboard.press('v');
  await page.keyboard.press('h');
  const ride = async () => {
    await page.keyboard.press('c');
    await page.waitForSelector('.street-head span:text("Cycling")');
    await page.waitForFunction(() => window.scene.getObjectByName('Leuven · city bike')?.visible);
  };
  await ride();
  const bike = await position();
  assert.ok(Math.hypot(start.x - bike.x, start.z - bike.z) < 0.05);
  await shot('racks');
  await page.keyboard.press('c');
  await page.waitForSelector('.street-head span:text("Free roam")');
  const stop = await position();
  assert.ok(stop.z > bike.z + 0.6 && clearPath(nav, bike, stop, 0.02));
  await page.waitForFunction(() => window.scene.getObjectByName('Local player')?.getObjectByName('CanvasCourtShoes'));
  await page.waitForTimeout(600);
  await shot('feet');
  const soles = await page.evaluate(() => {
    const player = window.scene.getObjectByName('Local player');
    const shoes = player.getObjectByName('CanvasCourtShoes');
    const vertex = player.position.clone();
    const left = player.getObjectByName('ikfootL').getWorldPosition(vertex.clone());
    const right = player.getObjectByName('ikfootR').getWorldPosition(vertex.clone());
    const lowest = [null, null];
    for (let i = 0; i < shoes.geometry.attributes.position.count; i++) {
      shoes.getVertexPosition(i, vertex).applyMatrix4(shoes.matrixWorld);
      const side = vertex.distanceToSquared(left) < vertex.distanceToSquared(right) ? 0 : 1;
      if (!lowest[side] || vertex.y < lowest[side].y) lowest[side] = vertex.clone();
    }
    return lowest;
  });
  const gaps = soles.map((p) => {
    assert.ok(p && clearPath(nav, stop, p, 0.02));
    return p.y - height(p.x, p.z);
  });
  console.log({ bike, stop, gaps });
  assert.ok(gaps.every((gap) => Math.abs(gap) < 0.04));
  await ride();
  await shot('remount');
});
