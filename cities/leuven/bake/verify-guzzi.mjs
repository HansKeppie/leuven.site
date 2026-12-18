import assert from 'node:assert/strict';
import { trattoria, guzziDoor } from '../../../shared/guzzi.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

const gust = process.env.WIND === '1';
const moving = gust || process.env.GARDEN === '1';
// Redraw a single instant with an unchanged camera, exposure, grain
// and room. Only the new garden draw receives the two wind samples.
async function compareGarden(page, label) {
  const result = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const { e } = window.lb;
        const draw = e.post.render;
        e.post.render = function (scene, cam, ...args) {
          e.post.render = draw;
          const garden = scene.getObjectByName('Guzzi_Garden');
          const wind = e.r.properties.get(garden.material).uniforms?.uBreeze.value;
          if (!wind || !garden.visible) {
            draw.call(this, scene, cam, ...args);
            resolve(null);
            return;
          }
          const before = wind.clone();
          const sheet = document.createElement('canvas');
          const w = (sheet.width = e.canvas.width),
            h = (sheet.height = e.canvas.height);
          const ctx = sheet.getContext('2d', { willReadFrequently: true });
          const original = e.r.renderBufferDirect;
          let calls = 0;
          e.r.renderBufferDirect = function (camera, world, geo, mat, object) {
            if (object === garden) calls++;
            return original.apply(this, arguments);
          };
          const snapshot = (t, strength) => {
            wind.set(0.8, -0.6, t, strength);
            draw.call(e.post, scene, cam, ...args);
            ctx.drawImage(e.canvas, 0, 0);
            return ctx.getImageData(0, 0, w, h).data;
          };
          try {
            const still = snapshot(1, 0),
              calm = snapshot(2.4, 0),
              wave = snapshot(1, 1),
              later = snapshot(2.4, 1);
            let resting = 0,
              gust = 0,
              breeze = 0;
            for (let i = 0; i < still.length; i += 4) {
              if (Math.abs(still[i + 1] - calm[i + 1]) > 3) resting++;
              if (Math.abs(still[i + 1] - wave[i + 1]) > 6) gust++;
              if (Math.abs(wave[i + 1] - later[i + 1]) > 6) breeze++;
            }
            // Sample the right sill in model coordinates to distinguish
            // its moving shadow from the leaves above it.
            let sill = 0;
            const sample = cam.position.clone();
            for (let x = -0.22; x < 1.6; x += 0.011)
              for (let z = -9.363; z < -9.08; z += 0.008) {
                sample.set(x, 0.324, z).applyMatrix4(garden.matrixWorld).project(cam);
                if (Math.abs(sample.x) > 1 || Math.abs(sample.y) > 1 || Math.abs(sample.z) > 1) continue;
                const i = 4 * (Math.floor((sample.x + 1) * w * 0.5) + w * Math.floor((1 - sample.y) * h * 0.5)) + 1;
                if (Math.abs(wave[i] - later[i]) > 6) sill++;
              }
            resolve({ resting, gust, breeze, calls, sill, wind: before.toArray() });
          } finally {
            e.r.renderBufferDirect = original;
            wind.copy(before);
            draw.call(this, scene, cam, ...args);
          }
        };
      }),
  );
  console.log(label, result);
  assert.ok(result && result.calls === 4 && !result.resting);
  assert.ok(result.wind[3] > 0);
  if (label !== 'Pavement') assert.ok(result.gust > 85 && result.breeze > 85 && result.sill > 50);
}

// Look back into the room while the rest of the city stays in view.
// Capture the very first garden submission on the return turn.
async function turnAway(page, look) {
  await look('inside', at(-1.02, -2.03), -0.04);
  const hidden = await page.evaluate(() => {
    const { e } = window.lb;
    const garden = window.scene.getObjectByName('Guzzi_Garden');
    const wind = e.r.properties.get(garden.material).uniforms.uBreeze.value;
    const near = window.scene.getObjectByName('Street trees');
    const far = window.scene.getObjectByName('District trees');
    const street = near.material.uniforms.uStreetWind.value;
    if (
      near.userData.depth.uniforms.uStreetWind.value !== street ||
      far.material.uniforms.uStreetWind.value !== street
    )
      throw new Error('Canopy and depth clocks differ');
    let nearest = Infinity;
    const roots = near.geometry.attributes.tree;
    for (let i = 0; i < near.geometry.instanceCount; i++)
      nearest = Math.min(
        nearest,
        Math.hypot(roots.getX(i) - window.cam.position.x, roots.getZ(i) - window.cam.position.z),
      );
    const direct = e.r.renderBufferDirect;
    window.firstGust = null;
    e.r.renderBufferDirect = function (camera, scene, g, m, o) {
      if (o === garden) {
        window.firstGust = { garden: wind.toArray(), tree: street.toArray(), now: performance.now() };
        e.r.renderBufferDirect = direct;
      }
      return direct.apply(this, arguments);
    };
    return { visible: garden.visible, nearest, wind: wind.toArray(), now: performance.now() };
  });
  assert.equal(hidden.visible, false);
  assert.ok(hidden.nearest < 142);
  await page.waitForTimeout(3000);
  const still = await page.evaluate(() => {
    const garden = window.scene.getObjectByName('Guzzi_Garden');
    return [window.firstGust, window.lb.e.r.properties.get(garden.material).uniforms.uBreeze.value.toArray()];
  });
  assert.deepEqual(still, [null, hidden.wind]);
  await look('gust', at(1.23, -9.43), -0.136);
  const first = await page.evaluate(() => window.firstGust);
  console.log('After looking away', { hidden, first });
  assert.ok(first && first.now - hidden.now >= 3000);
  assert.deepEqual(first.garden, first.tree);
  assert.ok(Math.abs(first.garden[2] - hidden.wind[2]) > 2.9);
  assert.ok(first.garden[3] > 0);
}

