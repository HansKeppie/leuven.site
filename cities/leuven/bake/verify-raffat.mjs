import assert from 'node:assert/strict';
import { peacockRoom as room, raffat, raffatLevel, raffatPlan } from '../../../shared/raffat.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

const checkShade = process.env.GALLERY === '1';
const at = room.at;
const landing = at(-1.527, -4.47, Math.PI);
await verifyWalkIn({
  name: 'Raffat',
  site: raffat,
  room,
  mesh: 'Raffat_Room',
  explore: 'peacock',
  enter: 'Enter Raffat (E)',
  exit: 'Back to Naamsestraat (E)',
  old: { x: 3.65, z: 271.66, yaw: -1.7035 },
  lookAt: at(0.09, -6.314),
  small: true,
  async tour({ page, walk, look, frames, inside, lighting, position, shot, aim }) {
    const back = at(0.04, -12.56),
      turn = at(-1.533, -12.56);
    await walk(at(6.6, 3.8));
    await look('south', raffat, 0.17);
    await walk(at(-6.6, 3.8));
    await look('north', raffat, 0.18);
    await walk(room.approach);
    await look('sign', raffat, 0.44);
    await walk(room.entry);
    assert.ok(await inside());
    if (checkShade) {
      // Look out of the doorway itself. The landing also has a view
      // towards the street, but includes the sunlit wall on the right.
      await look('doorway', raffat, -0.07);
      await compareShade(page, 'doorway', false);
    }
    await look('entrance', at(0, -5), 0.44);
    await walk(at(0.04, -5.988));
    await look('peacock', at(2.404, -5.99), -0.1);
    await look('tables', at(1.05, -10), -0.17);
    await walk(back);
    await look('bar', at(0.12, -14), -0.13);
    await walk(turn);
    await look('stairs', at(-1.52, -6.77), 0.395);
    if (checkShade) {
      await look('lower-sun', at(-2.44, -11.94), 0.465);
      await compareShade(page, 'lower', true);
    }
    await walk(at(-1.52, -7.12));
    await look('down', at(-1.52, -12), -0.48);
    await walk(landing);
    if (checkShade) {
      await look('upper-sun', at(-2.44, -5.23), -0.48);
      await compareShade(page, 'upper', true);
      await lighting('dusk');
      await look('upper-dusk', at(-2.44, -5.23), -0.48);
      await compareShade(page, 'dusk', false);
      await lighting('day');
    }
    await look('rail', raffat, -0.32);
    await frames('Gallery');
    await aim(raffat, -0.57);
    await page.keyboard.down('Shift');
    await page.keyboard.down('w');
    await page.waitForTimeout(800);
    await page.keyboard.up('w');
    await page.keyboard.up('Shift');
    const rail = room.local(await position());
    assert.ok(rail.d < raffatPlan.front - 0.315);
    assert.ok(raffatLevel(rail) > 3.76);
    assert.ok(await page.evaluate(() => window.cam.position.y > 39.8));
    await shot('edge');
    await lighting('dusk');
    await look('upper', at(1.74, -5.23), -0.182);
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
    await walk(at(-1.525, -6.55));
    await walk(turn);
    await walk(back);
    await look('dinner', at(0.784, -4.313), -0.097);
    await walk(at(0.058, -4.25));
    await walk(room.entry);
    await walk(room.approach);
    assert.ok(!(await inside()));
    await look('evening', raffat, 0.253);
    await page.keyboard.press('v');
    await walk(room.entry);
    assert.ok(await inside());
    await look('third', at(0.72, -5.59), 0.17);
    await walk(room.approach);
    await page.keyboard.press('v');
  },
  async revisit({ page, origin, button, shot, drag }) {
    await page.goto(
      origin + '/?roam=' + [landing.x, landing.z, landing.yaw] + '&camera=first&pitch=-0.42&light=dusk&torch=off',
    );
    await button('Back to Naamsestraat (E)').waitFor();
    const options = page.locator('.roam-options > summary');
    await options.click();
    await page.getByLabel('Language / Taal').selectOption('nl');
    await options.click();
    const exit = button('Terug naar de Naamsestraat (E)');
    await exit.waitFor();
    await page.waitForTimeout(500);
    const b = await exit.boundingBox();
    assert.ok(b.x >= 0 && b.x + b.width <= 375);
    await shot('phone-rail');
    await drag('touchStart', { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 });
    await drag('touchEnd');
    await button('Ga Raffat binnen (E)').waitFor({ timeout: 4000 });
  },
});

async function compareShade(page, label, daylight) {
  const contrast = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const { e } = window.lb;
        const room = window.scene.getObjectByName('Raffat_Room');
        const lights = window.scene.getObjectByName('Raffat_Led');
        const original = room.material;
        const plain = original.clone();
        plain.customProgramCacheKey = () => 'Raffat without sunlight';
        plain.onBeforeCompile = function (shader, renderer) {
          original.onBeforeCompile.call(this, shader, renderer);
          shader.fragmentShader = shader.fragmentShader.replace(
            'float beam=texture2D(uGallerySun,uv).r;',
            'float beam=0.;',
          );
        };
        const draw = e.post.render;
        e.post.render = function (...args) {
          e.post.render = draw;
          const canvas = document.createElement('canvas');
          const w = (canvas.width = e.canvas.width);
          const h = (canvas.height = e.canvas.height);
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          const direct = e.r.renderBufferDirect;
          let calls = 0;
          e.r.renderBufferDirect = function (...parts) {
            if (parts[4] === room || parts[4] === lights) calls++;
            return direct.apply(this, parts);
          };
          function sample(material) {
            room.material = material;
            calls = 0;
            draw.apply(e.post, args);
            ctx.drawImage(e.canvas, 0, 0);
            return { calls, bytes: ctx.getImageData(0, 0, w, h).data };
          }
          const flat = sample(plain);
          const sun = sample(original);
          e.r.renderBufferDirect = direct;
          plain.dispose();
          let pixels = 0;
          for (let i = 0; i < sun.bytes.length; i += 4) if (sun.bytes[i] - flat.bytes[i] > 9) pixels++;
          resolve({ pixels, draws: [flat.calls, sun.calls], tier: e.tier });
        };
      }),
  );
  console.log(label, contrast);
  assert.equal(contrast.tier, 'mini');
  assert.deepEqual(contrast.draws, [2, 2]);
  assert.ok(daylight ? contrast.pixels > 800 : contrast.pixels === 0);
}
