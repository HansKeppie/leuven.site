import { join } from 'node:path';
import { writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { playerViews } from './playerViews.mjs';

// Start on foot, let line 1 pull away, and wait for the following 4a.
// Change the render camera for the detail views, never the pose or clock.
await playerViews('bus-driver', async ({ enter, out }) => {
  const page = await enter('49.34,-17.87,-2.61');
  await page.evaluate(() => {
    const t = window.trial,
      post = window.lb.e.post,
      draw = post.render;
    t.rows = [];
    t.failures = [];
    t.seen = new Map();
    t.shots = {};
    const save = (label) => {
      t.shots[label] = window.lb.e.canvas.toDataURL('image/jpeg', 0.94);
    };
    post.render = function (scene, cam, ...args) {
      let viewpoint = cam,
        shot = '';
      const player = t.player.position;
      for (const bus of scene.children) {
        if (!bus.visible || !bus.name.startsWith('Bus ')) continue;
        const drivers = bus.getObjectsByProperty('name', 'Chauffeur');
        const driver = drivers[0];
        if (drivers.length !== 1 || !driver.visible || !driver.getObjectByName('head') || driver.parent !== bus) {
          t.failures.push('empty or duplicate ' + bus.name);
          continue;
        }
        if (t.seen.has(bus) && t.seen.get(bus) !== driver) t.failures.push('replaced ' + bus.name);
        t.seen.set(bus, driver);
        const d = Math.hypot(bus.position.x - player.x, bus.position.z - player.z);
        const riders = bus.getObjectByName('Passengers');
        if (!t.bus && bus.name.startsWith('Bus 4a · Wijgmaal') && d < 140) t.bus = bus;
        if (!t.shots.leaving && bus.name.startsWith('Bus 1 · Heverlee') && d < 20) shot = 'leaving';
        if (t.bus !== bus) continue;
        const wheel = bus.getObjectByName('Stuur');
        const point = (name) => bus.worldToLocal(driver.getObjectByName(name).getWorldPosition(cam.position.clone()));
        const grip = (side) =>
          point('ikhand' + side)
            .sub(wheel.position)
            .applyQuaternion(wheel.quaternion.clone().invert())
            .toArray();
        const steer = 2 * Math.atan2(wheel.quaternion.y / 0.8, wheel.quaternion.w);
        const door = bus.getObjectByName('DoorFront').position.z;
        if (riders) t.aboard = true;
        const row = {
          x: bus.position.x,
          z: bus.position.z,
          d,
          steer,
          door,
          riding: !!riders,
          hip: point('pelvis').y,
          foot: point('ikfootL').y,
          left: grip('L'),
          right: grip('R'),
        };
        t.rows.push(row);
        const view = (name, at, to, fov) => {
          if (t.shots[name]) return;
          shot = name;
          const local = (v) => bus.localToWorld(cam.position.clone().fromArray(v));
          viewpoint = cam.clone();
          viewpoint.position.copy(local(at));
          viewpoint.lookAt(local(to));
          viewpoint.fov = fov;
          viewpoint.updateProjectionMatrix();
          viewpoint.updateMatrixWorld(true);
        };
        if (!t.aboard) {
          if (d > 22 && d < 33 && !t.shots.approach) shot = 'approach';
          if (d < 15 && d > 11 && !t.shots.kerb) shot = 'kerb';
          if (door < -0.52) {
            if (!t.shots.waiting) shot = 'waiting';
            else if (!t.shots.windshield) view('windshield', [-0.44, 1.71, -9.41], [-0.35, 1.57, -5.24], 33);
            else view('hands', [-0.27, 1.94, -5.59], [-0.684, 1.256, -5.185], 51);
          }
        } else if (riders) {
          if (!t.shots.aboard) shot = 'aboard';
          if (Math.abs(steer) > 0.23) {
            if (!t.shots.bend) view('bend', [-0.27, 1.94, -5.59], [-0.684, 1.256, -5.185], 51);
            else view('side', [-0.203, 1.448, -5.285], [-0.698, 1.38, -5.042], 82);
          }
        } else if (!t.shots.after) view('after', [-0.44, 1.71, -9.41], [-0.35, 1.57, -5.24], 33);
      }
      const result = draw.call(this, scene, viewpoint, ...args);
      if (shot) save(shot);
      return result;
    };
  });
  const wait = (f) => page.waitForFunction(f, null, { timeout: 75000 });
  const save = async () => {
    const shots = await page.evaluate(() => window.trial.shots);
    for (const [name, url] of Object.entries(shots))
      await writeFile(join(out, name + '.jpg'), Buffer.from(url.split(',')[1], 'base64'));
    console.log(Object.keys(shots));
  };
  try {
    await wait(() => window.trial.shots.hands);
    await page.keyboard.press('e');
    await wait(() => window.trial.rows.at(-1)?.riding);
    await wait(() => window.trial.rows.at(-1)?.x < -100 && window.trial.rows.at(-1)?.door < -0.56);
    await page.keyboard.press('e');
    await wait(() => window.trial.shots.after);
    await page.waitForTimeout(1400);
  } finally {
    await save();
    console.log(
      await page.evaluate(() => ({
        fleet: [...window.trial.seen.keys()].map((b) => b.name),
        errors: window.trial.failures.slice(0, 4),
        last: window.trial.rows.at(-1),
      })),
    );
  }
  const { rows, failures, shots } = await page.evaluate(() => ({
    rows: window.trial.rows,
    failures: window.trial.failures,
    shots: Object.keys(window.trial.shots),
  }));
  assert.deepEqual(failures, []);
  for (const name of [
    'leaving',
    'approach',
    'kerb',
    'waiting',
    'windshield',
    'hands',
    'aboard',
    'bend',
    'side',
    'after',
  ])
    assert.ok(shots.includes(name), name);
  assert.ok(rows.length > 150 && rows.at(-1).riding === false);
  let drift = 0;
  for (const frame of rows) {
    for (const side of ['left', 'right']) {
      drift = Math.max(drift, Math.hypot(...frame[side].map((v, i) => v - rows[0][side][i])));
    }
    assert.ok(Math.abs(frame.hip - 1.296) < 0.002 && Math.abs(frame.foot - 0.558) < 0.002);
  }
  console.log({ frames: rows.length, drift, peak: Math.max(...rows.map((r) => Math.abs(r.steer))) });
  assert.ok(drift < 0.002);
});
