import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { AnimationMixer } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { audience, besideGuitar } from '../../../shared/groteMarkt.ts';
import { streetWalk } from './streetWalk.mjs';

const [origin = 'http://localhost:8787', out = '/tmp/leuven-guitar'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const at = besideGuitar;
const errors = [];

// Compare the live hand bones to the exported pose on the audio clock.
// The browser will have spent a few ms updating the street since the pose.
const file = await readFile(new URL('../static/game/Straatmuzikant.glb', import.meta.url));
const { scene, animations } = await new GLTFLoader().parseAsync(Uint8Array.from(file).buffer, '');
const mixer = new AnimationMixer(scene);
mixer.clipAction(animations[0]).play();
async function checkPose(page, silent = false) {
  const samples = await page.evaluate(() => window.playing.splice(0));
  const span = (values) => Math.max(...values) - Math.min(...values);
  assert.ok(samples.length > 4);
  const stroke = span(samples.map((s) => s.pick[2]));
  assert.ok(stroke > 0.018, 'Picking wrist should rise and fall');
  if (silent) return;
  const errors = samples
    .map(({ time, pick, fret }) => {
      mixer.setTime(time);
      return Math.max(
        ...['Pick', 'Fret'].map((name, i) => {
          const expected = scene.getObjectByName(name).position;
          return expected.distanceTo(expected.clone().fromArray(i ? fret : pick));
        }),
      );
    })
    .sort((a, b) => a - b);
  const median = errors[Math.floor(errors.length / 2)];
  console.log('Samples, picking range and median hand error in metres', samples.length, stroke, median);
  assert.ok(median < 0.006, 'playing should follow the music');
}

async function visit(browser, mobile) {
  const viewport = mobile ? { width: 390, height: 844 } : { width: 1536, height: 960 };
  const page = await browser.newPage({ viewport, hasTouch: mobile, isMobile: mobile, serviceWorkers: 'block' });
  page.setDefaultTimeout(50000);
  const responses = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (/shader error|webgl.*invalid|unavailable/i.test(m.text())) errors.push(m.text());
  });
  page.on('response', (r) => {
    if (/\/(Straatmuzikant\.glb|GitaarKoffer\.glb|GroteMarkt\.mp3)(\?|$)/.test(r.url()))
      responses.push([r.status(), r.url()]);
  });
  await page.addInitScript((small) => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.walkTips.v1', 'seen');
    localStorage.setItem('lb.quality', small ? '"mini"' : '"high"');
    if (small) localStorage.setItem('leuven.language.v1', 'nl');
    // Observe the actual audio graph. The probe samples a side branch of
    // the panner, leaving the game's normal volume and output intact.
    const dest = new WeakMap(),
      connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (node, ...args) {
      dest.set(this, node);
      return connect.call(this, node, ...args);
    };
    window.songs = [];
    const play = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.loop && Math.abs(this.buffer?.duration - 72) < 0.1) {
        const gain = dest.get(this),
          pan = dest.get(gain),
          bus = dest.get(pan);
        const probe = this.context.createAnalyser();
        pan.connect(probe);
        const part = {
          gain,
          pan,
          bus,
          probe,
          start: (args[0] || this.context.currentTime) - (args[1] || 0),
          duration: this.buffer.duration,
          ended: false,
        };
        window.songs.push(part);
        this.addEventListener('ended', () => {
          part.ended = true;
          probe.disconnect();
        });
      }
      return play.apply(this, args);
    };
  }, mobile);
  const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 96 });
  const press = async (loc) => (mobile ? loc.tap() : loc.click());
  async function find(term, label) {
    await press(page.locator('.explore'));
    await page.locator('.guide-search input').fill(term);
    await press(page.getByRole('button', { name: label, exact: true }));
  }
  const guitarist = mobile ? 'Straatmuzikant · Grote Markt' : 'Street guitarist · Grote Markt';
  try {
    await page.goto(origin + '/?roam=95,73,2.22&light=' + (mobile ? 'dusk' : 'day'), { waitUntil: 'domcontentloaded' });
    await page.locator('.explore:enabled').waitFor();
    await page.evaluate(() => {
      const post = window.lb.e.post,
        draw = post.render;
      window.playing = [];
      post.render = function (scene, cam, ...args) {
        const rig = scene.getObjectByName('Musician');
        const track = window.songs.at(-1);
        if (rig?.visible && track && window.playing.length < 5000) {
          window.playing.push({
            time: track.probe.context.currentTime - track.start,
            pick: rig.getObjectByName('Pick').position.toArray(),
            fret: rig.getObjectByName('Fret').position.toArray(),
          });
        }
        window.scene = scene;
        window.cam = cam;
        return draw.call(this, scene, cam, ...args);
      };
    });
    await page.waitForFunction(() => window.scene?.getObjectByName('Musician')?.visible);
    assert.ok(!responses.some(([, url]) => url.includes('.mp3')), 'song should not load outside earshot');
    await find(mobile ? 'gitaar' : 'Ridouani', guitarist);
    await page.waitForFunction(
      () =>
        window.songs.length && window.scene?.getObjectByName('Guitar case')?.visible && window.lb.e.city.pending === 0,
    );
    await page.waitForFunction(() => {
      const { probe } = window.songs.at(-1),
        samples = new Float32Array(probe.fftSize);
      probe.getFloatTimeDomainData(samples);
      return window.songs.at(-1).gain.gain.value > 0.9 && samples.some((v) => Math.abs(v) > 0.012);
    });
    const check = await page.evaluate(() => {
      const { pan, gain, bus, duration } = window.songs.at(-1);
      const project = (name) => {
        const mesh = window.scene.getObjectByName(name);
        // A rectangular box extends into empty space at the narrow end
        // of the open lid. Project the actual posed vertices of each mesh.
        const p = mesh.position.clone();
        let edge = 0;
        for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
          mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld).project(window.cam);
          edge = Math.max(edge, Math.abs(p.x), Math.abs(p.y));
        }
        return edge;
      };
      return {
        duration,
        level: gain.gain.value,
        bus: bus.gain.value,
        source: [pan.positionX.value, pan.positionZ.value],
        player: [window.cam.position.x, window.cam.position.z],
        framing: ['Portret', 'Schildersezel', 'Gitaar', 'Guitar case'].map(project),
      };
    });
    console.log(mobile ? 'Touch' : 'Desktop', check);
    const spot = audience(viewport.width / viewport.height);
    assert.ok(Math.hypot(check.player[0] - spot.x, check.player[1] - spot.z) < 0.06);
    const hole = at(-0.125, 0.324);
    assert.ok(Math.hypot(check.source[0] - hole.x, check.source[1] - hole.z) < 0.005);
    assert.ok(check.framing.every((n) => n < 1));
    assert.ok(check.level > 0.5 && check.bus > 0.19);
    await shot(mobile ? 'touch' : 'arrival');
    await page.keyboard.press('h');
    await page.waitForTimeout(500);
    await shot(mobile ? 'dusk' : 'day');
    await page.keyboard.press('h');
    if (process.env.FULL_SONG) {
      await page.waitForFunction(
        () => {
          const { probe, start, duration, ended } = window.songs[0];
          if (ended || probe.context.currentTime < start + duration + 0.1) return false;
          const samples = new Float32Array(probe.fftSize);
          probe.getFloatTimeDomainData(samples);
          return samples.some((v) => Math.abs(v) > 0.012);
        },
        undefined,
        { timeout: 95000 },
      );
      assert.equal(await page.evaluate(() => window.songs.length), 1);
      console.log('Same source audible after the full repeat');
    }
    await page.waitForTimeout(1200);
    await checkPose(page);
    if (!mobile) {
      const options = page.locator('.roam-options > summary');
      await options.click();
      await page.locator('.street-audio > summary').click();
      const mute = page.getByLabel('Mute all');
      await mute.check();
      await page.waitForFunction(() => window.songs.at(-1).ended);
      await page.evaluate(() => {
        window.playing.length = 0;
      });
      await page.waitForTimeout(1100);
      await checkPose(page, true);
      await mute.uncheck();
      await page.waitForFunction(() => window.songs.length === 2);
      await options.click();
      await page.evaluate(() => {
        window.playing.length = 0;
      });
      await page.waitForTimeout(1200);
      await checkPose(page);
      await find('Grote Markt', 'Grote Markt');
      await page.waitForFunction(() => window.songs.at(-1).ended);
      await find('burgemeester', guitarist);
      await page.waitForFunction(() => window.songs.length === 3);
      console.log('Muted, unmuted, left earshot and returned.');
    }
    console.log(responses);
    assert.deepEqual(
      responses.map(([status]) => status),
      [200, 200, 200],
    );
  } catch (e) {
    await shot('problem');
    console.log(errors, responses, (await page.locator('body').innerText()).slice(0, 800));
    throw e;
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

if (!process.env.GUIDE_ONLY)
  await streetWalk('guitar', async ({ page, arrive, walk, look, overhead }) => {
    await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
    const view = audience(1.6);
    await arrive(view, at(-0.425, 0), () => window.scene.getObjectByName('Musician')?.visible);
    await walk(at(0, 1.08));
    await look('portrait', at(0, 0.14), -0.41);
    await look('hands', at(0, 0.36), -0.81);
    await walk(at(-1.54, 1.1));
    await look('easel', at(-0.96, 0.21), -0.69);
    await walk(at(-2.31, 0.1));
    await walk(at(-1.97, -1.36));
    await look('back', at(0, 0.05), -0.31);
    await walk(at(1.52, -1.44));
    await walk(at(1.7, 0.76));
    await look('across', at(0, 0.1), -0.42);
    await walk(at(0.13, 2.1));
    await look('song', at(-0.42, 0), -0.395);
    await overhead(at(0, 0), await page.evaluate(() => window.cam.position.y + 2.2));
  });
