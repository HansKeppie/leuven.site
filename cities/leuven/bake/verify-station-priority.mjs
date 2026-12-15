import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { stationJunction } from '../../../shared/martelarenplein.ts';

await streetWalk('station-priority', async ({ page, arrive, shot }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await arrive({ x: 1002, z: -158 }, stationJunction, () => window.scene.getObjectByName('cycling'), true);
  await page.evaluate(() => {
    const engine = window.lb.e, post = engine.post, render = post.render;
    engine.manual = true;
    window.clock = performance.now();
    post.render = function (scene, camera, ...args) {
      if (!window.capture) return;
      const side = camera.clone();
      side.position.set(990, camera.position.y + 25, -151);
      side.lookAt(994, camera.position.y - 1.6, -146);
      side.updateMatrixWorld(true);
      return render.call(this, scene, side, ...args);
    };
  });

  // Follow the bus gap. A car on Bondgenotenlaan waits for an outbound
  // bicycle, a second car approaches from the ring and a cyclist joins
  // from the avenue behind the first car.
  const frames = [];
  for (const [label, count] of [['waiting', 87], ['first', 27], ['second', 42], ['bicycle', 41], ['clear', 42]]) {
    frames.push(...await page.evaluate(({ count, centre }) => {
      const rows = [];
      for (let i = 0; i < count; i++) {
        window.capture = i === count - 1;
        window.lb.e.frame(0.1, window.clock += 100);
        const row = [];
        for (const a of window.scene.children) {
          if (a.name !== 'cycling' && a.name !== 'driving') continue;
          const x = a.position.x - centre.x, z = a.position.z - centre.z;
          row.push({
            id: a.id, bike: a.name === 'cycling', visible: a.visible,
            east: 0.968 * x - 0.251 * z, south: 0.251 * x + 0.968 * z, yaw: a.rotation.y,
          });
        }
        rows.push(row);
      }
      return rows;
    }, { count, centre: stationJunction }));
    await shot(label);
  }

  const participants = (row) => [
    row.find((a) => !a.bike && Math.abs(a.east + 8.5) < 0.05 && Math.abs(a.south - 1.43) < 0.2),
    row.find((a) => !a.bike && Math.abs(a.east - 1.43) < 0.3 && a.south > 8.3 && a.south < 20),
    row.find((a) => a.bike && a.east < -12 && a.east > -21 && Math.abs(a.south - 2.41) < 0.4),
  ];
  const start = frames.findIndex((row) => participants(row).every((a) => a?.visible));
  assert.ok(start >= 0, 'No queue on the two approaches');
  const west = (p) => -p.east, south = (p) => p.south;
  const ids = participants(frames[start]).map((a) => a.id);
  const passages = ids.map((id, i) => {
    const inbound = i === 1 ? south : west, outbound = i === 1 ? west : south;
    let entered, cleared, held = 0, longest = 0, peak = 0, prev;
    for (let f = start; f < frames.length; f++) {
      const p = frames[f].find((a) => a.id === id);
      assert.ok(p?.visible, 'Lost a traveller before the exit');
      if (prev) {
        const d = Math.hypot(p.east - prev.east, p.south - prev.south);
        assert.ok(d < (p.bike ? 0.55 : 0.95));
        peak = Math.max(peak, d);
        held = d < 0.001 ? held + 1 : 0;
        longest = Math.max(longest, held);
        assert.ok(Math.acos(Math.cos(p.yaw - prev.yaw)) < 0.13);
      }
      prev = p;
      if (inbound(p) < 8.2) entered ??= f;
      if (outbound(p) > 8.2) cleared ??= f;
      if (outbound(p) > 15) return { entered, cleared, longest, peak, exit: f };
    }
    assert.fail('A traveller did not leave the junction');
  });
  console.log({ start, passages });
  for (const p of passages) {
    assert.ok(p.longest >= 3 && p.longest < 100);
    assert.ok(p.cleared > p.entered && p.exit > p.cleared);
  }
  for (const i of [1, 2]) {
    const gap = passages[i].entered - passages[i - 1].cleared;
    assert.ok(gap > 0 && gap <= 15, 'Wait for clearance, then enter within 1.5 s');
  }
});
