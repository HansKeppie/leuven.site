import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [origin = 'http://127.0.0.1:8787', out = 'shots/table-memory'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 1200, height: 800 }, hasTouch: true });
page.setDefaultTimeout(45000);
const errors = [];
page.on('pageerror', e => errors.push(e.message));
const button = name => page.getByRole('button', { name, exact: true });
const panel = page.locator('.table-memory[open]');
const shot = name => page.screenshot({ path: join(out, name + '.jpg'), quality: 90 });

async function open(dutch) {
  await button(dutch ? 'Verken' : 'Explore').click();
  await page.getByRole('searchbox').fill('filosofia');
  await button(dutch ? 'Wat is er weg?' : 'What went missing?').click();
  await panel.waitFor();
}

async function play(dutch) {
  const name = dutch ? 'phone' : 'desktop';
  const labels = dutch ? ['Bord', 'Fles', 'Glas'] : ['Plate', 'Bottle', 'Glass'];
  const press = async text => dutch ? button(text).tap() : button(text).click();
  await open(dutch);
  await shot(name + '-intro');
  await press(dutch ? 'Zonder tijdslimiet' : '5 seconds');
  const seen = new Set();
  for (let i = 0; i < 3; i++) {
    await panel.locator('canvas').first().waitFor();
    await shot(name + '-table-' + i);
    if (!i && dutch) await page.waitForTimeout(5400);
    if (i || dutch) await press(dutch ? 'Klaar' : 'Ready');
    await panel.locator('canvas').last().waitFor();
    await shot(name + '-missing-' + i);
    // Solve from the two actual renderings. The left plate, centre bottle
    // and right glass occupy distinct horizontal strips at this focal length.
    const delta = await panel.locator('canvas').evaluateAll(canvases => {
      const [a,b] = canvases.map(c => c.getContext('2d').getImageData(0,0,900,450).data);
      let count = 0, sum = 0;
      for (let j = 0; j < a.length; j += 4) {
        const d = Math.abs(a[j]-b[j]) + Math.abs(a[j+1]-b[j+1]) + Math.abs(a[j+2]-b[j+2]);
        if (d > 63) { count++; sum += (j/4) % 900; }
      }
      return { x: sum / count, count };
    });
    console.log(name, i, delta);
    assert.ok(delta.count > 240);
    const answer = delta.x < 370 ? 0 : delta.x > 520 ? 2 : 1;
    seen.add(answer);
    const choose = j => dutch ? press(labels[j]) : page.keyboard.press(String(j+1));
    if (i === 0) {
      await choose((answer+1)%3);
      await panel.getByText(dutch ? 'Probeer opnieuw' : 'Try again', { exact: true }).waitFor({ timeout: 5000 });
    }
    await choose(answer);
    await panel.getByText('✓ ' + labels[answer]).waitFor({ timeout: 5000 });
    if (i < 2) await press(dutch ? 'Volgende tafel' : 'Next table');
  }
  assert.equal(seen.size, 3);
  await shot(name + '-complete');
  if (dutch) {
    await press('Opnieuw spelen');
    await press('5 seconden');
    await panel.locator('canvas').first().waitFor();
    await press('Sluiten');
  } else await press('Back to street');
  await panel.waitFor({ state: 'hidden' });
  const position = () => page.evaluate(() => {
    const { x, z } = window.lb.U.uTorch.value;
    return { x, z };
  });
  const start = await position();
  await page.keyboard.down('s');
  await page.waitForTimeout(540);
  await page.keyboard.up('s');
  const end = await position();
  assert.ok(Math.hypot(start.x-end.x, start.z-end.z) > .3);
  await shot(name + '-street');
}
// Interrupt a real portrait capture, retry it, and cancel between stills.
// Inspect the camera attached to the street during each render pass.
async function interruptCloseUp() {
  await open(true);
  await page.evaluate(() => {
    const post = window.lb.e.post;
    const render = post.render;
    const copy = CanvasRenderingContext2D.prototype.drawImage;
    const state = window.checkStill = { frames: [], copies: 0 };
    post.render = function (scene, camera, ...args) {
      const street = scene.children.find(child => child.isPerspectiveCamera);
      if (camera !== street) {
        const snapshot = () => [street.aspect, street.fov, ...street.position.toArray(),
          ...street.quaternion.toArray(), ...street.projectionMatrix.elements];
        const before = snapshot();
        const result = render.call(this, scene, camera, ...args);
        state.frames.push({ before, after: snapshot(), lens: camera.fov });
        return result;
      }
      return render.call(this, scene, camera, ...args);
    };
    CanvasRenderingContext2D.prototype.drawImage = function (...args) {
      const panel = this.canvas.closest('.table-memory');
      if (panel && ++state.copies === 1) throw Error('Simulate lost canvas');
      const result = copy.apply(this, args);
      if (panel && state.copies === 2) panel.close();
      return result;
    };
    state.release = () => {
      CanvasRenderingContext2D.prototype.drawImage = copy;
      post.render = render;
    };
  });
  await button('Zonder tijdslimiet').tap();
  await button('Opnieuw proberen').tap();
  await panel.waitFor({ state: 'hidden' });
  await page.waitForTimeout(300);
  const frames = await page.evaluate(() => {
    window.checkStill.release();
    return window.checkStill.frames;
  });
  assert.equal(frames.length, 2);
  for (const { before, after, lens } of frames) {
    assert.deepEqual(after, before);
    assert.notEqual(lens, before[1]);
  }
  await open(true);
  await button('Zonder tijdslimiet').tap();
  await panel.locator('canvas').first().waitFor();
  await button('Sluiten').tap();
  console.log('Reopened after interrupted portrait capture', frames.map(f => [f.before[1], f.lens]));
}

try {
  if (new URL(origin).protocol === 'https:') {
    await page.route('**/*', route => {
      const req = route.request(), url = new URL(req.url());
      if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
      return route.continue();
    });
    await page.context().routeWebSocket('**/*', socket => socket.close());
  }
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
    localStorage.setItem('leuven.shopfronts.v1', '["acco"]');
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', window.name === 'small' ? '"mini"' : '"medium"');
  });
  await page.goto(origin + '/?roam=95,73,2.22', { waitUntil: 'domcontentloaded' });
  await play(false);
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  await page.setViewportSize({ width: 375, height: 760 });
  await page.evaluate(() => { window.name = 'small'; });
  await page.goto(origin + '/?roam=172.95,544.84,-2.5952', { waitUntil: 'domcontentloaded' });
  const settings = page.locator('.roam-options > summary');
  await settings.tap();
  await page.getByLabel('Language / Taal').selectOption('nl');
  await settings.tap();
  await play(true);
  if (process.argv.includes('--close-up')) await interruptCloseUp();
  assert.equal(await page.evaluate(() => window.lb.e.tier), 'mini');
  assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.shopfronts.v1']]),
    ['["Boekarest"]', '["acco"]']);
  assert.deepEqual(errors, []);
  console.log('Both timers, each missing item, retry, replay, keyboard, touch and saved progress passed');
} catch (error) {
  await shot('error');
  console.error(errors);
  throw error;
} finally {
  await browser.close();
}
