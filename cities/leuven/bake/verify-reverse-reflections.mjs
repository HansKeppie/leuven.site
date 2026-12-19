import assert from 'node:assert/strict';
import { parkingControls, stationDriver } from './stationDriver.mjs';

// Compare each reflection with the same frozen scene. The direct light,
// rain, brake meshes and the other reflections stay in the picture.
function sample() {
  const {
    scene,
    cam,
    lb: {
      e: { r, post },
      U,
    },
  } = window;
  const previous = r.getRenderTarget();
  const surface = post.mips[0].clone();
  const h = 480,
    w = Math.round(cam.aspect * h);
  surface.depthBuffer = true;
  surface.setSize(w, h);
  const lamps = U.uWetLamps.value,
    gain = lamps.map((l) => l.w);
  const half = (v) => (v < 1024 ? v / 16777216 : ((v % 1024) + 1024) * 2 ** ((v >> 10) - 25));
  function frame(off) {
    lamps.forEach((v, i) => (v.w = i === off ? 0 : gain[i]));
    r.clear();
    r.render(scene, cam);
    const data = new Uint16Array(w * h * 4);
    r.readRenderTargetPixels(surface, 0, 0, w, h, data);
    return data;
  }
  try {
    r.setRenderTarget(surface);
    const all = frame(-1);
    return lamps.map((l, i) => {
      const prior = frame(i);
      let count = 0,
        x = 0,
        y = 0,
        red = 0,
        blue = 0,
        peak = 0;
      for (let j = 0; j < w * h; j++) {
        const a = half(all[4 * j]) - half(prior[4 * j]),
          b = half(all[4 * j + 2]) - half(prior[4 * j + 2]);
        const delta = Math.max(a, b);
        if (delta < 0.003) continue;
        count++;
        x += j % w;
        y += Math.floor(j / w);
        red += a;
        blue += b;
        peak = Math.max(peak, delta);
      }
      return {
        gain: gain[i],
        white: U.uWetLines.value[i].w,
        count,
        x: x / count / w,
        y: y / count / h,
        red,
        blue,
        peak,
      };
    });
  } finally {
    lamps.forEach((v, i) => (v.w = gain[i]));
    r.setRenderTarget(previous);
    surface.dispose();
  }
}

await stationDriver('Wet reversing lights', async ({ page, small, tap, cdp, select, shot }) => {
  const move = await parkingControls({ page, small, tap, cdp });
  await select('Street lighting', 'night');
  await select('Weather', 'rain');
  if (small) await tap('Third person');
  else await page.keyboard.press('v');
  await page.waitForFunction(() => window.lb.U.uNight.value > 0.8 && window.lb.U.uShower.value > 0.85);
  await move(
    1,
    async () =>
      await page.waitForFunction(() => window.scene.getObjectByName('Station estate').position.x > 969.46, null, {
        timeout: 5000,
      }),
  );
  const values = await move(-1, async () => {
    await page.waitForFunction(
      () => window.lb.U.uWetLampCount.value === 4 && window.lb.U.uWetLines.value[2].w === 1,
      null,
      { timeout: 3500 },
    );
    await page.waitForTimeout(140);
    const data = await page.evaluate(sample);
    await shot(small ? 'mini-wet' : 'wet');
    return data;
  });
  console.log(small, JSON.stringify(values));
  assert.deepEqual(
    values.map((v) => v.white),
    [0, 0, 1, 1],
  );
  for (const i of [0, 1]) {
    const stop = values[i],
      white = values[i + 2];
    assert.ok(stop.red > 5 * stop.blue && white.blue > white.red);
    assert.ok(white.count > 120 && white.count < stop.count);
    assert.ok(Math.abs(white.x - stop.x) < 0.06);
  }
  assert.ok(values[2].x < values[3].x);
  await select('Weather', 'clear');
  await page.waitForFunction(() => window.lb.U.uShower.value < 0.02);
  await move(-1, async () => {
    await page.waitForFunction(() => window.lb.U.uReverseLeft.value.w === 1);
    assert.equal(await page.evaluate(() => window.lb.U.uWetLampCount.value), 0);
    await shot(small ? 'mini-clear' : 'clear');
  });
});
