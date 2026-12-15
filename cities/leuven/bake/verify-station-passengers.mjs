import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { playableGrid } from '../tests/playableGrid.ts';
import { clearPath } from '../../../shared/game.ts';
import { stationPassengers, platformWait } from '../../../web/src/game/stationPassengers.ts';

const nav = playableGrid();
const door = stationPassengers.at(0), stop = stationPassengers.at(platformWait);
const end = stationPassengers.at(stationPassengers.length);
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
await streetWalk('station-passengers', async ({ page, arrive, shot }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await arrive({ x: 1022, z: -191 }, door, () => window.scene.children.some((a) => a.userData.stationPassenger), true);
  await page.evaluate(() => {
    const e = window.lb.e, post = e.post, render = post.render;
    e.manual = true;
    window.clock = performance.now();
    window.first = window.scene.children.find((a) => a.userData.stationPassenger);
    post.render = function (scene, camera, ...args) {
      if (!window.capture) return;
      const { x, y, z } = window.first.position, side = camera.clone();
      side.position.set(x - 5, y + 9, z + 4);
      side.lookAt(x, y, z);
      side.updateMatrixWorld(true);
      return render.call(this, scene, side, ...args);
    };
  });

  // Track each individual through the wait and into the ordinary square
  // crowd. Record actual visibility and position even between captures.
  const tracks = new Map(), finished = [];
  let peak = 0, frames = 0;
  for (let block = 0; block < 60 && finished.length < 10; block++) {
    const label = { 0: 'door', 8: 'diagonal', 15: 'platform', 18: 'return' }[block];
    const rows = await page.evaluate((capture) => {
      const samples = [];
      for (let i = 0; i < 50; i++) {
        window.capture = capture && i === 49;
        window.lb.e.frame(0.1, window.clock += 100);
        samples.push(window.scene.children.filter((a) => a.name === 'walking')
          .map(({ id, position: { x, z }, visible, userData }) => ({ id, x, z, visible, trip: !!userData.stationPassenger })));
      }
      return samples;
    }, !!label);
    if (label) await shot(label);
    for (const row of rows) {
      frames++;
      for (const q of row) {
        if (!q.trip || tracks.has(q.id)) continue;
        assert.ok(distance(q, door) < 5, 'Started outside the station hall');
        tracks.set(q.id, { prev: q, wait: 0 });
      }
      for (const [id, track] of tracks) {
        const q = row.find((a) => a.id === id);
        assert.ok(q?.visible, 'Lost a traveller at frame ' + frames);
        assert.ok(nav.positionOpen(q) && clearPath(nav, track.prev, q, 0.02), 'Walked into shelter or fixture');
        const step = distance(q, track.prev);
        peak = Math.max(peak, step);
        if (distance(q, stop) < 0.08 && step < 0.001) track.wait++;
        if (!q.trip) {
          assert.ok(distance(q, end) < 0.18 && track.wait >= 58);
          tracks.delete(id);
          finished.push(track.wait);
        }
        track.prev = q;
      }
    }
  }
  console.log({ frames, arrivals: finished.length, waits: finished, peak });
  assert.ok(finished.length >= 10 && peak < 0.15);
});
