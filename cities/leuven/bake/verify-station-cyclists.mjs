import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { bikeGap } from './stationBikes.ts';
import { stationJunction } from '../../../shared/martelarenplein.ts';

await streetWalk('station-cyclists', async ({ page, arrive, shot }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await arrive({ x: 1002, z: -158 }, stationJunction, () => window.scene.getObjectByName('cycling'), true);
  await page.evaluate(() => {
    const engine = window.lb.e, post = engine.post, render = post.render;
    engine.manual = true;
    window.clock = performance.now();
    post.render = function (scene, camera, ...args) {
      if (!window.capture) return;
      const side = camera.clone();
      side.position.set(986, camera.position.y + 18, -150);
      side.lookAt(994, camera.position.y - 1.6, -146);
      side.updateMatrixWorld(true);
      return render.call(this, scene, side, ...args);
    };
  });

  const tracks = new Map();
  for (const [label, count] of [['approach', 5], ['bend', 40], ['departure', 145]]) {
    const frames = await page.evaluate((count) => {
      const samples = [];
      for (let i = 0; i < count; i++) {
        window.capture = i === count - 1;
        window.lb.e.frame(0.1, window.clock += 100);
        const row = [];
        for (const a of window.scene.children) {
          if (a.name !== 'cycling') continue;
          const { x, z } = a.position;
          const wheels = ['Front wheel', 'Rear wheel'].map((name) => {
            const hub = a.getObjectByName(name).getWorldPosition(a.position.clone());
            return { x: hub.x, z: hub.z };
          });
          row.push({ id: a.id, x, z, wheels, yaw: a.rotation.y, visible: a.visible });
        }
        samples.push(row);
      }
      return samples;
    }, count);
    await shot(label);
    for (const row of frames) for (const p of row) {
      const x = p.x - stationJunction.x, z = p.z - stationJunction.z;
      const east = x * 0.968 - z * 0.251, south = x * 0.251 + z * 0.968;
      if (!tracks.has(p.id)) tracks.set(p.id, []);
      tracks.get(p.id).push({ ...p, east, south });
    }
  }

  const legs = [
    [(p) => p.east < -12 && Math.abs(p.south - 2.41) < 0.4,
      (p) => p.south > 18 && Math.abs(p.east + 2.41) < 0.4],
    [(p) => p.south > 12 && Math.abs(p.east - 2.41) < 0.4,
      (p) => p.east < -18 && Math.abs(p.south + 2.41) < 0.4],
  ];
  const paths = legs.map(([start, end]) => {
    const t = [...tracks.values()].find((track) => start(track[0]) && track.some(end));
    assert.ok(t, 'No cyclist finished this turn');
    return t.slice(0, t.findIndex(end) + 1);
  });
  const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  let nearest = Infinity, parked = Infinity, step = 0, turn = 0;
  const wheels = paths.map((track) => track.flatMap((p, i) => {
    assert.ok(p.visible);
    for (const hub of p.wheels) parked = Math.min(parked, bikeGap(hub));
    if (i) {
      const prev = track[i - 1];
      for (const j of [0, 1]) step = Math.max(step, distance(p.wheels[j], prev.wheels[j]));
      turn = Math.max(turn, Math.acos(Math.cos(p.yaw - prev.yaw)));
    }
    return p.wheels;
  }));
  // Compare whole tracks, including points reached at different times.
  for (const a of wheels[0]) for (const b of wheels[1]) nearest = Math.min(nearest, distance(a, b));
  console.log({ frames: paths.map((t) => t.length), parked, nearest, step, turn });
  assert.ok(parked > 1.4 && nearest > 4.5);
  assert.ok(step < 0.55 && turn < 0.13);
});
