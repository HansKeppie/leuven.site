import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

import { churchArrival, churchLocal, churchViews } from '../../../shared/sintMichiel.ts';

const [origin = 'http://localhost:8787', output = '/tmp/leuven-sint-michiel'] = process.argv.slice(2);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const issues = [];
async function setup(touch = false) {
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1440, height: 890 },
    isMobile: touch,
    hasTouch: touch,
  });
  page.setDefaultTimeout(45000);
  page.on('pageerror', (e) => issues.push(e.message));
  page.on('console', (m) => {
    if (/invalid operation|shader error|unavailable|could not load pedestrian|webgl.*error/i.test(m.text())) {
      console.log(m.text().slice(0, 480));
      issues.push(m.text());
    }
  });
  page.on('response', (r) => {
    if (r.status() >= 400 && new URL(r.url()).pathname.startsWith('/game/')) issues.push(r.url());
  });
  await page.addInitScript(() => {
    window.tone = [];
    const create = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function (...args) {
      const o = create.apply(this, args);
      const start = o.start;
      o.start = function (...args) {
        if (o.type === 'custom') {
          const row = { hz: o.frequency.value, t: this.context.currentTime };
          window.tone.push(row);
          o.addEventListener('ended', () => (row.end = this.context.currentTime));
        }
        return start.apply(this, args);
      };
      return o;
    };
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', '"medium"');
  });
  const { x, z, yaw } = churchArrival;
  await page.goto(origin + '/?roam=' + [x, z, yaw].join(','), { waitUntil: 'domcontentloaded' });
  await page.locator('.street-head span').waitFor();
  await page.evaluate(() => {
    const post = window.lb.e.post;
    const render = post.render;
    post.render = function (scene, cam, ...args) {
      window.scene = scene;
      window.camera = cam;
      return render.call(this, scene, cam, ...args);
    };
  });
  await page.waitForFunction(
    () => window.scene?.getObjectByName('Sint-Michielskerk')?.getObjectByName('Zuil')?.count === 8,
  );
  return page;
}
const button = (p, name) => p.getByRole('button', { name, exact: true });
const position = (p) => p.evaluate(() => window.lb.U.uTorch.value.toArray().slice(0, 3));
async function shot(p, name) {
  await p.waitForTimeout(475);
  console.log(name, await position(p), await p.locator('.street-head').innerText());
  await p.screenshot({ path: join(output, name + '.jpg'), quality: 94 });
}

async function near(p, point) {
  await p.waitForFunction(({ x, z }) => {
    const loc = window.lb.U.uTorch.value;
    return Math.hypot(x - loc.x, z - loc.z) < 0.15;
  }, point);
}

async function key(p, k, label) {
  if (label) await button(p, label).waitFor();
  await p.keyboard.press(k);
  await p.waitForTimeout(170);
}

