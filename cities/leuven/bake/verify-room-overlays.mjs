import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';
import { emergencyRoom } from '../../../shared/spoed.ts';
import { entranceHall } from '../../../shared/groteMarkt.ts';
import { peacockRoom } from '../../../shared/raffat.ts';
import { glassRoom } from '../../../shared/zarza.ts';
import { chipShop } from '../../../shared/pepas.ts';

// Hold one street frame and draw it with and without the negative depth
// bias on the paving. A third, identical pass rejects changing pixels.
function countOverlay({ old, above }) {
  return new Promise((resolve, reject) => {
    const { e, U } = window.lb;
    const post = e.post,
      render = post.render;
    post.render = function (scene, camera, ...args) {
      post.render = render;
      const overlay = e.city.mats.overlay;
      const offset = overlay.polygonOffset,
        inside = U.uPavingDoor.value.clone();
      const canvas = document.createElement('canvas');
      const w = (canvas.width = e.canvas.width),
        h = (canvas.height = e.canvas.height);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const cam = camera.clone();
      if (above) {
        cam.position.y += 32;
        cam.rotation.x = -1.42;
        cam.updateMatrixWorld(true);
      }
      function draw(bias) {
        overlay.polygonOffset = bias;
        render.call(post, scene, cam, ...args);
        ctx.drawImage(e.canvas, 0, 0);
        return ctx.getImageData(0, 0, w, h).data;
      }
      try {
        if (old) U.uPavingDoor.value.set(0, 0, 0);
        const a = draw(true),
          b = draw(false),
          c = draw(true);
        let count = 0,
          line = 0,
          run = 0;
        for (let i = 0; i < a.length; i += 4) {
          if (i % (4 * w) === 0) run = 0;
          const changed = Math.max(
            Math.abs(a[i] - b[i]),
            Math.abs(a[i + 1] - b[i + 1]),
            Math.abs(a[i + 2] - b[i + 2]),
          );
          const noise = Math.max(Math.abs(a[i] - c[i]), Math.abs(a[i + 1] - c[i + 1]), Math.abs(a[i + 2] - c[i + 2]));
          if (changed >= 6 && noise <= 1) {
            count++;
            line = Math.max(line, ++run);
          } else run = 0;
        }
        resolve({ count, line });
      } catch (error) {
        reject(error);
      } finally {
        U.uPavingDoor.value.copy(inside);
        overlay.polygonOffset = offset;
      }
    };
  });
}
await lightingWalk('Room overlay survey', async ({ page, arrive, walk, aim, shot, phone, select }) => {
  const measure = (old = false, above = false) => page.evaluate(countOverlay, { old, above });
  const sites = [
    ['Spoed', emergencyRoom, 'Spoed_Lobby'],
    ['Raffat', peacockRoom, 'Raffat_Room'],
    ['Zarza', glassRoom, 'Zarza_Room'],
    ['Stadhuis', entranceHall, 'Inkom_Bovenlicht'],
    ['Pepas', chipShop, 'Pepas_Counter'],
  ];
  for (const [name, room, mesh] of sites) {
    const hospital = room === emergencyRoom;
    const start = hospital ? room.at(2.26, -15.58) : room.approach;
    const back = hospital ? room.at(-4.2, -17.5) : room.point(0, -6);
    await arrive(start, back, undefined, false, hospital ? 'Reception and waiting room' : 'Free roam');
    await page.waitForFunction((mesh) => !!window.scene.getObjectByName(mesh), mesh);
    await select('Street lighting', 'day');
    await select('Travel motion', 'reduced');
    await select('Weather', 'clear');
    if (!hospital) await walk(room.entry);
    const pan = [];
    for (const u of [-2, 0, 2]) {
      await aim(hospital ? room.at(-4.2, -17.5 + u) : room.point(u, -6), -0.13);
      await page.waitForTimeout(170);
      pan.push(await measure());
      if (!u) {
        await shot(name);
        const before = await measure(true);
        console.log(name, 'without guard', before);
        // Keep a positive control for the original hillside stripe.
        if (hospital) assert.ok(before.line > 8, JSON.stringify(before));
      }
    }
    console.log(name, pan);
    // Allow isolated rounding differences. A connected stripe is a regression.
    for (const sample of pan) assert.ok(sample.line < 4 && sample.count < 18, name + JSON.stringify(pan));
    if (hospital) {
      await walk(room.at(0, -14.35));
      await walk(room.at(0, -10.51));
      await walk(room.at(0, -2.35));
      await aim(room.at(0, 13), -0.24);
      await page.waitForTimeout(170);
      assert.ok(await page.evaluate(() => window.lb.U.uPavingDoor.value.lengthSq() > 0));
      await shot('through-portal');
      await walk(room.approach);
      await aim(room.at(0, 13), -0.41);
      assert.equal(await page.evaluate(() => window.lb.U.uPavingDoor.value.lengthSq()), 0);
      const road = await measure(), air = await measure(false, true);
      console.log('Road', road, 'air', air);
      assert.ok(road.count > 0 && air.count > 0);
    }
  }
  await phone(emergencyRoom.approach, emergencyRoom.entry);
  await page.waitForFunction(() => window.scene.getObjectByName('Spoed_Room'));
  assert.ok(await page.evaluate(() => window.lb.e.city.mats.overlay.polygonOffset));
});
