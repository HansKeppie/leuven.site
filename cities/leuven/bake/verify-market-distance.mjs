import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { guitarist } from '../../../shared/groteMarkt.ts';

const [url = 'http://127.0.0.1:8787', out = 'shots/market-distance'] = process.argv.slice(2);
const { hostname, origin } = new URL(url);
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(hostname));
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL ?? 'chrome',
  args: process.env.LEUVEN_VULKAN ? ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=vulkan'] : ['--enable-unsafe-swiftshader'],
});
try {
  for (const [label, degrees, distance, width, height] of [['west', 201, 72, 390, 844], ['east', 332, 78, 844, 390]]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true });
    const errors = [], requests = [];
    page.setDefaultTimeout(120000);
    page.on('pageerror', err => errors.push(err.message));
    page.on('request', request => {
      const file = new URL(request.url()).pathname.split('/').at(-1);
      if (['GroteMarkt.mp3', 'GitaarKoffer.glb', 'Straatmuzikant.glb'].includes(file)) requests.push(file);
    });
    await page.addInitScript(() => {
      sessionStorage.setItem('lb.force', '1');
      localStorage.setItem('lb.quality', '"mini"');
      localStorage.setItem('leuven.multiplayer', 'off');
      localStorage.setItem('leuven.walkTips.v1', 'seen');
      localStorage.setItem('leuven.language.v1', 'en');
    });
    const angle = degrees * Math.PI / 180;
    const x = guitarist.x + distance * Math.cos(angle), z = guitarist.z + distance * Math.sin(angle);
    const yaw = Math.atan2(x - guitarist.x, z - guitarist.z);
    await page.goto(origin + '/?roam=' + [x, z, yaw] + '&camera=first&pitch=-0.015&light=day', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.street-head span:text("Free roam")');
    await page.evaluate(() => {
      const { post, r } = window.lb.e;
      const render = post.render, draw = r.renderBufferDirect;
      window.drawn = new Set();
      r.renderBufferDirect = function (camera, scene, geometry, material, object) {
        if (window.drawing) {
          for (let o = object; o; o = o.parent) {
            if (['Musician', 'Schildersezel', 'Guitar case', 'Terrace guest'].includes(o.name)) window.drawn.add(o.name);
          }
        }
        return draw.apply(this, arguments);
      };
      post.render = function (scene, camera) {
        window.drawing = true;
        window.eye = camera.position;
        try { return render.apply(this, arguments); } finally { window.drawing = false; }
      };
    });
    await page.waitForFunction(() => window.eye && !window.lb.e.city.pending);
    await page.waitForFunction(() => ['Musician', 'Schildersezel', 'Guitar case'].every(name => window.drawn.has(name)));
    const result = await page.evaluate(({ x, z }) => ({
      distance: Math.hypot(window.eye.x - x, window.eye.z - z), drawn: [...window.drawn],
    }), guitarist);
    console.log(label, result, requests);
    await page.screenshot({ path: join(out, label + '.jpg'), quality: 92 });
    assert.ok(result.distance > 65);
    assert.deepEqual(requests.sort(), ['GitaarKoffer.glb', 'Straatmuzikant.glb']);
    for (const part of ['Musician', 'Schildersezel', 'Guitar case']) assert.ok(result.drawn.includes(part), part);
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
