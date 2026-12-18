import assert from 'node:assert/strict';
import { comicDoor, comicShop } from '../../../shared/comics.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

const at = comicShop.at;
await verifyWalkIn({
  name: 'Het Besloten Land',
  site: comicDoor,
  room: comicShop,
  mesh: 'Besloten_Room',
  explore: 'stripwinkel',
  enter: 'Enter Het Besloten Land (E)',
  exit: 'Back to Parijsstraat (E)',
  old: { x: 98.79, z: 224.39, yaw: -0.6595 },
  lookAt: at(1.42, -8.65),
  small: true,
  touchDepth: 1.65,
  async revisit({ page, origin, button, shot, drag }) {
    await page.goto(origin + '/?roam=-82.60424,97.98724,1.16897&camera=first&pitch=0.16&light=dusk');
    await button('Back to Parijsstraat (E)').waitFor({ timeout: 15000 });
    const options = page.locator('.roam-options > summary');
    await options.click();
    await page.getByLabel('Language / Taal').selectOption('nl');
    await options.click();
    const exit = button('Terug naar de Parijsstraat (E)');
    await exit.waitFor({ timeout: 3000 });
    const b = await exit.boundingBox();
    assert.ok(b.x >= 0 && b.x + b.width <= 375);
    await shot('phone-aisle');
    await drag('touchStart', { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 });
    await drag('touchEnd');
    await button('Ga Het Besloten Land binnen (E)').waitFor({ timeout: 3000 });
  },
  async tour({ page, walk, look, frames, inside, lighting }) {
    const foyer = comicShop.entry;
    const turn = at(1.51, -1.95);
    await page.waitForFunction(
      () => window.scene.getObjectByName('Besloten_Room')?.material.map?.image?.width === 1024,
    );
    await walk(at(4.44, 3.75));
    await look('right', at(-0.2, 0), 0.12);
    await walk(at(-4.09, 3.75));
    await look('left', at(-0.2, 0), 0.14);
    await walk(at(-0.44, 2.26));
    await look('window', at(-0.5, 0), -0.07);
    await walk(comicShop.approach);
    await walk(foyer);
    assert.ok(await inside());
    await look('aisle', at(1.23, -8.51), -0.04);
    await frames('Aisle');
    await walk(at(1.47, -4.12));
    if (process.env.GLOSS === '1') await lighting('day');
    await look('covers', at(0.55, -3.48), -0.64);
    if (process.env.GLOSS === '1') {
      await compareCovers(page, 'table');
      await look('right-shelf', at(2.6, -4.58), 0.29);
      await compareCovers(page, 'right');
    }
    await walk(at(1.47, -7.48));
    await look('till', at(-0.81, -8.69), -0.11);
    await walk(at(1.47, -9.13));
    await look('rear', at(-0.82, -8.41), -0.23);
    await walk(at(1.47, -7.48));
    await walk(at(-1.22, -7.47));
    await look('stool', at(-1.77, -7.76), -1.11);
    await walk(at(-1.47, -6.78));
    await look('return', at(-1.44, -1.61), -0.07);
    await lighting('dusk');
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
    await walk(at(-1.52, -4.11));
    await look('rack', at(-2.51, -4.31), -0.1);
    if (process.env.GLOSS === '1') {
      await look('left-shelf', at(-2.6, -4.23), 0.31);
      await compareCovers(page, 'left');
      await look('second-table', at(0.3, -3.63), -0.55);
      await compareCovers(page, 'table-dusk');
    }
    await frames('Comics');
    await walk(at(-1.51, -1.91));
    await look('dusk', at(0.27, -7.77), -0.08);
    await walk(foyer);
    await look('door', comicDoor, -0.13);
    await walk(comicShop.approach);
    assert.ok(!(await inside()));
    await page.keyboard.press('v');
    await walk(foyer);
    assert.ok(await inside());
    await walk(turn);
    await look('third', at(1.33, -7.21), -0.22);
    await walk(foyer);
    await walk(comicShop.approach);
    assert.ok(!(await inside()));
    await page.keyboard.press('v');
  },
});

// Compare varnish and matte stock on exactly the same frame and measure
// the print contrast after adding the reflected lights.
async function compareCovers(page, label) {
  const stats = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const { r, canvas, post } = window.lb.e;
        const mesh = window.scene.getObjectByName('Besloten_Room');
        const ink = r.properties.get(mesh.material).uniforms.uJacketLamp.value;
        const colour = ink.clone();
        const draw = post.render;
        post.render = function (...args) {
          post.render = draw;
          const snapshot = document.createElement('canvas');
          const w = (snapshot.width = canvas.width),
            h = (snapshot.height = canvas.height);
          const c = snapshot.getContext('2d', { willReadFrequently: true });
          const before = mesh.onBeforeRender;
          let calls = 0;
          mesh.onBeforeRender = function (...a) {
            calls++;
            return before.apply(this, a);
          };
          function sample() {
            draw.apply(post, args);
            c.drawImage(canvas, 0, 0);
            return c.getImageData(0, 0, w, h).data;
          }
          ink.setRGB(0, 0, 0);
          const matte = sample();
          ink.copy(colour);
          const gloss = sample();
          mesh.onBeforeRender = before;
          let highlights = 0,
            edges = 0,
            light = 0,
            lost = 0,
            x = 0,
            y = 0;
          for (let j = 0; j < w * h; j++) {
            const i = j * 4 + 1;
            if (gloss[i] - matte[i] > 9) {
              highlights++;
              x += j % w;
              y += Math.floor(j / w);
            }
            // Include antialiased letter edges up to three pixels wide.
            if (j % w < w - 3 && matte[i] < 66 && matte[i + 12] > 165) {
              edges++;
              if (gloss[i + 12] - gloss[i] < 64) lost++;
            }
            if (gloss[i] > 210 && matte[i] < 128) light++;
          }
          resolve({ calls, highlights, edges, lost, light, x: x / highlights / w, y: y / highlights / h });
        };
      }),
  );
  console.log(label, stats);
  assert.equal(stats.calls, 2);
  assert.ok(stats.highlights > 180);
  assert.ok(stats.edges > 50 && stats.lost < stats.edges * 0.13);
  assert.ok(stats.light < stats.highlights * 0.01);
}
