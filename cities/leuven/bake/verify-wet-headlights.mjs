import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
const origin = process.argv[2] ?? 'http://localhost:8787';
const brakes = process.argv.includes('--brakes');
const start = brakes ? { x: 1005, z: -132 } : { x: 1001.8, z: -141.8 };
const to = brakes ? { x: 999.63, z: -143.35 } : { x: 992, z: -149.6 };
await streetWalk('Wet headlights', async ({ page, arrive, aim, shot, position }) => {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
  });
  if (new URL(origin).protocol === 'https:') {
    await page.route('**/*', (route) => {
      const req = route.request(),
        url = new URL(req.url());
      if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
      return route.continue();
    });
    await page.context().routeWebSocket('**/*', (socket) => socket.close());
  }
  await arrive(start, to, () => window.scene.children.some((o) => o.name === 'driving'), true);
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  const weather = page.getByLabel('Weather', { exact: true });
  await page.getByLabel('Street lighting').selectOption(brakes ? 'dusk' : 'night', { force: true });
  await weather.selectOption('clear', { force: true });
  await aim(to, -0.16);
  await page.waitForTimeout(620);
  if (await page.evaluate(() => window.lb.U.uTorch.value.w > 0)) await page.keyboard.press('t');
  await shot('clear');
  console.log('First person', await position(), await page.evaluate(() => window.cam.rotation.y));
  async function frames() {
    return page.evaluate(async () => {
      const samples = [],
        counts = [];
      for (let i = 0; i < 91; i++) {
        samples.push(await new Promise((r) => requestAnimationFrame(r)));
        counts.push(window.lb.U.uWetLampCount?.value ?? 0);
      }
      const times = samples
        .slice(1)
        .map((t, i) => t - samples[i])
        .sort((a, b) => a - b);
      return { p95: times[85].toFixed(1), median: times[45].toFixed(1), peak: Math.max(...counts) };
    });
  }
  const dry = await frames();
  console.log('Dry', dry);
  assert.equal(dry.peak, 0);
  await weather.selectOption('rain', { force: true });
  await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
  const wet = await frames();
  console.log('Wet', wet);
  await shot('rain');
  await page.evaluate((brakes) => {
    const { e, U } = window.lb;
    const post = e.post,
      render = post.render;
    e.manual = true;
    window.resume = () => {
      post.render = render;
      e.manual = false;
    };
    let now = performance.now(),
      capture = false;
    // Render the same frozen turn with and without the four uniforms.
    window.timing = async (lit) => {
      post.render = function (...args) {
        if (!lit) U.uWetLampCount.value = 0;
        render.apply(this, args);
      };
      const stamps = [];
      for (let i = 0; i < 96; i++) {
        const stamp = await new Promise((r) => requestAnimationFrame(r));
        e.frame(0, now);
        if (i >= 5) stamps.push(stamp);
      }
      const deltas = stamps
        .slice(1)
        .map((t, i) => t - stamps[i])
        .sort((a, b) => a - b);
      return { p95: deltas[85].toFixed(1), median: deltas[45].toFixed(1), count: U.uWetLampCount.value };
    };
    post.render = function (...args) {
      if (!capture) return;
      const count = U.uWetLampCount.value;
      const surface = document.createElement('canvas');
      surface.width = e.canvas.width;
      surface.height = e.canvas.height;
      const ctx = surface.getContext('2d', { willReadFrequently: true });
      const frame = () => {
        render.apply(this, args);
        ctx.drawImage(e.canvas, 0, 0);
        return ctx.getImageData(0, 0, surface.width, surface.height).data;
      };
      // Isolate just the rear lamps for the red-channel comparison.
      const lights = U.uWetLamps.value.slice(0, count);
      const gain = lights.map(lamp => lamp.w);
      if (brakes) lights.forEach(lamp => { if (lamp.w < 0) lamp.w = 0; });
      else U.uWetLampCount.value = 0;
      const off = frame();
      U.uWetLampCount.value = count;
      lights.forEach((lamp, i) => { lamp.w = gain[i]; });
      const on = frame();
      let pixels = 0;
      for (let i = 0; i < on.length; i += 4) {
        const red = on[i] - off[i], green = on[i+1] - off[i+1];
        if (red > 14 && (!brakes || red > 2 * green)) pixels++;
      }
      window.changed = pixels;
    };
    const previous = new Map();
    window.findCar = (stop) => {
      for (let i = 0; i < (brakes ? 900 : 420); i++) {
        e.frame(0.06, (now += 60));
        for (const car of window.scene.children) {
          if (!car.visible || car.name !== 'driving') continue;
          const { x, z } = car.position;
          const cam = window.cam.position;
          const dx = cam.x - x,
            dz = cam.z - z,
            d = Math.hypot(dx, dz);
          if (d < 7 || d > 17) continue;
          const yaw = car.rotation.y;
          const facing = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / d;
          const centre = (dx * Math.sin(window.cam.rotation.y) + dz * Math.cos(window.cam.rotation.y)) / d;
          const steer = car.getObjectByName('Front right')?.rotation.y;
          let brightness;
          if (brakes) {
            const last = previous.get(car);
            previous.set(car, {x, z});
            const group = car.getObjectByName('Brake lights');
            if (!last || centre < .88 || facing > -.65 || group.visible !== stop) continue;
            const moved = Math.hypot(last.x-x, last.z-z);
            if (stop ? moved > .0001 : moved < .05 || Math.abs(steer) < .055) continue;
            const lamps = U.uWetLamps.value.slice(0, U.uWetLampCount.value);
            const matches = group.children.map(lamp => {
              const p = lamp.getWorldPosition(car.position.clone());
              return lamps.find(v => v.w < 0 && Math.hypot(v.x-p.x,v.y-p.y,v.z-p.z) < .01);
            });
            if (matches.some(v => !v)) continue;
            brightness = -matches[0].w;
          } else if (facing < 0.68 || centre < 0.65 || Math.abs(steer) < 0.12) continue;
          capture = true;
          e.frame(0, now);
          capture = false;
          if (window.changed < (brakes ? 75 : 220)) continue;
          return { x, z, d, steer, facing, centre, brightness, changed: window.changed, lamps: U.uWetLampCount?.value ?? 0 };
        }
      }
    };
  }, brakes);
  const stopped = brakes && await page.evaluate(() => window.findCar(true));
  if (brakes) {
    await shot('stopped');
    console.log('Stopped', stopped);
    assert.ok(stopped?.brightness > .5);
  }
  const first = await page.evaluate(() => window.findCar(false));
  console.log('Turn', first);
  await shot('turn');
  assert.ok(first?.lamps >= 2 && first.lamps <= 4 && first.changed >= (brakes ? 75 : 220));
  if (brakes) assert.ok(stopped.brightness > first.brightness * 3);
  const off = await page.evaluate(() => window.timing(false));
  const on = await page.evaluate(() => window.timing(true));
  console.log('Same frame, mini', { off, on });
  assert.equal(off.count, 0);
  assert.ok(on.count >= 2);
  assert.equal(await page.evaluate(() => localStorage['leuven.stamps']), '["Boekarest"]');
  await page.evaluate(() => window.resume());
  await page.setViewportSize({ width: 375, height: 760 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await page.keyboard.press('h');
  const pad = await page.locator('.street-pad').boundingBox();
  const finger = { id: 1, x: pad.x + pad.width / 2, y: pad.y + pad.height / 2 };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [finger] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...finger, x: finger.x + 36 }] });
  await page.waitForTimeout(600);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const moved = await position();
  assert.ok(Math.hypot(moved.x - start.x, moved.z - start.z) > 0.22);
  await shot('phone');
  await weather.selectOption('clear', { force: true });
  await page.waitForFunction(() => window.lb.U.uShower.value < 0.024);
  assert.equal(await page.evaluate(() => window.lb.U.uWetLampCount.value), 0);
});
