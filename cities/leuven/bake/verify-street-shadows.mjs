// Compare the same world samples at different screen positions in real WebGL.
import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';
import { UnsignedByteType } from 'three';

const origin = new URL(process.argv[2] ?? 'http://localhost:8787');
const engine = process.argv[3] === 'webkit' ? 'webkit' : 'chrome';
const browser = engine === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'chrome' });
const errors = [];

async function shadowEdge(page) {
  return page.evaluate(async (byteType) => {
    const { e, U } = window.lb;
    const { scene, camera } = await new Promise((resolve) => {
      const render = e.post.render;
      e.post.render = function (scene, camera, options) {
        e.post.render = render;
        resolve({ scene, camera });
        return render.call(this, scene, camera, options);
      };
    });
    const originalDirection = U.uSunDir.value.clone();

    const materials = new Map();
    const result = 'gl_FragColor=vec4(fog(c,vW,cameraPosition),1.);';
    const sample = 'gl_FragColor=vec4(shadowAt(vW,terrainN(vW.xz,2.1)),1.,0.,1.);';
    // Expose the static shadow term in the existing pavement material. Leave the
    // actual light matrix, depth buffer, geometry, and fragment coordinates intact.
    scene.traverse((object) => {
      const material = object.material;
      if (!material?.isShaderMaterial || !material.fragmentShader.includes('uPal[41]') ||
        !material.fragmentShader.includes(result) || materials.has(material)) return;
      materials.set(material, material.fragmentShader);
      material.fragmentShader = material.fragmentShader.replace(result, sample);
      material.needsUpdate = true;
    });

    const { r, post } = e;
    const { w, h } = post;
    // Both browsers can read RGBA8 without depending on half-float readback.
    const rt = new post.rt.constructor(w, h, { type: byteType });
    function raster(dx, dy) {
      const pixels = new Uint8Array(w * h * 4);
      camera.setViewOffset(w, h, dx, dy, w, h);
      r.setRenderTarget(rt);
      r.clear();
      r.render(scene, camera);
      r.readRenderTargetPixels(rt, 0, 0, w, h, pixels);
      return pixels;
    }
    const ground = (pixels, i) => pixels[i + 1] === 255 && pixels[i + 2] === 0;

    e.manual = true;
    try {
      const dx = 17, dy = 11;
      U.uSunDir.value.set(-5, 3.8, 4).normalize();
      e.sDirty = true;
      e.streetShadow(camera.position);
      const original = raster(0, 0), shifted = raster(dx, dy);
      let edges = 0, changed = 0;
      for (let y = 24; y < h * .53; y++) for (let x = 28; x < w * .80; x++) {
        const i = (y * w + x) * 4, j = ((y + dy) * w + x - dx) * 4;
        if (!ground(original, i) || !ground(shifted, j)) continue;
        const a = original[i] / 255, b = shifted[j] / 255;
        if (Math.max(a, b) < .02 || Math.min(a, b) > .98) continue;
        edges++;
        if (Math.abs(a - b) > .025) changed++;
      }
      return { edges, changed, materials: materials.size };
    } finally {
      camera.clearViewOffset();
      U.uSunDir.value.copy(originalDirection);
      e.sDirty = true;
      for (const [material, source] of materials) {
        material.fragmentShader = source;
        material.needsUpdate = true;
      }
      r.setRenderTarget(null);
      rt.dispose();
      e.manual = false;
    }
  }, UnsignedByteType);
}

try {
  for (const [name, view] of [['Oude Markt', '-77,195,520,160,40'], ['Bondgenotenlaan', '274,36,520,100,40']]) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (entry) => {
      if (entry.type() === 'error' && /shader error|webgl.*invalid/i.test(entry.text())) errors.push(entry.text());
    });
    await page.addInitScript(() => localStorage.setItem('lb.quality', '"low"'));
    const url = new URL(origin);
    url.hash = view;
    await page.goto(url.href, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.lb?.e?.city && !document.querySelector('.boot'), null, { timeout: 90000 });
    await page.locator('.drop-in').click();
    await page.waitForSelector('.street-head span:text("Free roam")');
    await page.keyboard.press('v');
    await page.waitForFunction(() => window.lb.e.city.pending === 0 && window.lb.e.city.stats().queue === 0 && window.lb.U.uShadowOn.value === 1);
    const result = await shadowEdge(page);
    assert.ok(result.materials > 0 && result.edges > 1000, `${name} had too few shadow samples: ${JSON.stringify(result)}`);
    assert.ok(result.changed / result.edges < .01, `${name} shadow shifted with the screen: ${JSON.stringify(result)}`);
    console.log(engine, name, result);
    await page.getByRole('button', { name: 'Map', exact:true }).click();
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
