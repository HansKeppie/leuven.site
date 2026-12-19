import assert from 'node:assert/strict';
import { stationDriver } from './stationDriver.mjs';

// Compare the same instant with and without the projected light. Use the
// actual mirror camera, then look back towards the car and isolate the paint.
function compare() {
  const {
    scene,
    cam,
    lb: {
      e: { r, post },
      U,
    },
  } = window;
  const render = r.render;
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      r.render = render;
      reject(Error('Missing reversing mirror pass'));
    }, 5000);
    r.render = function (s, c) {
      if (c.name !== 'Rear view' || !U.uReverseLeft.value.w) return render.call(this, s, c);
      clearTimeout(timeout);
      r.render = render;
      const target = r.getRenderTarget();
      const pair = scene.getObjectByName('Reversing lights');
      const bay = scene.getObjectByName('Station parking bay');
      const w = 384,
        h = 216;
      const surface = post.mips[0].clone();
      surface.depthBuffer = true;
      surface.setSize(w, h);
      const half = (v) => (v < 1024 ? v / 16777216 : ((v % 1024) + 1024) * 2 ** ((v >> 10) - 25));
      function frame(view, active) {
        U.uReverseLeft.value.w = active;
        r.clear();
        render.call(r, s, view);
        const data = new Uint16Array(w * h * 4);
        r.readRenderTargetPixels(surface, 0, 0, w, h, data);
        return data;
      }
      function sample(view, paint = false) {
        const base = frame(view, 0),
          lit = frame(view, 1);
        let bare;
        if (paint) {
          bay.visible = false;
          bare = frame(view, 1);
          bay.visible = true;
        }
        let pixels = 0,
          blue = 0,
          peak = 0;
        for (let i = 0; i < lit.length; i += 4) {
          const gain = half(lit[i + 2]) - half(base[i + 2]);
          if (gain < 0.002) continue;
          pixels++;
          peak = Math.max(peak, gain);
          if (bare && half(lit[i + 2]) > 1.3 * half(lit[i]) && Math.abs(half(lit[i + 2]) - half(bare[i + 2])) > 0.015)
            blue++;
        }
        return { pixels, blue, peak };
      }
      try {
        r.setRenderTarget(surface);
        const mirror = sample(c, true);
        const cabin = sample(cam);
        const eye = cam.clone();
        const body = pair.parent;
        eye.position.copy(body.localToWorld(cam.position.clone().set(-7.2, 2.1, 1.3)));
        eye.lookAt(body.localToWorld(cam.position.clone().set(-2.2, 0.35, 0)));
        eye.aspect = w / h;
        eye.fov = 52;
        eye.updateProjectionMatrix();
        eye.updateMatrixWorld(true);
        const rear = sample(eye, true);
        resolve({ mirror, cabin, rear, wet: U.uShower.value, led: pair.children.length });
      } catch (error) {
        reject(error);
      } finally {
        U.uReverseLeft.value.w = 1;
        bay.visible = true;
        surface.dispose();
        r.setRenderTarget(target);
        r.clear();
        render.call(this, s, c);
      }
    };
  });
}

await stationDriver('Reversing lights', async ({ page, small, tap, select, shot, cdp }) => {
  const pad = small && (await page.locator('.street-pad').boundingBox());
  const stick = (type, amount) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints:
        type === 'touchEnd' ? [] : [{ x: pad.x + pad.width / 2, y: pad.y + pad.height / 2 - amount * 22, id: 1 }],
    });
  async function move(dir, observe) {
    const key = dir === 1 ? 'w' : 's';
    if (small) {
      await stick('touchStart', 0);
      await stick('touchMove', dir);
    } else await page.keyboard.down(key);
    try {
      return await observe();
    } finally {
      if (small) {
        await stick('touchEnd', 0);
        await tap('Brake');
      } else {
        await page.keyboard.up(key);
        await page.keyboard.press('Space');
      }
      await page.waitForSelector('.street-head span:text("Driving · 0 km/h")', { timeout: 4500 });
      assert.ok(
        await page.evaluate(
          () => !window.lb.U.uReverseLeft.value.w && !window.scene.getObjectByName('Reversing lights'),
        ),
      );
    }
  }
  await select('Street lighting', 'night');
  await select('Weather', small ? 'rain' : 'clear');
  await page.waitForFunction(
    (wet) => window.lb.U.uNight.value > 0.8 && (!wet || window.lb.U.uShower.value > 0.85),
    small,
  );
  await move(1, async () => {
    await page.waitForFunction(() => window.scene.getObjectByName('Station estate').position.x > 969.46, null, {
      timeout: 5000,
    });
    assert.equal(await page.evaluate(() => window.lb.U.uReverseLeft.value.w), 0);
  });
  const prefix = small ? 'rain' : 'dry';
  const sample = await move(-1, async () => {
    await page.waitForFunction(() => window.lb.U.uReverseLeft.value.w === 1);
    const results = await page.evaluate(compare);
    await shot(prefix + '-mirror');
    return results;
  });
  console.log(prefix, sample);
  assert.equal(sample.led, 2);
  assert.ok(sample.rear.blue > 60 && sample.rear.peak > 0.08);
  assert.ok(sample.mirror.pixels > 20);
  assert.equal(sample.cabin.pixels, 0);
  assert.equal(sample.wet > 0.8, small);
  if (small) await tap('Third person');
  else await page.keyboard.press('v');
  await page.waitForTimeout(450);
  await move(-1, async () => {
    await page.waitForFunction(() => window.lb.U.uReverseLeft.value.w === 1);
    await page.waitForTimeout(150);
    await shot(prefix + '-rear');
  });
  if (small) await tap('Park and exit (E)');
  else await page.keyboard.press('e');
  await page.waitForFunction(() => !window.scene.getObjectByName('Station parking bay').visible);
  assert.equal(await page.evaluate(() => window.lb.U.uReverseLeft.value.w), 0);
});
