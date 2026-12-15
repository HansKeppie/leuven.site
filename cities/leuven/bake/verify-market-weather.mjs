import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { boarding, wheel } from '../../../shared/kerstmarkt.ts';

const [origin = 'http://127.0.0.1:8787', out = 'shots/market-weather'] = process.argv.slice(2);
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(origin).hostname));
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 900, height: 580 } });
page.setDefaultTimeout(45000);
const issues = [];
page.on('pageerror', e => issues.push(e.message));
page.on('console', m => { if (/shader error|invalid operation|webgl.*error/i.test(m.text())) issues.push(m.text()); });
const button = name => page.getByRole('button', { name, exact: typeof name === 'string' });
const lighting = page.getByLabel('Street lighting');
const weather = page.getByLabel('Weather', { exact: true });
const options = page.locator('.roam-options > summary');
const localRain = { cloud: 0.74, wx: 'rain', precipMmH: 1 };

async function report(value) {
  // Feed an observation to the local server connection through its normal
  // delta event. No external weather adapter or live city is needed.
  await page.evaluate(value => {
    const now = Date.now();
    const env = [{ key: 'weather', value, t: now }];
    const health = [{ id: 'weather-now', state: 'ok' }];
    window.stream.dispatchEvent(new MessageEvent('d', { data: JSON.stringify({ now, env, health }) }));
  }, value);
}

async function scene(name, open, cloud, amount) {
  await page.waitForFunction(({ open, cloud, amount }) => {
    const { uShower, uCloud } = window.lb.U;
    const world = window.marketScene;
    return world && !!world.getObjectByName('Leuvense Kerstmarkt') === open &&
      uCloud.value === cloud && Math.abs(uShower.value - amount) < 0.009;
  }, { open, cloud, amount });
  const result = await page.evaluate(() => {
    const { U } = window.lb, world = window.marketScene;
    const named = n => world.getObjectByName(n);
    const rain = named('Street rain');
    return {
      lighting: { hour: U.uHour.value, night: U.uNight.value, lamps: U.uLamps.value, sun: U.uSunDir.value.toArray() },
      objects: ['Kraam', 'Spar', 'Reuzenrad', 'Winterwandeling', 'Kerstmarktbezoeker'].filter(named),
      bulbs: named('Leuvense Kerstmarkt')?.children.find(o => o.isPoints)?.geometry.attributes.position.count ?? 0,
      gondolas: world.getObjectsByProperty('name', 'Gondel').length,
      y: U.uTorch.value.y,
      cloud: U.uCloud.value,
      rain: rain.visible ? rain.geometry.instanceCount : 0,
    };
  });
  assert.equal(result.gondolas, open ? wheel.seats : 0);
  assert.equal(result.objects.length, open ? 5 : 0, JSON.stringify(result));
  assert.ok(open ? result.bulbs > 10000 : result.bulbs === 0);
  assert.equal(new URL(page.url()).searchParams.has('kerstmarkt'), open);
  assert.equal(await page.locator('.street-weather').textContent(), '');
  assert.ok(Math.abs(result.rain - amount * 14000) < 140);
  if (open) assert.equal(result.lighting.night, 1);
  console.log(name, result);
  await page.screenshot({ path: join(out, name + '.jpg'), quality: 90 });
  return result;
}

async function visit(mode, light, cloud, amount) {
  if (mode === 'live') await report(localRain);
  await options.click();
  await lighting.selectOption(light);
  await weather.selectOption(mode);
  await options.click();
  const before = await scene(mode + '-square', false, cloud, amount);
  assert.equal(before.lighting.night, 0);
  await button('Explore').click();
  await button('Leuvense Kerstmarkt · Ferris wheel').click();
  await button(/To Ferris wheel/).click();
  await button(/Ride Ferris wheel/).click();
  await button(/Step off/).waitFor();
  await page.waitForFunction(y => window.lb.U.uTorch.value.y > y + 3, before.y);
  assert.equal(await lighting.inputValue(), 'night');
  assert.equal(await weather.inputValue(), mode);
  await scene(mode + '-ride', true, cloud, amount);
  if (mode === 'live') {
    // A passing cloud clears while the player is still on the wheel.
    await report({ cloud: 0.24, wx: 'clear', precipMmH: 0 });
    await scene('live-break', true, 0.24, 0);
    await report(localRain);
  } else {
    await button(/Step off/).click();
    await button(/Ride Ferris wheel/).waitFor();
    await scene('rain-platform', true, cloud, amount);
  }
  await button('Explore').click();
  await button('Close Kerstmarkt').click();
  await button(/Visit Kerstmarkt/).waitFor();
  await page.waitForFunction(({ x, z }) => {
    const p = window.lb.U.uTorch.value;
    return Math.hypot(p.x - x, p.z - z) < 0.25;
  }, boarding);
  const after = await scene(mode + '-restored', false, cloud, amount);
  assert.equal(await lighting.inputValue(), light);
  assert.equal(await weather.inputValue(), mode);
  assert.deepEqual(after.lighting, before.lighting);
  assert.ok(Math.abs(after.y - before.y) < 2);
  assert.equal(await button(/Step off|Ride Ferris wheel/).count(), 0);
}

try {
  await page.clock.setFixedTime(new Date('2026-12-10T12:15:00Z'));
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    window.EventSource = class extends EventSource {
      constructor(url, options) {
        super(url, options);
        if (url === '/api/stream') window.stream = this;
      }
    };
  });
  await page.goto(origin + '/?roam=401,104,-2.46', { waitUntil: 'domcontentloaded' });
  await button(/Visit Kerstmarkt/).waitFor();
  await page.waitForFunction(() => window.lb.live.connected && window.stream);
  await page.evaluate(() => {
    const post = window.lb.e.post, render = post.render;
    post.render = function (scene, ...args) {
      window.marketScene = scene;
      return render.call(this, scene, ...args);
    };
  });
  await visit('rain', 'dusk', 0.86, 1);
  await visit('live', 'live', localRain.cloud, 0.63);
  assert.deepEqual(issues, []);
} catch (error) {
  console.error(issues, await page.locator('.street-ui').innerText({ timeout: 500 }).catch(() => null));
  await page.screenshot({ path: join(out, 'failure.jpg') }).catch(() => {});
  throw error;
} finally {
  await browser.close();
}
