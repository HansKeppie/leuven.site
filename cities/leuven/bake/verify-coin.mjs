import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { besideGuitar } from '../../../shared/groteMarkt.ts';

const [origin = 'http://localhost:8787', out = '/tmp/leuven-coin'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const errors = [];
const landing = besideGuitar(-0.28, 0.96);

async function visit(browser, touch) {
  const viewport = touch ? { width: 390, height: 844 } : { width: 1280, height: 800 };
  const page = await browser.newPage({ viewport, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' });
  page.setDefaultTimeout(25000);
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (m) => {
    if (/shader error|webgl.*invalid|unavailable/i.test(m.text())) errors.push(m.text());
  });
  const mode = touch ? 'touch' : 'keyboard';
  const shot = (name) => page.screenshot({ path: join(out, mode + '-' + name + '.jpg'), quality: 95 });
  const press = async (loc) => (touch ? loc.tap() : loc.click());
  const button = (name) => page.getByRole('button', { name, exact: true });
  const offer = button(touch ? 'Gooi een muntje (E)' : 'Toss a coin (E)');
  async function visitGuitar() {
    await press(page.locator('.explore'));
    await page.locator('.guide-search input').fill(touch ? 'gitaar' : 'guitar');
    await press(button(touch ? 'Straatmuzikant · Grote Markt' : 'Street guitarist · Grote Markt'));
    await offer.waitFor();
  }
  await page.addInitScript((touch) => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.walkTips.v1', 'seen');
    localStorage.setItem('lb.quality', touch ? '"mini"' : '"high"');
    if (touch) localStorage.setItem('leuven.language.v1', 'nl');
    // Count just the low partial of each clink, without replacing the graph.
    const play = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      if (this.frequency.value === 2153 && window.traceCoin)
        window.traceCoin.sounds.push(window.traceCoin.frames.length);
      return play.apply(this, args);
    };
  }, touch);
  try {
    await page.goto(origin + '/?roam=95,73,2.22&light=' + (touch ? 'dusk' : 'day'), { waitUntil: 'domcontentloaded' });
    await page.locator('.explore:enabled').waitFor();
    assert.ok(await offer.isHidden(), 'no prompt across the square');
    await visitGuitar();
    await page.waitForFunction(() => window.lb.e.city.pending === 0);
    // Observe real, rendered frames. Avoid a wall-clock delay to the release
    // because the simulation limits its timestep on slower GPUs.
    await page.evaluate(() => {
      const post = window.lb.e.post, draw = post.render;
      post.render = function (scene, cam, ...args) {
        const rendered = draw.call(this, scene, cam, ...args);
        window.scene = scene;
        window.camera = cam;
        const trace = window.traceCoin;
        const coin = trace && scene.getObjectByName('Thrown coin');
        if (coin?.visible) {
          const p = coin.getWorldPosition(cam.position.clone());
          const projected = p.clone().project(cam);
          const sleeve = scene.getObjectByName('Toss Hands');
          const wrist = sleeve?.skeleton.bones.find((bone) => bone.name === 'handR');
          const frame = {
            x: p.x, y: p.y, z: p.z, edge: Math.max(Math.abs(projected.x), Math.abs(projected.y)),
            sleeve: !!sleeve?.visible, hand: wrist?.getWorldPosition(cam.position.clone()).y,
          };
          trace.frames.push(frame);
          const height = p.y - scene.getObjectByName('Guitar case').position.y;
          if (!trace.air && height > 1.4)
            trace.air = window.lb.e.r.domElement.toDataURL('image/jpeg', 0.95);
          if (trace.air && !trace.drop && height < 1)
            trace.drop = window.lb.e.r.domElement.toDataURL('image/jpeg', 0.95);
        }
        return rendered;
      };
    });
    await page.waitForFunction(() => window.scene?.getObjectByName('Guitar case')?.visible);
    await shot('arrival');
    if (!touch) {
      await page.keyboard.press('b');
      await offer.waitFor({ state: 'hidden' });
      await page.keyboard.press('b');
      await offer.waitFor();
    }
    for (const camera of ['first', 'third']) {
      const muted = camera === 'third';
      if (muted) {
        if (touch) await press(button('Volgcamera'));
        else await page.keyboard.press('v');
        await press(page.locator('.roam-options > summary'));
        await press(page.locator('.street-audio > summary'));
        if (touch) await press(page.getByLabel('Alles dempen'));
        else await page.getByLabel('Effects volume').press('Home');
        await press(page.locator('.roam-options > summary'));
      }
      await page.evaluate(() => { window.traceCoin = { sounds: [], frames: [] }; });
      if (touch) await offer.tap();
      else await page.keyboard.press('e');
      await offer.waitFor({ state: 'hidden' });
      if (!touch) await page.keyboard.press('e'); // no overlapping tosses
      await page.waitForFunction(() => window.traceCoin.frames.length >= 8);
      await offer.waitFor();
      const { frames, sounds, air, drop } = await page.evaluate(() => {
        const result = window.traceCoin;
        delete window.traceCoin;
        return result;
      });
      const last = frames.at(-1), peak = Math.max(...frames.map((p) => p.y));
      const height = peak - last.y;
      const miss = Math.hypot(last.x - landing.x, last.z - landing.z);
      const hands = frames.map((p) => p.hand).filter(Number.isFinite);
      const swing = Math.max(...hands) - Math.min(...hands);
      console.log(mode, camera, { frames: frames.length, height, miss, swing, sounds });
      for (const [phase, image] of [['', air], ['-drop', drop]])
        await writeFile(join(out, mode + '-' + camera + phase + '.jpg'), Buffer.from(image.split(',')[1], 'base64'));
      assert.ok(swing > 0.38, 'right hand swings up through the release');
      assert.ok(height > 1.18 && miss < 0.35, 'coin arcs into the guitar case');
      assert.ok(frames.some((p) => p.y > peak - 0.03 && p.edge < 1), 'arc in frame');
      assert.equal(frames.some((p) => p.sleeve), camera === 'first');
      assert.equal(last.sleeve, false, 'first-person sleeve retracts');
      if (muted) assert.deepEqual(sounds, []);
      else {
        assert.ok(sounds.length >= 1 && sounds.length <= 2);
        for (const index of sounds)
          assert.ok(Math.abs(frames[index].y - last.y) < 0.14, 'play the clink at a bounce');
      }
      await shot(camera + '-landed');
    }
    if (!touch) {
      await page.keyboard.down('s');
      await offer.waitFor({ state: 'hidden' });
      await page.keyboard.up('s');
      await visitGuitar();
      await page.keyboard.down('w');
      await page.waitForFunction(({ x, z }) => {
        const p = window.camera.position;
        return Math.hypot(p.x - x, p.z - z) < 0.55;
      }, landing);
      await page.keyboard.up('w');
      await offer.waitFor();
      await page.keyboard.press('e');
      await offer.waitFor({ state: 'hidden' });
      await offer.waitFor();
      assert.ok(await page.evaluate(() => {
        const coin = window.scene.getObjectByName('Thrown coin');
        return Math.abs(coin.position.clone().project(window.camera).y) < 1;
      }), 'landing visible when standing at the case');
    }
  } catch (error) {
    await shot('problem');
    console.log(errors, (await page.locator('body').innerText()).slice(0, 620));
    throw error;
  } finally {
    await page.close();
  }
}

const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
try {
  await visit(browser, false);
  await visit(browser, true);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
