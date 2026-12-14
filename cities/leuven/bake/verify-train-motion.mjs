import { join } from 'node:path';
import { writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { playerViews } from './playerViews.mjs';
import { stationDoor } from '../../../shared/spoorlijn.ts';

// Follow the complete journey with no time skip. Change only the render
// camera for the detail views and leave both trains on the normal clock.
await playerViews('train-motion', async ({ enter, out }) => {
  const page = await enter([stationDoor.x, stationDoor.z, stationDoor.yaw].join(','));
  await page.setViewportSize({ width: 1060, height: 670 });
  await page.waitForFunction(() => window.trial.scene.getObjectByName('Gewelf'));
  await page.keyboard.press('e');
  await page.waitForFunction(() => window.trial.scene.getObjectByName('Desiro')?.visible);
  await page.evaluate(() => {
    const t = window.trial,
      engine = window.lb.e,
      draw = engine.post.render;
    const train = t.scene.getObjectByName('Desiro'),
      other = train.getObjectByName('Counter train');
    const cars = [1, 2, 3].map((i) => train.getObjectByName('Coach ' + i));
    const steps = cars.flatMap((c) => c.getObjectsByProperty('name', 'Trede'));
    const doors = cars.flatMap((c) => c.children.filter((m) => m.name.startsWith('Schuifdeur')));
    const previous = new WeakMap();
    t.shots = {};
    const data = (t.data = {
      frames: 0,
      turn: 0,
      roll: 0,
      pass: 0,
      drift: 0,
      openMoving: 0,
      open: [0, 0],
      axles: 0,
      turnStep: 0,
    });
    const local = (obj, x, y, z) => obj.localToWorld(obj.position.clone().set(x, y, z));
    let lastX = cars[1].position.x;
    engine.post.render = function (scene, cam, ...args) {
      let shot,
        view = cam;
      const take = (name, obj, from, to, fov = 48) => {
        if (shot || t.shots[name]) return;
        shot = name;
        view = cam.clone();
        view.position.copy(local(obj, ...from));
        view.lookAt(local(obj, ...to));
        view.fov = fov;
        view.updateProjectionMatrix();
        view.updateMatrixWorld(true);
      };
      const { x, z } = cars[1].position;
      const moving = Math.abs(lastX - x) > 1e-6;
      lastX = x;
      data.frames++;
      if (other.visible) data.pass++;
      const station = x < 0 ? 1 : 0,
        side = station ? -1 : 1;
      const open = steps.filter((s) => side * s.position.z > 1.5).length;
      const apart = doors.filter(
        (q) => side * q.position.z > 1.64 && Math.abs(Math.abs(q.position.x) - 7.318) > 0.9,
      ).length;
      if (moving && (open || apart)) data.openMoving++;
      if (open === 6 && apart === 12) {
        data.open[station]++;
        if (station === 0) take('leuven', cars[1], [5.3, 1.63, 3.8], [7.28, 1.34, 1.55], 55);
        else take('heverlee', cars[0], [-5.4, 1.27, -3.76], [-7.3, 1.3, -1.55], 53);
      }
      const all = other.visible ? [...cars, ...other.children] : cars;
      for (const car of all) {
        const frames = car.getObjectsByProperty('name', 'Draaistel');
        if (frames.length !== 2) throw Error('Missing bogie');
        for (const frame of frames) {
          data.turn = Math.max(data.turn, Math.abs(frame.rotation.y));
          if (frame.children.length !== 2) throw Error('Missing wheelset');
          for (const w of frame.children) {
            const p = local(frame, w.position.x, 0, 0);
            const prev = previous.get(w);
            if (prev) {
              const d = p.distanceTo(prev.p),
                spin = Math.abs(w.rotation.z - prev.roll) * 0.415;
              data.drift = Math.max(data.drift, Math.abs(d - spin));
              data.turnStep = Math.max(data.turnStep, Math.abs(frame.rotation.y - prev.angle));
              data.roll += spin;
              data.axles++;
            }
            previous.set(w, { p, roll: w.rotation.z, angle: frame.rotation.y });
          }
        }
      }
      if (z > -39 && z < -15) take('join', cars[1], [11.3, 2.4, 5.56], [12.25, 2.14, 0], 51);
      if (z > 448 && z < 480) take('whole', cars[1], [-13, 26, -59], [0, 2, 0], 49);
      if (z > 859 && z < 886) {
        take('axle', cars[1], [6.68, 0.37, 2.94], [7.83, 0.458, 0.68], 39);
        take('chassis', cars[1], [7.85, 0.56, 4.27], [8.05, 0.554, 0.95], 42);
      }
      if (z > 900 && z < 920) take('outside', cars[1], [13.62, 1.65, -4.31], [12.28, 1.96, 0], 56);
      if (other.visible && other.children[1].position.distanceTo(cars[1].position) < 28)
        take('crossing', cars[1], [33, 11, 17], [2, 1.5, 2], 55);
      if (x < -360 && x > -370) take('arrival', cars[2], [18, 2.69, -5.7], [9, 1.6, -0.9], 54);
      const result = draw.call(this, scene, view, ...args);
      if (shot) t.shots[shot] = engine.canvas.toDataURL('image/jpeg', 0.945);
      return result;
    };
  });
  const wait = (f) => page.waitForFunction(f, null, { timeout: 210000 });
  try {
    await wait(() => window.trial.shots.leuven);
    await page.keyboard.press('e');
    await wait(() => window.trial.data.open[1] > 4);
  } finally {
    const shots = await page.evaluate(() => window.trial.shots);
    for (const [name, url] of Object.entries(shots))
      await writeFile(join(out, name + '.jpg'), Buffer.from(url.split(',')[1], 'base64'));
    console.log(Object.keys(shots), await page.evaluate(() => window.trial.data));
  }
  const data = await page.evaluate(() => window.trial.data);
  assert.ok(data.frames > 1200 && data.pass > 100 && data.roll > 39000);
  assert.ok(data.drift < 0.001 && data.turn > 0.02 && data.turnStep < 0.045);
  assert.equal(data.openMoving, 0);
  for (const key of ['leuven', 'join', 'whole', 'axle', 'chassis', 'outside', 'crossing', 'arrival', 'heverlee'])
    assert.ok(await page.evaluate((k) => !!window.trial.shots[k], key), key);
});
