import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

import { stageView, parkView } from '../../../shared/stadspark.ts';
import { phrases } from '../../../web/src/game/parkPiano.ts';

const [origin = 'http://localhost:8787', output = '/tmp/leuven-stadspark'] = process.argv.slice(2);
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
    if (/invalid operation|shader error|unavailable|could not load pedestrian|webgl.*error/i.test(m.text()))
      issues.push(m.text());
  });
  page.on('response', (r) => {
    if (r.status() >= 400 && new URL(r.url()).pathname.startsWith('/game/')) issues.push(r.url());
  });
  await page.addInitScript(() => {
    window.notes = [];
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      window.notes.push({ freq: this.frequency.value, state: this.context.state });
      return start.apply(this, args);
    };
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', '"medium"');
  });
  const { x, z, yaw } = touch ? stageView : parkView;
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
    () =>
      window.scene?.getObjectByName('Sint-Donatuspark')?.visible &&
      window.scene.getObjectByName('District trees')?.count > 0 &&
      window.scene.getObjectByName('Stadspark · Vleugel')?.visible,
  );
  return page;
}
const button = (p, name) => p.getByRole('button', { name, exact: true });
const position = (p) => p.evaluate(() => window.lb.U.uTorch.value.toArray().slice(0, 3));
async function shot(p, name) {
  await p.waitForFunction(() => window.lb.e.city.pending === 0);
  await p.waitForTimeout(475);
  console.log(name, await position(p), await p.locator('.street-head').innerText());
  await p.screenshot({ path: join(output, name + '.jpg'), quality: 94 });
}

const duck = (p) => p.evaluate(() => window.scene.getObjectByName('Stadspark · Woerd').position.toArray());
const next = (p) => p.locator('.park-piano header span').filter({ hasText: 'Your turn · 0' }).waitFor();
async function pitches(p, notes) {
  const events = await p.evaluate(() => window.notes);
  for (const n of notes) {
    const freq = 261.625565 * 2 ** (n / 12);
    assert.ok(
      events.some((e) => Math.abs(e.freq - freq) < 0.001 && e.state === 'running'),
      'Missing piano note ' + n,
    );
  }
}
try {
  const p = await setup();
  await button(p, 'Music kiosk (E)').waitFor();
  await shot(p, 'tower');
  const counts = await p.evaluate(() => {
    const park = window.scene.getObjectByName('Sint-Donatuspark');
    return [
      park.children.filter((o) => /Woerd|Eend|Kuiken/.test(o.name)).length,
      park.children.filter((o) => /Parkbank/.test(o.name)).length,
      park.getObjectByName('Muziekkiosk').children.filter((o) => o.name.startsWith('Toets ')).length,
    ];
  });
  assert.deepEqual(counts, [6, 8, 13]);
  await p.keyboard.press('z');
  await button(p, 'Tower (Z)').waitFor();
  const bird = await duck(p);
  await p.keyboard.press('v');
  await shot(p, 'pond');
  await p.waitForFunction(([x, , z]) => {
    const v = window.scene.getObjectByName('Stadspark · Woerd').position;
    return Math.hypot(v.x - x, v.z - z) > 0.22;
  }, bird);
  await p.keyboard.press('e');
  await button(p, 'Play piano (E)').waitFor();
  await shot(p, 'kiosk');
  await p.keyboard.down('w');
  await p.waitForFunction(() => window.lb.U.uTorch.value.x < 75.73);
  await p.keyboard.up('w');
  assert.ok((await position(p))[1] > 46.45, 'Walk up to the keyboard');
  await shot(p, 'stage');
  await p.keyboard.down('s');
  await p.waitForFunction(() => window.lb.U.uTorch.value.x > 79.3);
  await p.keyboard.up('s');
  await p.keyboard.press('e');
  const status = p.locator('.park-piano header span');
  await status.waitFor();
  await shot(p, 'keyboard');
  const keyY = () => p.evaluate(() => window.scene.getObjectByName('Toets 0').position.y);
  const rest = await keyY();
  await p.keyboard.press('a');
  await p.waitForFunction((y) => window.scene.getObjectByName('Toets 0').position.y < y, rest);
  assert.match(await status.textContent(), /Free play · C/);
  await pitches(p, [0]);
  await button(p, 'Play echo game').click();
  await next(p);
  await pitches(p, [4, 7]);
  await p.keyboard.press('k');
  assert.match(await status.textContent(), /Try again/);
  await button(p, 'Replay').click();
  for (const phrase of phrases) {
    await next(p);
    for (const n of phrase) await p.keyboard.press('awsedftgyhujk'[n]);
  }
  assert.match(await status.textContent(), /All five melodies complete/);
  await shot(p, 'bravo');
  await p.keyboard.press('Escape');
  await button(p, 'Play piano (E)').waitFor();
  const before = await position(p);
  await p.keyboard.down('s');
  await p.waitForFunction((x) => window.lb.U.uTorch.value.x > x + 1, before[0]);
  await p.keyboard.up('s');
  await p.keyboard.press('m');
  await button(p, 'Play piano · Sint-Donatuspark').click();
  await p.waitForFunction((x) => Math.abs(window.lb.U.uTorch.value.x - x) < 0.25, stageView.x);
  console.log('Desktop', await p.evaluate(() => window.lb.e.diag()));
  await p.close();
  const touch = await setup(true);
  await button(touch, 'Play piano (E)').tap();
  await button(touch, 'Play C').tap();
  await shot(touch, 'touch');
  await touch.setViewportSize({ width: 844, height: 390 });
  await button(touch, 'Play F♯').tap();
  await pitches(touch, [0, 6]);
  await button(touch, 'Play echo game').tap();
  await shot(touch, 'landscape');
  await button(touch, 'Leave piano').tap();
  await button(touch, 'Play piano (E)').waitFor();
  await button(touch, 'Pond (Z)').tap();
  await button(touch, 'Tower (Z)').waitFor();
  await shot(touch, 'return');
  console.log('Touch', await touch.evaluate(() => window.lb.e.diag()));
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
}
