import { join } from 'node:path';
import { writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { playerViews } from './playerViews.mjs';
import { landing } from '../../../shared/vaartkom.ts';

await playerViews('boat-motion', async ({ enter, out }) => {
  const page = await enter([landing.x, landing.z, landing.yaw].join(','));
  await page.setViewportSize({ width: 980, height: 675 });
  const wait = (f) => page.waitForFunction(f, null, { timeout: 18000 });
  await wait(() => window.trial.scene.getObjectByName('Roer'));
  await page.keyboard.press('e');
  await page.waitForSelector('.street-head span:text("Electric boat")', { state: 'attached' });
  await page.evaluate(() => {
    const t = window.trial,
      engine = window.lb.e,
      draw = engine.post.render;
    const quay = t.scene.getObjectByName('Vaartkom'),
      boat = quay.getObjectByName('Vaarplezier');
    const wake = quay.getObjectByName('Hekgolf'),
      wheel = boat.getObjectByName('Roer');
    const fleet = quay.children.filter((c) => c.name.startsWith('Jacht'));
    const mat = boat.matrix.clone();
    t.shots = {};
    t.rows = [];
    t.mode = 'start';
    engine.post.render = function (scene, cam, ...args) {
      const actor = t.player,
        u = boat.position.x,
        d = boat.position.z;
      const pos = cam.position.clone();
      const grip = ['L', 'R'].flatMap((s) =>
        wheel.worldToLocal(actor.getObjectByName('ikhand' + s).getWorldPosition(pos)).toArray(),
      );
      const seat = boat.worldToLocal(actor.getWorldPosition(pos)).toArray();
      const fleetY = [];
      for (const batch of fleet)
        for (let i = 0; i < batch.count; i++) {
          batch.getMatrixAt(i, mat);
          fleetY.push(mat.elements[13]);
        }
      const trail = wake.geometry.attributes.position;
      let behind = 0;
      if (wake.visible)
        for (let i = 0; i < 4; i++) {
          const point = boat.worldToLocal(quay.localToWorld(pos.fromBufferAttribute(trail, i)));
          behind += point.z * 0.25;
        }
      const row = { u, d, grip, seat, fleetY, behind, mode: t.mode, roll: boat.rotation.z, pitch: boat.rotation.x };
      t.rows.push(row);
      t.now = row;
      let shot,
        view = cam;
      const take = (label, obj, from, to, fov = 48) => {
        if (shot || t.shots[label]) return;
        const local = (a) => obj.localToWorld(pos.clone().fromArray(a));
        view = cam.clone();
        shot = label;
        view.position.copy(local(from));
        view.lookAt(local(to));
        view.fov = fov;
        view.updateProjectionMatrix();
        view.updateMatrixWorld(true);
      };
      if (u < 20) take('at-rest', boat, [3.11, 1.08, -1.69], [0, 0.79, 0.43], 53);
      if (u > 33 && u < 44) take('moving', boat, [-4.8, 1.52, 5.3], [0, 0.36, 0], 52);
      if (Math.abs(row.roll) > 0.036) {
        take('turn', boat, [2.8, 1.44, -4.55], [0, 0.61, 0.09], 48);
        take('hands', boat, [-0.42, 1.49, -0.25], [0, 0.96, 0.43], 48);
      }
      if (u > 50) take('north', quay, [49, 3.55, -1.25], [u, 0.61, d], 55);
      if (u > 62) take('south', quay, [60, 3.65, 30.25], [u, 0.62, d], 50);
      if (t.mode === 'reverse' && behind < -0.8 && (t.backFrames = (t.backFrames || 0) + 1) > 45)
        take('reverse', boat, [1.6, 4.45, -6.45], [0, 0.27, -0.78], 55);
      if (t.mode === 'rest' && !wake.visible) take('settled', boat, [3.83, 1.64, 5.94], [0, 0.51, 0]);
      const result = draw.call(this, scene, view, ...args);
      if (shot) t.shots[shot] = engine.canvas.toDataURL('image/jpeg', 0.94);
      return result;
    };
  });
  const mode = (s) =>
    page.evaluate((s) => {
      window.trial.mode = s;
    }, s);
  try {
    await wait(() => window.trial.shots['at-rest']);
    await page.keyboard.down('w');
    await wait(() => window.trial.now.u > 40);
    await page.keyboard.down('d');
    await page.waitForTimeout(257);
    await page.keyboard.up('d');
    await wait(() => window.trial.now.u > 49);
    await page.keyboard.down('a');
    await page.waitForTimeout(325);
    await page.keyboard.up('a');
    await wait(() => window.trial.now.u > 70);
    await page.keyboard.up('w');
    await mode('reverse');
    await page.keyboard.down('s');
    await wait(() => window.trial.shots.reverse);
    await page.waitForTimeout(900);
    await page.keyboard.up('s');
    await mode('rest');
    await wait(() => window.trial.shots.settled);
  } finally {
    const shots = await page.evaluate(() => window.trial.shots);
    for (const [key, data] of Object.entries(shots))
      await writeFile(join(out, key + '.jpg'), Buffer.from(data.split(',')[1], 'base64'));
    console.log(Object.keys(shots));
  }
  const rows = await page.evaluate(() => window.trial.rows);
  const max = (f) => Math.max(...rows.map(f));
  const drift = (k) => max((r) => Math.max(...r[k].map((v, i) => Math.abs(v - rows[0][k][i]))));
  const latest = rows.at(-1);
  console.log({
    frames: rows.length,
    pitch: max((r) => r.pitch),
    roll: max((r) => Math.abs(r.roll)),
    back: max((r) => -r.behind),
    forward: max((r) => r.behind),
    hands: drift('grip'),
    seat: drift('seat'),
    fleet: drift('fleetY'),
    at: [latest.u, latest.d],
  });
  assert.equal(latest.fleetY.length, 21);
  assert.ok(drift('fleetY') > 0.035 && drift('fleetY') < 0.15);
  assert.ok(drift('grip') < 0.002 && drift('seat') < 0.002);
  assert.ok(max((r) => r.pitch) > 0.02 && max((r) => Math.abs(r.roll)) > 0.036);
  assert.ok(max((r) => r.behind) > 1 && max((r) => -r.behind) > 1);
  assert.ok(Math.abs(latest.pitch) < 0.009 && Math.abs(latest.roll) < 0.016);
  for (const name of ['at-rest', 'moving', 'turn', 'hands', 'north', 'south', 'reverse', 'settled'])
    assert.ok(await page.evaluate((k) => !!window.trial.shots[k], name), name);
});
