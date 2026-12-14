import { join } from 'node:path';
import { writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { playerViews } from './playerViews.mjs';
import { tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';

// Stay on the pavement until the bus opens both doors, then board and
// look back at the front axle as the driver steers towards Dirk Boutslaan.
await playerViews('bus-motion', async ({ enter, out }) => {
  const page = await enter('49.34,-17.87,-2.61');
  await page.evaluate(() => {
    const t = window.trial,
      engine = window.lb.e,
      draw = engine.post.render;
    t.rows = [];
    t.shots = {};
    engine.post.render = function (scene, cam, ...args) {
      const bus = (t.bus ??= scene.children.find(
        (b) => b.visible && b.name.startsWith('Bus 4a · Wijgmaal') && b.position.distanceTo(t.player.position) < 47,
      ));
      if (!bus?.visible) return draw.call(this, scene, cam, ...args);
      const local = (x, y, z) => bus.localToWorld(cam.position.clone().set(x, y, z));
      const [a, b] = ['DoorFront', 'DoorBack'].map((name) => bus.getObjectByName(name).position);
      const wheels = ['FrontLeft', 'FrontRight', 'RearLeft', 'RearRight'].map((s) => {
        const mesh = bus.getObjectByName('Tyre' + s);
        return {
          p: mesh.getWorldPosition(cam.position.clone()).toArray(),
          spin: mesh.rotation.x,
          steer: mesh.rotation.y,
        };
      });
      const aboard = !!bus.getObjectByName('Passengers');
      const d = bus.position.distanceTo(t.player.position);
      const points = [-4.49, 0.47].flatMap((z) =>
        [a, b].flatMap((door, i) =>
          [-0.3, 0, 0.3].map((dz) => local(1.236 + door.x, 0.366, z + (i ? 1 : -1) * 0.313 + door.z + dz).toArray()),
        ),
      );
      t.rows.push({
        p: bus.position.toArray(),
        wheels,
        points,
        door: b.z,
        symmetric: a.x === b.x && a.z === -b.z,
        aboard,
      });
      let view = cam,
        shot;
      const take = (label, from, to, fov = 52) => {
        if (t.shots[label]) return;
        shot = label;
        view = cam.clone();
        view.position.copy(local(...from));
        view.lookAt(local(...to));
        view.fov = fov;
        view.updateProjectionMatrix();
        view.updateMatrixWorld(true);
      };
      if (!aboard) {
        if (d > 11 && d < 15) take('arrival', [5.5, 1.3, -10.9], [0, 1.24, -3.65]);
        if (d < 9 && b.z === 0) take('rolling', [3.65, 0.53, -4.47], [1.08, 0.54, -3.1], 39);
        if (b.z > 0.08 && b.z < 0.52) take('sliding', [4.8, 1.29, -3.85], [1.2, 1.31, -4.45]);
        if (b.z > 0.6) take('open', [5.72, 2.93, -1.9], [1, 1.38, -2.01], 78);
      } else {
        if (b.z > 0.12 && b.z < 0.58) take('closing', [4.85, 0.94, 0.06], [1.15, 1.13, 0.45]);
        if (b.z === 0 && bus.position.x > 28) take('departure', [3.35, 0.64, 4.52], [1.13, 0.54, 3.04], 39);
        if (Math.abs(wheels[0].steer) > 0.27) {
          if (!t.shots.bend) take('bend', [4.24, 1.54, -8.83], [0.4, 1.3, -3.37]);
          else take('steering', [3.15, 0.42, -5.7], [1.11, 0.58, -3.05], 36);
        }
        if (b.z > 0.59 && bus.position.x < -100) take('next', [4.3, 0.75, -3.15], [1.22, 1.12, -4.34], 54);
      }
      const result = draw.call(this, scene, view, ...args);
      if (shot) t.shots[shot] = engine.canvas.toDataURL('image/jpeg', 0.94);
      return result;
    };
  });
  const wait = (f) => page.waitForFunction(f, null, { timeout: 80000 });
  try {
    await wait(() => window.trial.shots.open);
    await page.keyboard.press('e');
    await wait(() => window.trial.shots.next);
  } finally {
    const shots = await page.evaluate(() => window.trial.shots);
    for (const [name, url] of Object.entries(shots))
      await writeFile(join(out, name + '.jpg'), Buffer.from(url.split(',')[1], 'base64'));
    console.log(Object.keys(shots));
  }
  const rows = await page.evaluate(() => window.trial.rows);
  const floor = readStreetGround(tilesDir());
  let error = 0,
    gap = 0,
    clearance = Infinity,
    turn = 0,
    dwell = 0,
    depart = 0,
    steerStep = 0;
  const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i],
      last = rows[i - 1];
    assert.ok(row.symmetric);
    const ds = distance(row.p, last.p);
    if (row.door > 0.0001) {
      for (const [x, y, z] of row.points) clearance = Math.min(clearance, y - floor(x, z));
      if (last.door > 0) assert.ok(ds < 0.001);
      dwell++;
    }
    if (dwell > 0 && ds > 0.02) depart++;
    for (const [j, w] of row.wheels.entries()) {
      const [x, y, z] = w.p,
        b = last.wheels[j];
      error = Math.max(error, Math.abs((b.spin - w.spin) * 0.49 - distance(w.p, b.p)));
      gap = Math.max(gap, Math.abs(y - 0.49 - floor(x, z)));
      turn = Math.max(turn, Math.abs(w.steer));
      steerStep = Math.max(steerStep, Math.abs(w.steer - b.steer));
    }
  }
  console.log({ frames: rows.length, error, gap, clearance, turn, dwell, depart, steerStep });
  assert.ok(dwell > 30 && depart > 100 && turn > 0.27 && steerStep < 0.32);
  assert.ok(error < 0.001 && gap < 0.025 && clearance > 0.12);
  for (const key of ['arrival', 'rolling', 'sliding', 'open', 'closing', 'departure', 'bend', 'steering', 'next'])
    assert.ok(await page.evaluate((k) => !!window.trial.shots[k], key), key);
});
