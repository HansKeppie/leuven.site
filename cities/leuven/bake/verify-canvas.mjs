import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

const origin = process.argv[2] ?? 'http://localhost:8787';
await streetWalk('Café awnings', async ({ page, position, shot, syncAim, look }) => {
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
    localStorage.setItem('lb.quality', '"mini"');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
    localStorage.setItem('leuven.postcards', '["Rechtestraat"]');
  });
  const motion = page.getByLabel('Travel motion', { exact: true });
  async function visit(place, shop) {
    await page.goto(origin + '/?roam=' + place + '&camera=first&light=day&pitch=0.185&torch=off', {
      waitUntil: 'domcontentloaded',
    });
    await page.waitForFunction(() => window.lb?.e.streetFrame);
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    await page.evaluate((name) => {
      const post = window.lb.e.post,
        draw = post.render;
      post.render = function (scene, cam, ...args) {
        window.scene = scene;
        window.cam = cam;
        window.cloth = scene.getObjectByName(name + (name === 'Otomat' ? '_Front' : '_Awning'));
        window.windowPane = scene.getObjectByName(name + '_ShopGlass');
        return draw.call(this, scene, cam, ...args);
      };
    }, shop);
    await page.waitForFunction(() => window.cloth && window.windowPane && window.lb.e.city.pending === 0);
    await page.keyboard.press('h');
    await page.waitForTimeout(510);
    await shot(shop);
  }
  for (const [name, site] of [
    ['Otomat', '222.2573,205.3958,-1.2725'],
    ['Madmum', '219.81890,199.55063,1.8749'],
  ]) {
    await visit(site, name);
    const here = await position();
    // In a single frame, hold all other objects still. Vary only the
    // material on the cloth, then only its shadow on the glass.
    const delta = await page.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const { e } = window.lb,
            draw = e.post.render;
          e.post.render = function (scene, cam, ...args) {
            e.post.render = draw;
            try {
              const cloth = e.r.properties.get(window.cloth.material).uniforms;
              const glass = e.r.properties.get(window.windowPane.material).uniforms;
              const street = scene.getObjectByName('Street trees').material.uniforms.uStreetWind;
              if (cloth.uCanvasWind !== street || glass.uCanvasWind !== street) throw Error('Wind clocks differ');
              const cv = document.createElement('canvas'),
                w = (cv.width = e.canvas.width),
                h = (cv.height = e.canvas.height);
              const ctx = cv.getContext('2d', { willReadFrequently: true });
              const wind = street.value.clone();
              function sample(t, amount) {
                wind.set(0.96, -0.28, t, amount);
                draw.call(e.post, scene, cam, ...args);
                ctx.drawImage(e.canvas, 0, 0);
                return ctx.getImageData(0, 0, w, h).data;
              }
              function count(a, b) {
                let changed = 0;
                for (let i = 1; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) > 4) changed++;
                return changed;
              }
              try {
                cloth.uCanvasWind = { value: wind };
                glass.uCanvasWind = { value: wind.clone().set(0.96, -0.28, 1, 0) };
                const a = sample(1, 0),
                  b = sample(3.1, 0),
                  c = sample(3.1, 1),
                  d = sample(1, 1);
                cloth.uCanvasWind = glass.uCanvasWind;
                glass.uCanvasWind = { value: wind };
                const f = sample(1, 1),
                  g = sample(3.1, 1);
                resolve({ still: count(a, b), cloth: count(c, d), glass: count(f, g), strength: street.value.w });
              } finally {
                cloth.uCanvasWind = glass.uCanvasWind = street;
                draw.call(e.post, scene, cam, ...args);
              }
            } catch (e) {
              reject(e);
            }
          };
        }),
    );
    console.log(name, delta);
    assert.ok(!delta.still && delta.cloth > 70 && delta.glass > 20 && delta.strength > 0);
    await motion.selectOption('reduced', { force: true });
    await page.waitForFunction(
      () => window.lb.e.r.properties.get(window.cloth.material).uniforms.uCanvasWind.value.w === 0,
    );
    await shot(name + '-still');
    await motion.selectOption('full', { force: true });
    await page.waitForFunction(
      () => window.lb.e.r.properties.get(window.cloth.material).uniforms.uCanvasWind.value.w > 0,
    );
    assert.deepEqual(await position(), here);
  }
  await visit('235.47248,200.19517,1.99542', 'Otomat');
  await syncAim();
  await look('back', { x: 238.52, z: 198.83 }, -0.08);
  const turned = await page.evaluate(() => {
    const { e } = window.lb,
      direct = e.r.renderBufferDirect;
    window.firstView = null;
    e.r.renderBufferDirect = function (camera, scene, geometry, mat, obj) {
      if (obj === window.cloth && mat === obj.material) {
        const cloth = e.r.properties.get(obj.material).uniforms.uCanvasWind;
        const street = window.scene.getObjectByName('Street trees').material.uniforms.uStreetWind;
        window.firstView = { time: performance.now(), wind: cloth.value.toArray(), tree: street.value.toArray() };
        e.r.renderBufferDirect = direct;
      }
      return direct.apply(this, arguments);
    };
    return performance.now();
  });
  await page.waitForTimeout(1510);
  assert.equal(await page.evaluate(() => window.firstView), null);
  await look('toward-street', { x: 227.61, z: 203.75 }, 0.092);
  const first = await page.evaluate(() => window.firstView);
  console.log('Return from kitchen', first);
  assert.ok(first && first.time - turned > 1500);
  assert.deepEqual(first.wind, first.tree);
  assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
    '["Boekarest"]',
    '["Rechtestraat"]',
  ]);
});
