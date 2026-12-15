import assert from 'node:assert/strict';
import { zebraLocal } from '../../../shared/rector.ts';
import { streetWalk } from './streetWalk.mjs';

// Observe regular free roam. No injected actors or changes to street
// routes. Use the recorder clock to include slow approaches and queues.
await streetWalk('rector-traffic', async ({ page, arrive, shot }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await arrive({ x: 214.8, z: 46.5 }, { x: 204, z: 55.98 }, () =>
    window.scene.getObjectByName('Rector crossing signs')?.count === 2 && window.scene.getObjectByName('cycling'), true);
  await shot('sign');
  await page.evaluate(() => {
    const engine = window.lb.e, post = engine.post, draw = post.render;
    engine.manual = true;
    window.clock = performance.now();
    post.render = function (scene, camera, ...args) {
      if (!window.capture) return;
      const side = camera.clone();
      side.position.set(213, camera.position.y + 13, 61);
      side.lookAt(204, camera.position.y - 1.6, 55.98);
      side.updateMatrixWorld(true);
      return draw.call(this, scene, side, ...args);
    };
  });

  const tracks = new Map(), complete = new Map();
  let frames = 0, groups = 0, closest = Infinity, queued = false;
  for (let block = 0; block < 60; block++) {
    const samples = await page.evaluate(() => {
      const rows = [];
      for (let i = 0; i < 200; i++) {
        window.capture = i === 199;
        window.lb.e.frame(0.1, window.clock += 100);
        const row = [];
        for (const actor of window.scene.children) {
          const { x, z } = actor.position;
          if (Math.hypot(x - 204, z - 55.98) > 22 || !/^(walking|cycling|driving|Bus )/.test(actor.name)) continue;
          row.push({ id: actor.id, kind: actor.name, x, z, yaw: actor.rotation.y, visible: actor.visible });
        }
        rows.push(row);
      }
      return rows;
    });
    let waiting = 0;
    for (const row of samples) {
      frames++;
      const walkers = row.filter((p) => {
        const { along, across } = zebraLocal(p);
        return p.kind === 'walking' && Math.abs(along) < 1.55 && Math.abs(across) < 4.1;
      });
      if (walkers.length > 1) groups++;
      waiting = 0;
      for (const p of row) {
        if (p.kind === 'walking') continue;
        const bus = p.kind.startsWith('Bus '), cycle = p.kind === 'cycling';
        const length = bus ? 6.15 : cycle ? 1.05 : 2.55, width = bus ? 1.28 : cycle ? 0.36 : 1.05;
        const heading = bus ? p.yaw : p.yaw + Math.PI / 2;
        for (const w of walkers) {
          const dx = w.x - p.x, dz = w.z - p.z;
          const end = Math.abs(dx * Math.sin(heading) + dz * Math.cos(heading)) - length;
          const side = Math.abs(dx * Math.cos(heading) - dz * Math.sin(heading)) - width;
          const gap = Math.hypot(Math.max(0, end), Math.max(0, side));
          assert.ok(gap > 0.25, JSON.stringify({ frames, p, w, gap }));
          closest = Math.min(closest, gap);
        }
        const { along, across } = zebraLocal(p);
        const t = tracks.get(p.id) ?? { wait: 0 };
        const distance = Math.abs(along) - length;
        const stopped = t.frame === frames - 1 && Math.hypot(p.x - t.x, p.z - t.z) < 0.001;
        if (t.frame !== frames - 1 || !p.visible) {
          t.wait = 0;
          t.holding = false;
        }
        if (Math.abs(across) < 4.1 && p.visible) {
          if (distance > 7 && !stopped) t.entry = Math.sign(along);
          // Count the lead vehicle at the line. A second vehicle may
          // still draw up behind it while pedestrians use the zebra.
          const line = t.entry < 0 ? 2.45 : cycle ? 3.9 : 6.7;
          if (t.entry && distance > 1.26 && distance < line + 0.1 && walkers.length && stopped) {
            t.wait++;
            // Joining a new street segment can cost one still frame.
            if (t.wait >= 3) t.holding = true;
            waiting++;
          }
          if (!stopped && !t.holding && t.wait < 3) t.wait = 0;
          if (t.holding && !walkers.length) t.holding = false;
          if (t.holding) assert.ok(stopped && distance > 1.26, 'Early departure ' + JSON.stringify({ frames, p, t, distance, walkers }));
          if (t.wait >= 3 && along * t.entry < -length - 1.26) complete.set(p.id, bus ? 'bus' : p.kind);
        }
        Object.assign(t, p, { frame: frames });
        tracks.set(p.id, t);
      }
    }
    if (waiting && !queued) {
      queued = true;
      await shot('waiting');
    }
    const buses = [...complete.values()].filter((kind) => kind === 'bus').length;
    if (complete.size >= 20 && buses >= 4 && groups && queued) {
      await shot('crossing');
      console.log({ frames, arrivals: complete.size, buses, groupFrames: groups, closest });
      return;
    }
  }
  console.log([...tracks.values()].filter((p) => p.frame === frames).map((p) =>
    [p.id, p.kind, ...Object.values(zebraLocal(p)).map((x) => x.toFixed(2)), p.wait]));
  assert.fail('Only ' + complete.size + ' complete arrivals');
});
