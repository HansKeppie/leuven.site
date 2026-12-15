import { join } from 'node:path';
import { writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { playerViews } from './playerViews.mjs';
import { boarding, wheel } from '../../../shared/kerstmarkt.ts';

// Normal game time and controls. Sample in cabin coordinates so a bad
// attachment cannot hide behind movement of the wheel or the camera.
await playerViews('wheel-motion', async ({ enter, out }) => {
  const page = await enter([boarding.x, boarding.z, boarding.yaw].join(',') + '&kerstmarkt=1');
  await page.setViewportSize({ width: 980, height: 675 });
  const wait = (f) => page.waitForFunction(f, null, { timeout: 75000 });
  await wait(
    () =>
      window.trial.scene.getObjectsByProperty('name', 'Wensmolenreiziger').filter((r) => r.getObjectByName('ikfootR'))
        .length === 4,
  );
  await page.evaluate(({ u }) => {
    const t = window.trial,
      engine = window.lb.e,
      draw = engine.post.render;
    const root = t.scene.getObjectByName('Leuvense Kerstmarkt');
    const axle = root.getObjectByName('Reuzenrad'),
      tubs = root.children.filter((c) => c.name === 'Gondel');
    const party = tubs.flatMap((tub) => {
      const rider = tub.getObjectByName('Wensmolenreiziger');
      return rider
        ? [
            {
              tub,
              rider,
              bones: ['pelvis', 'ikfootL', 'ikfootR', 'ikhandL', 'ikhandR'].map((n) => rider.getObjectByName(n)),
            },
          ]
        : [];
    });
    let last = axle.rotation.z,
      distance = 0;
    const result = (t.check = { frames: 0, turn: 0, drift: 0, eye: 0, peak: 0, step: 0, braking: 0, restart: 0 });
    t.shots = {};
    const rolls = tubs.map((tub) => tub.rotation.z);
    engine.post.render = function (scene, cam, ...args) {
      const p = cam.position.clone();
      const delta = axle.rotation.z - last;
      last = axle.rotation.z;
      distance += delta < -Math.PI ? delta + Math.PI * 2 : delta;
      if (!t.riding) {
        // Share a cabin with a passenger so we can inspect both views.
        t.ready = party.find(({ tub }) => tub.position.y < axle.position.y && Math.abs(tub.position.x - u) < 0.42);
        return draw.call(this, scene, cam, ...args);
      }
      result.turn = distance - t.start;
      result.frames++;
      for (const [i, tub] of tubs.entries()) {
        result.step = Math.max(result.step, Math.abs(rolls[i] - tub.rotation.z));
        rolls[i] = tub.rotation.z;
      }
      const swing = Math.max(...rolls.map(Math.abs));
      result.peak = Math.max(result.peak, swing);
      if (t.phase === 'brake') result.braking = Math.max(result.braking, swing);
      if (t.phase === 'restart') result.restart = Math.max(result.restart, swing);
      for (const member of party) {
        for (const [i, bone] of member.bones.entries()) {
          const q = member.tub.worldToLocal(bone.getWorldPosition(p));
          member.base ??= [];
          member.base[i] ??= q.clone();
          result.drift = Math.max(result.drift, q.distanceTo(member.base[i]));
        }
      }
      const tub = t.riding.tub;
      const eye = tub.worldToLocal(p.copy(cam.position));
      if (Math.abs(eye.z + 0.46) < 0.01) {
        result.eye = Math.max(result.eye, Math.hypot(eye.x, eye.y + 1.13, eye.z + 0.46));
        result.aboard = (result.aboard || 0) + 1;
      }
      let shot,
        view = cam;
      const take = (label, from, to, fov = 48) => {
        if (shot || t.shots[label]) return;
        shot = label;
        if (!from) return;
        view = cam.clone();
        const point = (v) => tub.localToWorld(p.clone().fromArray(v));
        view.position.copy(point(from));
        view.lookAt(point(to));
        view.fov = fov;
        view.updateProjectionMatrix();
        view.updateMatrixWorld(true);
      };
      if (result.turn > 0.09) take('seat');
      if (result.turn > 0.55) take('rise', [-0.7, -1.31, 2.1], [0.1, -1.26, 0], 48);
      if (result.turn > 1.3) take('inside', [-0.83, -1.21, 0.04], [0.54, -1.32, 0], 57);
      if (t.phase === 'brake' && swing > 0.07) take('brake', [-1.85, -1.35, 3.8], [0, -1.32, 0], 44);
      if (t.phase === 'brake' && delta === 0 && swing < 0.002) take('stopped');
      if (t.phase === 'restart' && swing > 0.07) take('start', [1.35, -1.24, 2.9], [0, -1.37, 0], 45);
      if (result.turn > 4.5) take('descent', [-0.56, -1.45, -2.83], [0.11, -1.24, 0], 47);
      if (result.turn > 6.2) take('return', [0, -1.3, 3.8], [0, -1.28, 0], 48);
      const rendered = draw.call(this, scene, view, ...args);
      if (shot) t.shots[shot] = engine.canvas.toDataURL('image/jpeg', 0.94);
      return rendered;
    };
    t.startCheck = () => {
      t.riding = t.ready;
      t.start = distance;
      rolls.forEach((v, i) => (rolls[i] = tubs[i].rotation.z));
    };
  }, wheel);
  await wait(() => !!window.trial.ready);
  await page.evaluate(() => window.trial.startCheck());
  await page.keyboard.press('e');
  await wait(() => window.trial.check.turn > 2.91);
  const phase = (s) => page.evaluate((s) => (window.trial.phase = s), s);
  await phase('brake');
  await page.keyboard.press('z');
  await wait(() => !!window.trial.shots.stopped);
  await phase('restart');
  await page.keyboard.press('z');
  await wait(() => window.trial.check.turn > 2 * Math.PI);
  const { check, shots } = await page.evaluate(() => ({ check: window.trial.check, shots: window.trial.shots }));
  console.log(check, Object.keys(shots));
  for (const [key, url] of Object.entries(shots))
    await writeFile(join(out, key + '.jpg'), Buffer.from(url.split(',')[1], 'base64'));
  assert.ok(check.frames > 500 && check.aboard >= check.frames - 5);
  assert.ok(check.drift < 0.001 && check.eye < 0.001);
  assert.ok(check.braking > 0.07 && check.restart > 0.07 && check.peak < 0.11 && check.step < 0.02);
  assert.equal(Object.keys(shots).length, 8);
});
