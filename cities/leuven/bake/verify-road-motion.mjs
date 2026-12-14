import { playerViews } from './playerViews.mjs';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';

await playerViews('road-motion', async ({ enter, out }) => {
  // The mix of bodies depends on where pedestrians and vehicles enter view.
  const totals = {};
  for (const drop of ['985,-160,-2.25', '979,-127,2.04', '1012,-157,1.3', '966,-150,-1.82']) {
    const page = await enter(drop);
    const { photos, stats } = await page.evaluate((stats) => {
      const engine = window.lb.e,
        draw = engine.post.render;
      const photos = {},
        previous = new WeakMap();
      let frame = 0;
      engine.manual = true;
      engine.post.render = function (scene, cam, ...args) {
        for (const car of scene.children) {
          if (
            !car.visible ||
            car.name !== 'driving' ||
            Math.hypot(car.position.x - 996.05, car.position.z + 151.19) > 46
          )
            continue;
          const [body, ...tyres] = car.children;
          if (tyres.length !== 4) throw Error('Missing tyre');
          const name = body.name;
          const row = (stats[name] ??= {
            frames: 0,
            turn: 0,
            stop: 0,
            restart: 0,
            error: 0,
            yaw: 0,
            centre: 0,
            creep: 0,
          });
          const last = previous.get(car);
          const wheels = tyres.map((w) => ({
            p: w.getWorldPosition(cam.position.clone()),
            spin: w.rotation.z,
            angle: w.rotation.y,
          }));
          const next = { frame, wheels, p: car.position.clone(), heading: car.rotation.y, rolling: false, dwell: 0 };
          previous.set(car, next);
          if (last?.frame !== frame - 1) continue;
          row.frames++;
          const ds = Math.hypot(next.p.x - last.p.x, next.p.z - last.p.z);
          const yaw = Math.abs(next.heading - last.heading);
          row.yaw = Math.max(row.yaw, yaw);
          for (const [i, w] of wheels.entries()) {
            const b = last.wheels[i];
            if (ds < 1e-6) row.creep = Math.max(row.creep, yaw, Math.abs(w.spin - b.spin), Math.abs(w.angle - b.angle));
            else {
              // Height samples can change when a tile finishes loading.
              const length = (b.spin - w.spin) * 0.326;
              row.error = Math.max(
                row.error,
                Math.hypot(w.p.x - b.p.x, w.p.z - b.p.z) - length,
                length - w.p.distanceTo(b.p),
              );
            }
          }
          const steer = Math.max(...wheels.map((w) => Math.abs(w.angle)));
          if (steer > 0.1) {
            const centre = (w) => (2 * w.position.x) / Math.tan(w.rotation.y) - w.position.z;
            row.centre = Math.max(row.centre, Math.abs(centre(tyres[0]) - centre(tyres[1])));
          }
          next.rolling = last.rolling || ds > 0.12;
          next.dwell = ds < 1e-6 && next.rolling ? last.dwell + 1 : 0;
          if (last.dwell >= 4 && ds > 1e-6) row.restart++;
          let action;
          if (steer > 0.21 && ds > 0.075) {
            row.turn++;
            if (row.turn === 1) action = 'turn';
          }
          if (next.dwell >= 4) {
            row.stop++;
            if (row.stop === 1) action = 'stop';
          }
          if (!action) continue;
          const key = name.replace(' ', '-') + '-' + action;
          const view = cam.clone(),
            local = (x, y, z) => car.localToWorld(cam.position.clone().set(x, y, z));
          view.position.copy(action === 'turn' ? local(4.5, 1.26, 4.6) : local(-3.7, 1.12, -5.7));
          view.lookAt(local(0, 0.84, 0));
          view.fov = 52;
          view.updateProjectionMatrix();
          view.updateMatrixWorld(true);
          draw.call(this, scene, view, ...args);
          photos[key] = engine.canvas.toDataURL('image/jpeg', 0.94);
        }
      };
      const now = performance.now();
      try {
        for (frame = 0; frame < 1900; frame++) {
          engine.frame(0.05, now + 50 * frame);
          if (Object.keys(stats).length === 4 && Object.values(stats).every((r) => r.restart && r.stop && r.turn))
            break;
        }
      } finally {
        engine.manual = false;
        engine.post.render = draw;
      }
      return { photos, stats };
    }, totals);
    await page.close();
    Object.assign(totals, stats);
    for (const [k, v] of Object.entries(photos))
      await writeFile(join(out, k + '.jpg'), Buffer.from(v.split(',')[1], 'base64'));
    console.table(stats);
    if (Object.keys(stats).length === 4 && Object.values(stats).every((r) => r.restart && r.stop && r.turn)) break;
  }
  for (const name of ['Car 1', 'Car 2', 'Car 3', 'Van']) {
    const s = totals[name];
    assert.ok(s?.turn && s.stop && s.restart, name + ' turn, wait and pull away');
    assert.ok(
      s.error < 0.0001 && s.centre < 0.0001 && s.creep === 0 && s.yaw < 0.058,
      name + ' tyre contact and steering',
    );
  }
});
