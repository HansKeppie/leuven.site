import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { pilot } from './boatControls.mjs';
import { landing, quay } from '../../../shared/vaartkom.ts';
import { beat } from '../../../web/src/game/rowing.ts';

await streetWalk('rowing', async ({ page, arrive, walk, aim, shot, overhead }) => {
  const ready = () => window.scene.getObjectByName('Roeier 1')?.getObjectByName('ikhandR');
  const row = () => {
    const scull = window.scene.getObjectByName('Roeiploeg');
    const boat = window.scene.getObjectByName('Vaarplezier');
    const slides = [0, 1].map((i) => scull.getObjectByName('Rolbank ' + i).position.z);
    const palms = [];
    const blades = [0, 1].flatMap((i) =>
      [0, 1].map((j) => {
        const oar = scull.getObjectByName('Riem ' + i + ' ' + j);
        const arm = scull.getObjectByName('Roeier ' + i).getObjectByName(j ? 'armloR' : 'armloL');
        const centre = j ? [0.03943, 0.58793, 0.01044] : [-0.05271, 0.53703, -0.03821];
        const palm = arm.localToWorld(arm.position.clone().set(...centre));
        const grip = oar.localToWorld(oar.position.clone().set(-0.608, 0, 0));
        palms.push(palm.distanceTo(grip));
        const blade = oar.position.clone().set(1.896, 0, 0).applyMatrix4(oar.matrix);
        return blade.applyMatrix4(scull.matrix).toArray();
      }),
    );
    return {
      u: scull.position.x,
      d: scull.position.z,
      yaw: scull.rotation.y,
      slides,
      blades,
      palms,
      foam: window.scene.getObjectByName('Boegwater').visible,
      rings: window.scene.getObjectByName('Roeislag').count,
      boat: { u: boat.position.x, d: boat.position.z, heading: -Math.PI / 2 - boat.rotation.y },
    };
  };
  await arrive(quay(-2.3, 17.2), quay(29, 19.12), ready, true);
  await walk(quay(4.74, 17.39));
  await aim(quay(29, 19.12), -0.097);
  await shot('opek');
  await page.evaluate(() => {
    const { post } = window.lb.e,
      draw = post.render;
    post.render = function (scene, cam, ...args) {
      if (!window.detail) return draw.call(this, scene, cam, ...args);
      const scull = scene.getObjectByName('Roeiploeg');
      const view = cam.clone(),
        local = (x, y, z) => scull.localToWorld(cam.position.clone().set(x, y, z));
      view.position.copy(local(5.3, 2.1, 1.9));
      view.lookAt(local(0, 0.37, 0));
      view.fov = 49;
      view.updateProjectionMatrix();
      view.updateMatrixWorld(true);
      return draw.call(this, scene, view, ...args);
    };
  });
  const spectator = await pilot(page, shot, row);
  const frames = [];
  await page.evaluate(() => (window.detail = true));
  for (let i = 0; i < Math.round(beat * 30); i++)
    frames.push(await spectator.tick(1, i % 10 === 0 ? 'stroke-' + i : undefined));
  assert.ok(frames.every(({ slides }) => Math.abs(slides[1] - slides[0] - 1.74) < 0.0001));
  assert.ok(frames.some((r) => r.rings >= 4));
  for (let k = 0; k < 4; k++) {
    assert.ok(frames.some((r) => r.blades[k][1] < 0));
    assert.ok(frames.some((r) => r.blades[k][1] > 0.22));
  }
  await page.evaluate(() => (window.detail = false));
  const ends = [];
  for (let i = 0; i < 40; i++) ends.push(await spectator.tick(30, i % 10 === 0 ? 'practice-' + i : undefined));
  const span = [Math.min(...ends.map((r) => r.u)), Math.max(...ends.map((r) => r.u))];
  console.log('Practice at OPEK', span);
  const offset = Math.max(...frames.concat(ends).flatMap((r) => r.palms));
  console.log('Max palm offset', offset);
  assert.ok(offset < 0.001);
  assert.ok(ends.some((r) => r.foam));
  assert.ok(span[0] < 19 && span[1] > 43.5);
  await spectator.finish();
  await arrive(landing, quay(19, 5.51), ready, true);
  await page.keyboard.press('v');
  await page.keyboard.press('e');
  await page.waitForSelector('.street-head span:text("Electric boat")', { state: 'attached' });
  const cruise = await pilot(page, shot, row);
  await cruise.press('wd');
  await cruise.tick(3);
  await cruise.press('w');
  let nearest = Infinity,
    approach = false,
    passed = false,
    level = false;
  for (let i = 0; i < 120; i++) {
    const pose = await cruise.tick(2);
    const { boat, u, d } = pose;
    const clearance = Math.hypot(u - boat.u, d - boat.d) - 3.64 - 2.65;
    nearest = Math.min(nearest, clearance);
    if (!approach && boat.u >= u - 3.2) {
      await cruise.tick(1, 'passing');
      approach = true;
    }
    if (boat.u >= u) passed = true;
    if (!level && boat.u > 36) {
      await cruise.press('wa');
      await cruise.tick(3);
      await cruise.press('w');
      level = true;
    }
    if (boat.u > 49) break;
  }
  await cruise.finish();
  console.log('Conservative gap', nearest);
  assert.ok(passed && nearest > 0.1);
  await overhead(quay(35, 15), 49);
});
