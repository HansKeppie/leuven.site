import assert from 'node:assert/strict';
import { stationDriver } from './stationDriver.mjs';

// Compare consecutive frames from the estate's own asymmetric lens.
// Move only the test camera along the bay and keep the current bike positions.
// Read the ungraded fraction of sky in the metal reflection so other lighting
// and occluders do not obscure a change in the highlight.

function chromeTest({ runs, offset }) {
  return new Promise((resolve, reject) => {
    const {
      scene,
      lb: {
        e: { r },
      },
    } = window;
    const render = r.render;
    const timer = setTimeout(() => {
      r.render = render;
      reject(Error('No rear lens'));
    }, 5000);
    r.render = function (s, c) {
      if (c.name !== 'Rear view') return render.call(this, s, c);
      clearTimeout(timer);
      r.render = render;
      const batch = s.getObjectByName('Leuven close-rack1');
      const before = r.getRenderTarget(),
        normal = before.clone(),
        reference = before.clone();
      const w = before.width,
        h = before.height;
      const old = batch.material;
      const visible = batch.visible;
      const cam = c.clone(),
        eye = c.position;
      const methods = ['sharp', 'filtered'];
      const variants = methods.map((name) => {
        const mat = old.clone();
        mat.customProgramCacheKey = () => old.customProgramCacheKey() + ' rack' + name;
        mat.onBeforeCompile = (shader, renderer) => {
          old.onBeforeCompile.call(old, shader, renderer);
          if (name === 'sharp')
            shader.fragmentShader = shader.fragmentShader.replace(
              'float edge=min(.85,.42*skySpan);',
              'float edge=0.;',
            );
          shader.fragmentShader = shader.fragmentShader
            .replace(
              'vec3 env=mix(uGndCol*.33,uSkyCol,skyline);',
              'if(kind==7.){gl_FragColor=vec4(vec3(skyline),1.);return;} $&',
            )
            .replace('#include <opaque_fragment>', 'discard;');
        };
        return mat;
      });
      function sample(mode, k) {
        batch.material = variants[mode];
        const probe = k === 1 ? normal : reference;
        probe.setSize(w * k, h * k);
        r.setRenderTarget(probe);
        r.clear();
        render.call(r, batch, cam);
        const data = new Uint16Array(w * h * k * k * 4);
        r.readRenderTargetPixels(probe, 0, 0, w * k, h * k, data);
        const pixels = new Float32Array(w * h);
        for (let y = 0; y < h * k; y++)
          for (let x = 0; x < w * k; x++) {
            const val = data[4 * (y * w * k + x)];
            if (val)
              pixels[Math.floor(y / k) * w + Math.floor(x / k)] +=
                (val < 1024 ? val / 16777216 : ((val % 1024) + 1024) * 2 ** ((val >> 10) - 25)) / (k * k);
          }
        return pixels;
      }
      const sums = methods.map(() => ({ error: 0, energy: 0, temporal: 0 })),
        last = [];
      let total = 0,
        prior;
      const oldClear = r.getClearColor(old.color.clone()),
        alpha = r.getClearAlpha();
      try {
        r.setClearColor(0, 0);
        batch.visible = true;
        for (let step = 0; step < runs; step++) {
          const m = offset - step * 0.022;
          cam.position.set(eye.x + m * Math.cos(0.42), eye.y, eye.z - m * Math.sin(0.42));
          cam.updateMatrixWorld(true);
          const ref = sample(0, 4);
          total += ref.reduce((sum, n) => sum + n, 0);
          for (let j = 0; j < methods.length; j++) {
            const p = sample(j, 1),
              t = sums[j];
            for (let i = 0; i < p.length; i++) {
              t.energy += p[i];
              t.error += (ref[i] - p[i]) ** 2;
              if (step) {
                const delta = p[i] - last[j][i];
                t.temporal += (delta - ref[i] + prior[i]) ** 2;
              }
            }
            last[j] = p;
          }
          prior = ref;
        }
        resolve({ w, total, sums });
      } catch (error) {
        reject(error);
      } finally {
        r.setClearColor(oldClear, alpha);
        batch.material = old;
        batch.visible = visible;
        for (const mat of variants) mat.dispose();
        r.setRenderTarget(before);
        normal.dispose();
        reference.dispose();
      }
      return render.call(this, s, c);
    };
  });
}
await stationDriver('Filtered chrome', async ({ page, small, shot }) => {
  await shot(small ? 'mini-seat' : 'seat');
  for (const offset of [2.4, 4.4]) {
    const { w, total, sums } = await page.evaluate(chromeTest, { runs: 12, offset });
    const [sharp, filtered] = sums;
    console.log({ w, offset, total, sharp, filtered });
    assert.equal(w, small ? 144 : 288);
    assert.ok(total > 400);
    assert.ok(Math.abs(filtered.energy / total - 1) < 0.1);
    assert.ok(filtered.error < sharp.error * 0.94);
    assert.ok(filtered.temporal < sharp.temporal * 0.9);
  }
});
