import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

const origin = process.argv[2] ?? 'http://localhost:8787';
await streetWalk('Taste lighting', async ({ page, shot, position }) => {
  if (new URL(origin).protocol === 'https:') {
    await page.route('**/*', (route) => {
      const req = route.request(),
        url = new URL(req.url());
      if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
      return route.continue();
    });
    await page.context().routeWebSocket('**/*', (socket) => socket.close());
  }
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
    localStorage.setItem('leuven.postcards', '["Rechtestraat"]');
  });
  async function visit(place, pitch, light) {
    await page.goto(origin + '/?roam=' + place + '&camera=first&torch=off&pitch=' + pitch + '&light=' + light, {
      waitUntil: 'domcontentloaded',
    });
    await page.waitForFunction(() => window.lb?.e.streetFrame);
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    await page.evaluate(() => {
      const { e } = window.lb,
        draw = e.post.render;
      e.post.render = function (scene, cam, ...args) {
        window.room = scene.getObjectByName('Taste_Room');
        return draw.call(this, scene, cam, ...args);
      };
    });
    await page.waitForFunction(
      () =>
        window.room &&
        window.lb.e.r.properties.get(window.room.material).uniforms?.uBranches?.value.image?.width === 256 &&
        window.lb.e.city.pending === 0,
    );
    await page.keyboard.press('h');
    await page.waitForTimeout(540);
  }
  // With the rest of the scene frozen, vary the eye direction only
  // for the glass. Check that the original pose gives the same result.
  async function sample(ceiling) {
    const delta = await page.evaluate(
      (ceiling) =>
        new Promise((resolve, reject) => {
          const { e } = window.lb,
            draw = e.post.render;
          e.post.render = function (scene, cam, ...args) {
            e.post.render = draw;
            const obj = window.room,
              original = obj.material,
              probe = original.clone();
            const offset = { value: 0 };
            try {
              probe.customProgramCacheKey = () => 'Taste lighting probe';
              probe.onBeforeCompile = (shader, renderer) => {
                original.onBeforeCompile(shader, renderer);
                shader.uniforms.uShift = offset;
                const source = shader.fragmentShader;
                shader.fragmentShader =
                  'uniform float uShift;\n' +
                  (ceiling
                    ? source.replace('texture2D(uBranches,st).r', 'texture2D(uBranches,st).r*(1.-uShift)')
                    : source.replace(
                        'reflect(-normalize(vViewPosition)',
                        'reflect(-normalize(vViewPosition+vec3(uShift,0.,0.))',
                      ));
              };
              const cv = document.createElement('canvas'),
                w = (cv.width = e.canvas.width),
                h = (cv.height = e.canvas.height);
              const ctx = cv.getContext('2d', { willReadFrequently: true });
              function frame(amount) {
                offset.value = amount;
                draw.call(e.post, scene, cam, ...args);
                ctx.drawImage(e.canvas, 0, 0);
                return ctx.getImageData(0, 0, w, h).data;
              }
              function count(a, b) {
                let changed = 0;
                for (let i = 1; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) > 6) changed++;
                return changed;
              }
              obj.material = probe;
              const a = frame(0),
                b = frame(ceiling ? 1 : 0.49),
                c = frame(0);
              resolve({ changed: count(a, b), still: count(a, c) });
            } catch (e) {
              reject(e);
            } finally {
              obj.material = original;
              probe.dispose();
              draw.call(e.post, scene, cam, ...args);
            }
          };
        }),
      ceiling,
    );
    console.log(ceiling ? 'Branches' : 'Crystals', delta);
    assert.ok(delta.still === 0 && delta.changed > (ceiling ? 1200 : 65));
  }
  for (const light of ['day', 'dusk']) {
    await visit('-19.72159,443.08226,-0.0945', 0.37, light);
    await shot('crystals-' + light);
    await sample(false);
    const start = await position();
    await page.keyboard.down('d');
    await page.waitForTimeout(224);
    await page.keyboard.up('d');
    await page.waitForTimeout(320);
    const end = await position();
    assert.ok(Math.hypot(start.x - end.x, start.z - end.z) > 0.15);
    await shot('side-' + light);
    await visit('-22.99837,446.00587,1.3996', 0.72, light);
    await shot('branches-' + light);
    await sample(true);
  }
  await page.keyboard.press('p');
  await page.locator('.postcard-preview[open] canvas').waitFor();
  await shot('postcard');
  assert.equal(await page.evaluate(() => localStorage['leuven.stamps']), '["Boekarest"]');
});
