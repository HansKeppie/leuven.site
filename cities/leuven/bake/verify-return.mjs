import { join } from 'node:path';
import { writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { film } from './motionFilm.mjs';

// Append --return to the station bicycle, avenue or delivery van
// walkthrough. Keep the references acquired before the handover.
export async function returnToVehicle(page, out, label, touch, finger) {
  const button = (name) => page.getByRole('button', { name, exact: true });
  const press = async (name, key) => (touch ? button(name).tap() : page.keyboard.press(key));
  const state = (name) => page.locator('.street-head span').filter({ hasText: name }).waitFor({ timeout: 13500 });
  if (label.startsWith('avenue')) {
    await button('Park and exit (E)').waitFor({ timeout: 15000 });
    await press('Park and exit (E)', 'e');
    await state('Free roam');
  }
  await page.waitForTimeout(380);
  const info = await page.evaluate(() => {
    const bike = window.take?.bike,
      vehicle = bike ?? window.carTrial.car;
    const source = vehicle.userData.trafficId;
    const { post } = window.lb.e,
      draw = post.render;
    const wheel = bike ? window.take.bones[2] : window.carTrial.parts[2];
    const part = bike ? window.take.bones[0] : window.carTrial.parts[0];
    const parked = vehicle.position.clone(),
      yaw = vehicle.rotation.y;
    const axis = bike ? yaw : window.carTrial.rows[0].yaw;
    const spin = wheel.rotation.z;
    const t = (window.outing = { source, parked, vehicle, part, wheel, rows: [], walk: true });
    post.render = function (scene, cam, ...args) {
      const player = scene.getObjectByName('Local player');
      const p = player.position;
      const count = scene.children.filter((r) => r.userData.trafficId === source).length;
      const same =
        vehicle.parent === scene &&
        count === 1 &&
        vehicle.getObjectById(wheel.id) === wheel &&
        vehicle.getObjectById(part.id) === part &&
        vehicle.userData.trafficId === source;
      const distance = Math.hypot(p.x - parked.x, p.z - parked.z);
      const stationary =
        vehicle.position.distanceTo(parked) < 0.001 &&
        Math.abs(yaw - vehicle.rotation.y) < 0.001 &&
        wheel.rotation.z === spin;
      t.rows.push({
        time: window.lb.e.time,
        x: p.x,
        z: p.z,
        velocity: wheel.rotation.z - spin,
        distance,
        same,
        walk: t.walk,
        stationary,
        heading: cam.rotation.y,
        visible: vehicle.visible,
        travel: vehicle.position.distanceTo(parked),
        state: document.querySelector('.street-head span').textContent,
      });
      return draw.call(this, scene, cam, ...args);
    };
    return { source, axis, yaw, bike: !!bike, x: parked.x, z: parked.z };
  });
  assert.ok(info.source);
  await page.waitForFunction(() => window.outing.rows.length > 1);
  const latest = () => page.evaluate(() => window.outing.rows.at(-1));
  const start = await latest();
  const keys = new Set();
  async function change(wanted) {
    for (const key of keys)
      if (!wanted.includes(key)) {
        await page.keyboard.up(key);
        keys.delete(key);
      }
    for (const key of wanted)
      if (!keys.has(key)) {
        await page.keyboard.down(key);
        keys.add(key);
      }
  }
  async function walk(x, z, goal) {
    if (touch) await finger('touchStart');
    const before = Date.now();
    let row = await latest(),
      mark = row,
      detour = 0,
      stuck = 0;
    while (Math.hypot(x - row.x, z - row.z) > goal && Date.now() - before < 33500) {
      const dx = x - row.x,
        dz = z - row.z;
      const along = dx * Math.cos(info.yaw) - dz * Math.sin(info.yaw);
      const across = dx * Math.sin(info.yaw) + dz * Math.cos(info.yaw);
      const distance = Math.hypot(dx, dz);
      if (touch) {
        const scale = (distance < 1.6 ? 18 : 66) / distance;
        await finger('touchMove', across * scale, -along * scale);
      } else {
        if (row.time - mark.time > 0.66) {
          if (distance > 0.9 && Math.hypot(row.x - mark.x, row.z - mark.z) < 0.6) {
            stuck++;
            detour = row.time + 0.44;
          }
          mark = row;
        }
        const wanted = distance > 1.3 ? ['Shift'] : [];
        if (Math.abs(along) > 0.38 * distance) wanted.push(along > 0 ? 'w' : 's');
        if (Math.abs(across) > Math.min(0.76, 0.38 * distance)) wanted.push(across > 0 ? 'd' : 'a');
        await change(detour > row.time ? ['Shift', stuck % 2 ? 'd' : 'a'] : wanted);
      }
      await page.waitForTimeout(50);
      row = await latest();
    }
    if (touch) await finger('touchEnd');
    else await change([]);
    if (Math.hypot(x - row.x, z - row.z) > goal) console.log(label, 'walk', { x, z, goal, actual: row });
    assert.ok(Math.hypot(x - row.x, z - row.z) <= goal);
  }
  // West along the pavement. Leave the traffic lane first, especially
  // where line 2 stops to wait behind a parked estate.
  const length = info.bike ? 127 : 172;
  const offset = info.bike ? 0 : label.startsWith('van') ? -5.45 : -2.75;
  const west = Math.sign(Math.cos(info.axis));
  const waypoint = (at, side, goal) =>
    walk(
      start.x + side * Math.sin(info.axis) - west * at * Math.cos(info.axis),
      start.z + side * Math.cos(info.axis) + west * at * Math.sin(info.axis),
      goal,
    );
  if (offset) await waypoint(0, offset, 0.35);
  if (info.bike) await waypoint(length, 0, 1.2);
  else for (let i = 1; i <= 8; i++) await waypoint((length * i) / 8, offset, 1.35);
  await page.waitForTimeout(1500);
  if (!info.bike) for (let i = 7; i > 0; i--) await waypoint((length * i) / 8, offset, 1.35);
  if (offset) await waypoint(0, offset, 0.35);
  // Turn onto the dismount side before reaching the parked bicycle.
  // A diagonal return can approach the opposite pedal and keep trying
  // to cross the frame to get back to the original dismount point.
  if (info.bike && !touch) {
    const side = Math.sign((start.x - info.x) * Math.sin(info.axis) + (start.z - info.z) * Math.cos(info.axis));
    await waypoint(8, side * 0.62, 0.7);
    await waypoint(2, side * 0.62, 0.36);
  }
  await waypoint(0, 0, 0.25);
  const action = info.bike ? 'Remount bike (C)' : label.startsWith('van') ? 'Drive van (E)' : 'Drive car (E)';
  await button(action).waitFor({ timeout: 12000 });
  const save = await film(page, { height: 1, rise: 0.72, distance: info.bike ? 3.5 : 5.7, fov: 57 });
  await page.evaluate(() => {
    const t = window.outing;
    const camera = t.vehicle.clone(false);
    window.film.clearance = window.take ? 2.1 : 3.13;
    window.film.subject = () => {
      camera.position.copy(t.vehicle.position);
      camera.rotation.set(0, t.vehicle.rotation.y, 0);
      return camera;
    };
    t.walk = false;
  });
  await press(action, info.bike ? 'c' : 'e');
  await state(info.bike ? 'Cycling' : 'Driving');
  if (touch) {
    await finger('touchStart');
    await finger('touchMove', 0, -32);
  } else await page.keyboard.down('w');
  await page.waitForFunction(() => window.outing.rows.at(-1).travel > 1.3, null, { timeout: 7500 });
  if (touch) await finger('touchEnd');
  else await page.keyboard.up('w');
  await save(join(out, label + '-return.webm'));
  const rows = await page.evaluate(() => window.outing.rows);
  const trace = rows.filter((r, i) => !r.walk || i % 15 === 0);
  await writeFile(join(out, label + '-return.json'), JSON.stringify(trace));
  assert.ok(rows.every((r) => r.same && (!r.walk || r.stationary)));
  assert.ok(rows.some((r) => r.walk && r.distance > length - 5));
  assert.ok(rows.filter((r) => !r.walk).every((r) => r.visible));
  assert.ok(rows.at(-1).travel > 1.3 && Math.abs(rows.at(-1).velocity) > 0.1);
  assert.ok(rows.some((r) => r.state === (info.bike ? 'Remounting' : 'Getting in')));
  console.log(label, 'returned to', info.source);
}