async function lit(p, n) {
  await p.waitForFunction((count) => document.querySelectorAll('.organ-console button.lit').length === count, n);
}
async function released(p, n) {
  await p.waitForFunction((total) => window.tone.length >= total && window.tone.every((t) => t.end), n);
  return p.evaluate(() => window.tone.map((t) => t.hz));
}
async function checkFit(p) {
  const clipped = await p.locator('.organ-console button').evaluateAll((nodes) =>
    nodes
      .filter((n) => {
        const b = n.getBoundingClientRect();
        return (
          b.x < 0 || b.y < 0 || b.bottom > innerHeight || b.right > innerWidth || n.scrollWidth > n.clientWidth + 1
        );
      })
      .map((n) => n.innerText),
  );
  assert.deepEqual(clipped, []);
}
try {
  const p = await setup();
  await near(p, churchArrival);
  await shot(p, 'face');
  await key(p, 'e', 'Enter church (E)');
  await near(p, churchViews[0]);
  assert.deepEqual(
    await p.evaluate(() => [
      window.camera.layers.mask,
      ...['Pijpwerk', 'Stoel'].map((name) => window.scene.getObjectByName('Vredeskerk')?.getObjectByName(name)?.count),
    ]),
    [64, 102, 294],
  );
  await shot(p, 'nave');
  await p.keyboard.down('w');
  await p.waitForFunction(({ x, z }) => {
    const v = window.lb.U.uTorch.value;
    return Math.hypot(v.x - x, v.z - z) > 2.4;
  }, churchViews[0]);
  await p.keyboard.up('w');
  const [x, , z] = await position(p);
  assert.ok(churchLocal({ x, z }).d < -10.8);
  for (const [index, name] of ['altar', 'vault', 'organ'].entries()) {
    const target = churchViews[index + 1];
    await key(p, 'f', target.title + ' (F)');
    await near(p, target);
    await shot(p, name);
  }
  await key(p, 'e', 'Play organ (E)');
  await shot(p, 'console');
  await checkFit(p);
  await button(p, 'Prelude').click();
  await p.waitForFunction(() => window.tone.length >= 3);
  await shot(p, 'prelude');
  await button(p, 'Stop').click();
  const prelude = await released(p, 3);
  assert.ok(Math.abs(prelude[0] - 130.813) < 0.001 && Math.abs(prelude[1] - 261.626) < 0.001);
  await p.evaluate(() => {
    window.tone = [];
  });
  await button(p, 'Principal 8′').click();
  assert.equal(await button(p, 'Principal 8′').getAttribute('aria-pressed'), 'true');
  await button(p, 'Bordun 16′').click();
  await button(p, 'Octave 4′').click();
  await button(p, 'Record').click();
  for (const k of 'adg') await p.keyboard.down(k);
  await lit(p, 3);
  await shot(p, 'chord');
  await p.keyboard.up('a');
  await lit(p, 2);
  await p.keyboard.up('g');
  await p.keyboard.up('d');
  await lit(p, 0);
  await button(p, 'Save').click();
  const frequencies = await released(p, 9);
  assert.equal(frequencies.length, 9);
  assert.ok(Math.abs(frequencies[2] - 523.251) < 0.001);
  const score = await p.evaluate(() => JSON.parse(localStorage.getItem('leuven.contius')));
  assert.deepEqual(
    score.map((n) => n.note),
    [0, 4, 7],
  );
  assert.equal(score[0].at, 0);
  assert.ok(score.every((n) => n.stops === 11 && n.duration > 390));
  await button(p, 'Leave organ').click();
  await button(p, 'Nave (F)').waitFor();
  await key(p, 'l');
  await key(p, 'l');
  await p.waitForFunction(() => window.lb.U.uLamps.value > 0.94);
  await shot(p, 'night');
  await key(p, 'f', 'Nave (F)');
  await shot(p, 'evening');
  await key(p, 'z', 'Exit church (Z)');
  await near(p, churchArrival);
  await button(p, 'Enter church (E)').waitFor();
  await shot(p, 'church-night');
  await p.keyboard.down('Shift');
  await p.keyboard.down('w');
  await button(p, 'Exit church (Z)').waitFor({ timeout: 15000 });
  await p.keyboard.up('w');
  await p.keyboard.down('s');
  await button(p, 'Enter church (E)').waitFor({ timeout: 15000 });
  await p.keyboard.up('s');
  await p.keyboard.up('Shift');
  const [outsideX, , outsideZ] = await position(p);
  assert.ok(churchLocal({ x: outsideX, z: outsideZ }).d > 1.8);
  await shot(p, 'steps');
  await p.goto(origin + '/?roam=0,0,0', { waitUntil: 'domcontentloaded' });
  await p.locator('.explore').click();
  await button(p, 'Play organ · Sint-Michielskerk').click();
  await button(p, 'Play mine').click();
  assert.deepEqual(await released(p, 9), frequencies);
  await p.keyboard.press('Escape');
  await button(p, 'Exit church (Z)').waitFor();
  await near(p, churchViews[3]);
  await p.locator('.explore').click();
  const panel = p.locator('.bus-planner');
  await panel.locator('summary').click();
  await panel.getByLabel('Line and direction').selectOption({ index: 2 });
  await panel.getByLabel('Boarding stop').selectOption({ label: 'Rector De Somerplein perron C' });
  await panel.getByRole('button', { name: 'Board at this stop' }).click();
  await button(p, 'Outside view').waitFor();
  await p.keyboard.press('z');
  await key(p, 'f', 'Walk to Sint-Michielskerk (F)');
  await shot(p, 'bus-stop');
  const [stopX, , stopZ] = await position(p);
  assert.ok(Math.hypot(stopX - churchArrival.x, stopZ - churchArrival.z) < 21);
  await p.close();

  const m = await setup(true);
  await shot(m, 'portrait');
  await button(m, 'Play organ (Z)').tap();
  await button(m, 'Play C').waitFor();
  await checkFit(m);
  await shot(m, 'portrait-organ');
  const cdp = await m.context().newCDPSession(m);
  const touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const chord = await Promise.all(
    ['C', 'G'].map(async (name, id) => {
      const b = await button(m, 'Play ' + name).boundingBox();
      return { id: id + 1, x: b.x + b.width * 0.5, y: b.y + b.height * 0.84 };
    }),
  );
  await touch('touchStart', chord);
  await lit(m, 2);
  await shot(m, 'touch-chord');
  await touch('touchEnd', []);
  await lit(m, 0);
  assert.equal((await released(m, 2)).length, 2);
  await m.setViewportSize({ width: 320, height: 568 });
  await shot(m, 'narrow');
  await checkFit(m);
  await m.setViewportSize({ width: 844, height: 390 });
  await shot(m, 'wide');
  await checkFit(m);
  await button(m, 'Octave 4').tap();
  await button(m, 'Play C').tap();
  const pitches = await released(m, 3);
  assert.ok(Math.abs(pitches[2] - 523.251) < 0.001);
  await button(m, 'Leave organ').tap();
  await button(m, 'Exit church (Z)').tap();
  await near(m, churchArrival);
  await m.close();
  assert.deepEqual(issues, []);
  console.log('Sint-Michielskerk · nave, views, night, stops, recording, replay and multitouch passed');
} finally {
  await browser.close();
}
