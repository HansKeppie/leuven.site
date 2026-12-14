import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

await streetWalk('loosbeek', async ({ page, arrive, walk, look, overhead }) => {
  const p = (x, z) => ({ x, z });
  // Check visibility through the actual camera, terrain, trees and buildings.
  // Tint only the two reaches beside the crossing in a separate diagnostic
  // frame. Keep the original fragment discards and depth tests.
  async function waterVisible(expected) {
    const original = await page.evaluate(() => {
      const m = window.lb.e.city.mats.water;
      const shader = m.fragmentShader;
      m.fragmentShader = shader.replace(
        /}\s*$/,
        'if (abs(vW.x-4325.)<33. && abs(vW.z-2349.)<15.) gl_FragColor=vec4(3.,0.,3.,1.); }',
      );
      m.needsUpdate = true;
      return shader;
    });
    try {
      await page.waitForTimeout(400);
      const shot = await page.screenshot({ type: 'png' });
      const n = await page.evaluate(async (data) => {
        const img = new Image();
        img.src = 'data:image/png;base64,' + data;
        await img.decode();
        const canvas = document.createElement('canvas');
        const w = (canvas.width = img.width),
          h = (canvas.height = img.height);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const rgba = ctx.getImageData(0, 0, w, h).data;
        let count = 0;
        for (let i = 0; i < rgba.length; i += 4) if (rgba[i] > 190 && rgba[i + 1] < 110 && rgba[i + 2] > 190) count++;
        return count;
      }, shot.toString('base64'));
      console.log('Visible Loosbeek pixels', n);
      assert.equal(n > 100, expected);
    } finally {
      await page.evaluate((shader) => {
        const m = window.lb.e.city.mats.water;
        m.fragmentShader = shader;
        m.needsUpdate = true;
      }, original);
    }
  }
  await arrive(p(4104.96, 2178.22), p(4155, 2185));
  await look('vengerstraat', p(4155, 2185), 0.01);
  await look('gardens', p(4100, 2354), 0.01);
  await walk(p(4107, 2182.55));
  await walk(p(4130, 2185.9));
  await look('houses', p(4325, 2349), -0.04);
  await waterVisible(false);
  await walk(p(4154, 2188.14));
  await look('back', p(4078, 2177), 0.018);
  await walk(p(4173, 2188));
  await look('orchard', p(4177, 2254), 0.022);
  await arrive(p(4330.2, 2314), p(4317, 2357));
  await look('slope', p(4317, 2357), -0.033);
  await walk(p(4324.5, 2334));
  await walk(p(4320.74, 2346.15));
  await look('headwall', p(4318, 2351), -0.12);
  await walk(p(4319.72, 2349.2));
  await look('west', p(4306, 2354), -0.32);
  await waterVisible(true);
  await walk(p(4317.1, 2357.2));
  await walk(p(4312.98, 2371.8));
  await look('north', p(4326, 2340), 0.02);
  await arrive(p(4325.2, 2349), p(4316, 2349));
  await look('down', p(4333, 2350), -0.27);
  await look('paving', p(4333, 2350), -0.42);
  await arrive(p(4320.36, 2371.8), p(4339, 2310), undefined, true);
  await walk(p(4324.8, 2357.2));
  await walk(p(4327.34, 2349.2));
  await look('east', p(4337, 2348), -0.234);
  await waterVisible(true);
  await walk(p(4329.7, 2342));
  await walk(p(4339.7, 2310));
  await look('return', p(4348, 2278), 0.042);
  await arrive(p(4325, 2349), p(4317, 2352));
  await overhead(p(4210, 2284), 225);
});
