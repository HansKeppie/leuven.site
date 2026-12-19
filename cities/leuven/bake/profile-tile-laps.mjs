import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [url = 'http://127.0.0.1:8787', out = 'shots/tile-laps'] = process.argv.slice(2);
const { hostname, origin } = new URL(url);
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(hostname), 'Use the local production server');
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL ?? 'chrome',
  args: process.env.LEUVEN_VULKAN ? ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=vulkan'] : ['--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({ viewport: { width: 640, height: 420 } });
  page.setDefaultTimeout(120000);
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', '"mini"');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.language.v1', 'en');
  });
  await page.goto(origin + '/?roam=966.16,-152.60,-1.151&camera=third&pitch=-0.16&light=day&torch=off',
    { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.street-head span:text("Free roam")');
  await page.waitForFunction(() => window.lb.e.city.pending === 0);
  const result = await page.evaluate(async () => {
    const { e } = window.lb, { city, post, r } = e;
    // Keep simulation and player location fixed. Move the lens through the
    // same tile selections in reverse order on alternate laps.
    const { scene, camera, options } = await new Promise(resolve => {
      const render = post.render;
      post.render = function (scene, camera, options) {
        post.render = render;
        e.manual = true;
        resolve({ scene, camera: camera.clone(), options });
        return render.apply(this, arguments);
      };
    });
    const laps = [];
    const residents = () => [...city.tiles.values()].filter(t => t.state === 2);
    const seen = new Set(residents().map(t => t.key));
    const arrays = new WeakMap();
    const uploaded = new WeakSet();
    let lap;
    const evict = city.evict;
    city.evict = function () {
      const before = residents();
      evict.call(city);
      for (const t of before) if (t.state !== 2) lap.evicted.push(t.key);
    };
    const build = city.build;
    city.build = function (tile, decoded) {
      if (seen.has(tile.key)) lap.rebuilt.push(tile.key);
      seen.add(tile.key);
      for (const array of Object.values(decoded.s)) arrays.set(array.buffer, tile.key);
      return build.call(city, tile, decoded);
    };
    const gl = r.getContext(), submit = gl.bufferData;
    gl.bufferData = function (target, data) {
      const key = arrays.get(data?.buffer);
      if (key) {
        lap.uploads++;
        if (uploaded.has(data.buffer)) lap.reuploads++;
        uploaded.add(data.buffer);
      }
      return submit.apply(this, arguments);
    };
    const decode = city.decode;
    const requests = new Set([...city.tiles.values()].filter(t => t.state !== 0).map(t => t.key));
    city.decode = function (url, args) {
      const match = url.match(/\/city\/([bgmtlf])\/([^/]+)\.bin/);
      if (match && args?.blockTileSize) {
        const key = match[1] + match[2];
        if (requests.has(key)) lap.repeats.push(key);
        requests.add(key);
        lap.requests++;
      }
      return decode.apply(this, arguments);
    };
    for (let i = 0; i < 10; i++) {
      lap = { evicted: [], rebuilt: [], repeats: [], requests: 0, uploads: 0, reuploads: 0, intervals: [] };
      const direction = i % 2 ? -1 : 1;
      let previous = performance.now();
      for (let step = 0; step < 120; step++) {
        await new Promise(requestAnimationFrame);
        const now = performance.now();
        lap.intervals.push(now - previous);
        previous = now;
        const angle = direction * step * Math.PI / 60;
        const x = 995 + 64 * Math.cos(angle), z = -152 + 52 * Math.sin(angle);
        camera.position.set(x, city.height(x, z) + 2, z);
        camera.lookAt(x - direction * Math.sin(angle), camera.position.y, z + direction * Math.cos(angle));
        camera.updateMatrixWorld();
        e.frustum.setFromProjectionMatrix(camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse));
        city.update(camera, e.frustum, camera.position, 2);
        post.render(scene, camera, options);
      }
      const { tiles, mb } = city.stats();
      const near = residents().filter(t => !['f', 'l'].includes(t.kind));
      laps.push({ ...lap, tiles, mb, nearBytes: near.reduce((sum, t) => sum + t.bytes, 0), geometries: r.info.memory.geometries });
    }
    return { laps, budget: city.budget * Math.min(1, city.quality) };
  });
  await writeFile(join(out, 'laps.json'), JSON.stringify(result));
  for (const [index, lap] of result.laps.entries()) {
    const sorted = [...lap.intervals].sort((a, b) => a - b);
    console.log(index + 1, lap.tiles, lap.mb, lap.geometries, lap.evicted.length, lap.repeats.length,
      lap.rebuilt.length, lap.uploads, lap.reuploads, sorted[113].toFixed(1), Math.max(...lap.intervals.slice(0, 5)).toFixed(1));
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
