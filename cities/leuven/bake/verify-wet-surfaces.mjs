import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { UnsignedByteType } from 'three';

const [origin = 'http://127.0.0.1:8787', out = 'shots/wet-surfaces'] = process.argv.slice(2);
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(origin).hostname));
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 900, height: 570 } });
page.setDefaultTimeout(45000);
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (/shader error|webgl.*invalid/i.test(m.text())) errors.push(m.text()); });
try {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  for (const [site, drop] of [['oude-markt', '-77,195,0.22'], ['bondgenotenlaan', '208,54.86,1.853']]) {
    const url = origin + '/?roam=' + drop + '&light=night&pitch=-0.36&camera=first&torch=off';
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.locator('.explore:enabled').waitFor();
    const settings = page.locator('.roam-options > summary');
    await settings.click();
    await page.getByLabel('Weather', { exact: true }).selectOption('rain');
    await settings.click();
    await page.keyboard.press('h');
    await page.waitForFunction(() => {
      const { U } = window.lb;
      return U.uShower.value > .97 && U.uWet.value > .81 && U.uStreetMaterials.value > .5;
    });
    const data = await page.evaluate(async type => {
      const { e, U } = window.lb, { post, r, canvas } = e;
      // Record the ordinary frame first. A separate pass identifies the
      // material and the painted bars at those same pixel coordinates.
      const copy = document.createElement('canvas');
      const w = copy.width = canvas.width, h = copy.height = canvas.height;
      const ctx = copy.getContext('2d');
      const { scene, cam } = await new Promise(resolve => {
        const render = post.render;
        post.render = function (scene, cam, ...args) {
          post.render = render;
          const result = render.call(this, scene, cam, ...args);
          ctx.drawImage(canvas, 0, 0);
          resolve({ scene, cam });
          return result;
        };
      });
      const image = ctx.getImageData(0, 0, w, h).data;
      const target = new post.rt.constructor(w, h, { type });
      const pixels = new Uint8Array(w * h * 4);
      const surfaces = new Map(), normal = 'gl_FragColor=vec4(fog(c,vW,cameraPosition),1.);';
      const mask = 'gl_FragColor=vec4(setts?1.:asphalt?.5:0.,pavement.ao,alb.g,1.);';
      try {
        scene.traverse(o => {
          const m = o.material;
          if (!m?.isShaderMaterial || !m.fragmentShader.includes('uPal[41]') ||
              !m.fragmentShader.includes(normal) || surfaces.has(m)) return;
          surfaces.set(m, m.fragmentShader);
          m.fragmentShader = m.fragmentShader.replace(normal, mask);
          m.needsUpdate = true;
        });
        r.setRenderTarget(target);
        r.clear();
        r.render(scene, cam);
        r.readRenderTargetPixels(target, 0, 0, w, h, pixels);
      } finally {
        for (const [m, source] of surfaces) {
          m.fragmentShader = source;
          m.needsUpdate = true;
        }
        r.setRenderTarget(null);
        target.dispose();
      }
      const groups = { crowns: [], joints: [], asphalt: [], paint: [] };
      const weights = { crowns: 0, joints: 0, asphalt: 0, paint: 0 };
      for (let y = 0; y < .48*h; y++) for (let x = .1*w|0; x < .9*w; x++) {
        const i = (w*y + x) * 4, j = (w*(h-y-1) + x) * 4;
        const light = image[j]*.2126 + image[j+1]*.7152 + image[j+2]*.0722;
        let group;
        if (pixels[i] === 255) {
          if (pixels[i+1] > 232) group = 'crowns';
          if (pixels[i+1] < 140) group = 'joints';
        } else if (pixels[i] === 128) {
          if (pixels[i+2] > 92) group = 'paint';
          if (pixels[i+2] < 38) group = 'asphalt';
        }
        if (!group) continue;
        groups[group].push(light);
        weights[group] += pixels[i+3] / 255;
      }
      const stats = {};
      for (const [name, values] of Object.entries(groups)) {
        if (!values.length) continue;
        values.sort((a,b) => a-b);
        stats[name] = { n: values.length, median: values[values.length >> 1], film: weights[name] / values.length };
      }
      return { shot: copy.toDataURL('image/jpeg', .84), stats, wet: U.uWet.value, night: U.uNight.value };
    }, UnsignedByteType);
    await writeFile(join(out, site + '.jpg'), Buffer.from(data.shot.split(',')[1], 'base64'));
    console.log(site, data.stats, data.wet, data.night);
    assert.equal(data.night, 1);
    const { crowns, joints, asphalt, paint } = data.stats;
    if (site === 'oude-markt') {
      assert.ok(crowns.n > 10000 && joints.n > 1000);
      assert.ok(crowns.median > joints.median * 1.5 && crowns.film < joints.film * .6);
    } else {
      assert.ok(asphalt.n > 20000 && paint.n > 2500);
      assert.ok(paint.median > asphalt.median * 2 && paint.film < asphalt.film * .6);
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