const at = trattoria.at;
await verifyWalkIn({
  name: 'Ristorante Guzzi',
  site: guzziDoor,
  room: trattoria,
  mesh: 'Guzzi_Room',
  explore: 'guzzi',
  enter: 'Enter Ristorante Guzzi (E)',
  exit: 'Back to Frederik Lintsstraat (E)',
  old: { x: 281.18, z: 505.54, yaw: -1.2237 },
  lookAt: at(-3.16, -3.85),
  small: true,
  touchDepth: 4.65,
  async revisit({ page, origin, button, shot, drag }) {
    await page.goto(origin + '/?roam=290.72674,501.06789,-1.224&camera=first&pitch=-0.16&light=dusk');
    await button('Back to Frederik Lintsstraat (E)').waitFor({ timeout: 15000 });
    const options = page.locator('.roam-options > summary');
    await options.click();
    await page.getByLabel('Language / Taal').selectOption('nl');
    await options.click();
    const exit = button('Terug naar de Frederik Lintsstraat (E)');
    await exit.waitFor({ timeout: 3000 });
    const b = await exit.boundingBox();
    assert.ok(b.x >= 0 && b.x + b.width <= 375);
    await shot('phone-garden');
    await drag('touchStart', { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 });
    await drag('touchEnd');
    await button('Ga Ristorante Guzzi binnen (E)').waitFor({ timeout: 3000 });
  },
  async tour({ page, walk, look, frames, inside, lighting }) {
    if (moving) await compareGarden(page, 'Pavement');
    const { entry, approach } = trattoria;
    await walk(at(-5.1, 3.8));
    await look('menu', at(0, 0), 0.24);
    await walk(at(6.7, 4.1));
    await look('gate', at(0, 0), 0.19);
    await walk(approach);
    await walk(entry);
    assert.ok(await inside());
    await look('porch', at(0.94, -4.01), -0.29);
    const corner = at(1.373, -5.06);
    const turn = at(-1.02, -4.91);
    const aisle = at(-1.82, -4.27);
    await walk(corner);
    await look('tables', at(-2.87, -3.71), -0.08);
    await walk(turn);
    await walk(aisle);
    await look('mural', at(-4.09, -3.853), 0.128);
    await walk(at(-1.82, -1.55));
    await look('arch', at(-0.74, -7.5), 0.03);
    await walk(aisle);
    await walk(turn);
    await look('garden', at(-1.02, -9.43), 0.04);
    await walk(at(-1.02, -7.54));
    await look('terrace', at(1.23, -9.43), -0.136);
    if (moving) {
      if (gust) await turnAway(page, look);
      await compareGarden(page, 'Through glass');
      await look('sill', at(0.87, -9.18), -0.49);
      await compareGarden(page, 'Sill');
      const motion = page.getByLabel('Travel motion', { exact: true });
      await motion.selectOption('reduced', { force: true });
      await page.waitForFunction(
        () =>
          window.lb.e.r.properties.get(window.scene.getObjectByName('Guzzi_Garden').material).uniforms.uBreeze.value
            .w === 0,
      );
      await look('still', at(0.87, -9.18), -0.49);
      await motion.selectOption('full', { force: true });
      await look('return', at(1.23, -9.43), -0.136);
    }
    await frames('Garden room');
    await lighting('dusk');
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
    await look('evening', at(-1.02, -2.03), -0.04);
    if (moving) assert.equal(await page.evaluate(() => window.scene.getObjectByName('Guzzi_Garden').visible), false);
    await walk(turn);
    await walk(corner);
    await look('exit', guzziDoor, -0.2);
    await walk(entry);
    await walk(approach);
    assert.ok(!(await inside()));
    await page.keyboard.press('v');
    await walk(entry);
    await walk(corner);
    assert.ok(await inside());
    await walk(entry);
    await walk(approach);
    assert.ok(!(await inside()));
    await page.keyboard.press('v');
  },
});
