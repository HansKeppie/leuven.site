import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const [origin = 'http://localhost:8795', mode = 'bike', quality = 'mini', dir = '/tmp/leuven-spiral'] =
  process.argv.slice(2);
const bike = mode === 'bike',
  out = dir + '/' + mode;
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 980, height: 610 }, serviceWorkers: 'block' });
const errors = [];
page.on('pageerror', (err) => errors.push(err.message));
page.on('console', (m) => {
  if (/shader error|webgl.*invalid|unavailable/i.test(m.text())) errors.push(m.text());
});
await page.context().route('**/*', (r) => {
  const req = r.request(),
    url = new URL(req.url());
  if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return r.abort();
  return r.continue();
});
await page.context().routeWebSocket('**/*', (socket) => socket.close());
await page.addInitScript((q) => {
  localStorage.setItem('leuven.multiplayer', 'off');
  localStorage.setItem('lb.quality', JSON.stringify(q));
  sessionStorage.setItem('lb.force', '1');
}, quality);
const key = page.keyboard;
const read = () =>
  page.evaluate(() => {
    const { x, y, z } = window.lb.U.uTorch.value;
    return {
      x,
      y: y - 1.43,
      z,
      yaw: window.cam.rotation.y,
      ride: window.scene.getObjectByName('Leuven · city bike')?.visible,
    };
  });
const shot = async (n) => {
  console.log(n, await read());
  await page.screenshot({ path: out + n + '.jpg', quality: 90 });
};
try {
  await page.goto(origin + '/?roam=1048.27,-119.14,-2.8866&light=day&pitch=-0.145', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.street-head span:text("Free roam")', { timeout: 60000 });
  await page.evaluate(() => {
    const post = window.lb.e.post,
      draw = post.render;
    window.framesSeen = [];
    post.render = function (scene, cam, ...args) {
      window.scene = scene;
      window.cam = cam;
      const { x, y, z } = window.lb.U.uTorch.value;
      window.framesSeen.push([x, y - 1.43, z]);
      return draw.call(this, scene, cam, ...args);
    };
  });
  await page.waitForFunction(
    () => window.scene?.getObjectByName('Fietsspiraal Station Leuven') && window.lb.e.city.pending === 0,
  );
  await key.press('h');
  if (bike) await key.press('c');
  await page.waitForTimeout(500);
  await shot('start');
  if (bike) assert.equal((await read()).ride, true);
  if (!bike) await key.down('Shift');
  await key.down('w');
  for (const y of [30.5, 31.8, 33.6, 35.6, 37.25, 38.3]) {
    await page.waitForFunction((y) => window.lb.U.uTorch.value.y > y + 1.43, y, { timeout: 35000 });
    await shot('at' + y);
  }
  await key.up('w');
  if (bike) {
    await key.down('s');
    await page.waitForTimeout(1700);
    await key.up('s');
    await key.down('a');
    await page.waitForFunction(() => Math.cos(window.cam.rotation.y - 1.81) > 0.992);
    await key.up('a');
  } else {
    await page.mouse.move(90, 300);
    await page.mouse.down();
    await page.mouse.move(875, 300);
    await page.mouse.up();
  }
  await shot('return');
  await key.down('w');
  await page.waitForFunction(() => window.lb.U.uTorch.value.z < -117 && window.lb.U.uTorch.value.y < 31.18, null, {
    timeout: 85000,
  });
  await key.up('w');
  await shot('end');
  const positions = await page.evaluate(() => window.framesSeen);
  const maxStep = Math.max(...positions.slice(1).map((p, i) => Math.abs(p[1] - positions[i][1])));
  console.log('frames', positions.length, 'max step', maxStep);
  assert.ok(maxStep < 0.15);
  assert.ok(Math.max(...positions.map((p) => p[0])) > 1097);
  assert.equal((await read()).ride, bike);
  assert.deepEqual(errors, []);
} catch (err) {
  console.log(errors);
  await shot('fail');
  throw err;
} finally {
  await browser.close();
}
