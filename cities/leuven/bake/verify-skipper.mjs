import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { film } from './motionFilm.mjs';
import { north, quay, canalAngle } from '../../../shared/vaartkom.ts';
import { school } from '../../../web/src/game/lesson.ts';

const [base = 'http://localhost:8787', out = '/tmp/leuven-skipper', requested = '.*'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
async function run(label, touch, low, cancel) {
  const page = await browser.newPage({ viewport: { width: 666, height: 542 }, hasTouch: touch, isMobile: touch });
  page.setDefaultTimeout(28000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (/shader error|webgl.*invalid|unavailable/i.test(m.text())) errors.push(m.text());
  });
  await page.addInitScript((low) => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"mini"');
    if (low) {
      const raf = requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (cb) => {
        const start = performance.now();
        const tick = (now) => (now - start < 59 ? raf(tick) : cb(now));
        return raf(tick);
      };
    }
  }, low);
  const drop = quay(114, north(114) - 4.21);
  await page.goto(base + '/?roam=' + [drop.x, drop.z, Math.PI - canalAngle], { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.street-head span:text("Free roam")');
  const save = await film(page, { height: 1.04, rise: 1.58, distance: 5.6, fov: 57 });
  await page.evaluate(() => {
    const f = window.film;
    f.rows = [];
    f.subject = (scene) => {
      const ship = scene.getObjectByName('Vaarschool');
      const wheel = ship?.getObjectByName('Lesroer');
      const skipper = scene.getObjectByName('Vaartkom skipper');
      const player = scene.getObjectByName('Local player');
      if (!wheel || !skipper?.getObjectByName('ikfootL') || !player?.getObjectByName('bag')) return;
      f.ship ??= ship;
      f.skipper ??= skipper;
      const v = ship.position.clone();
      const local = (o, frame = ship) => frame.worldToLocal(o.getWorldPosition(v)).toArray();
      const parts = (o) => [
        local(o),
        ...['ikhandL', 'ikhandR', 'ikfootL', 'ikfootR', 'head', 'torso'].map((k) => local(o.getObjectByName(k))),
        ...['ikhandL', 'ikhandR'].map((k) => local(o.getObjectByName(k), wheel)),
      ];
      const row = {
        time: performance.now() / 1000,
        state: document.querySelector('.street-head span').textContent,
        u: ship.position.x,
        d: ship.position.z,
        heading: -Math.PI / 2 - ship.rotation.y,
        roll: ship.rotation.z,
        turn: wheel.quaternion.z,
        present:
          ship === f.ship &&
          skipper === f.skipper &&
          player.visible &&
          skipper.visible &&
          ship.visible &&
          player.getObjectByName('bag').visible,
        skipper: parts(skipper),
        player: parts(player),
      };
      f.rows.push(row);
      const frame = (f.frame ??= ship.clone(false));
      frame.parent = ship.parent;
      const a = player.getWorldPosition(v),
        b = skipper.getWorldPosition(v.clone());
      const gap = a.distanceTo(b);
      f.distance = 2.98 + gap * 1.03;
      frame.position.copy(ship.parent.worldToLocal(a.lerp(b, 0.5)));
      frame.quaternion.copy(ship.quaternion);
      frame.updateMatrixWorld(true);
      return frame;
    };
  });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const action = (name) => (touch ? button(name + ' (E)').tap() : page.keyboard.press('e'));
  const wait = (name) => button(name + ' (E)').waitFor();
  const pad = await page.locator('.street-pad').boundingBox();
  const cdp = touch && (await page.context().newCDPSession(page));
  const finger = (type, x = 0, y = 0) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x: pad.x + pad.width / 2 + x, y: pad.y + pad.height / 2 + y }],
    });
  async function move(forward, turn = 0) {
    if (touch) {
      await finger('touchStart');
      await finger('touchMove', turn * 33, -forward * 29);
    } else {
      if (turn) await page.keyboard.down(turn > 0 ? 'd' : 'a');
      await page.keyboard.down(forward > 0 ? 'w' : 's');
    }
  }
  async function release() {
    if (touch) await finger('touchEnd');
    else for (const key of ['w', 's', 'a', 'd']) await page.keyboard.up(key);
  }
  let samples;
  try {
    await page.waitForFunction(() => window.film.rows.length > 8);
    await move(1);
    await wait('Board Vaarles');
    await page.waitForTimeout(137);
    await release();
    await action('Board Vaarles');
    await wait('Take helm');
    if (cancel) {
      await action('Take helm');
      await wait('Cancel');
      await page.waitForTimeout(780);
      await action('Cancel');
      await wait('Take helm');
    }
    await action('Take helm');
    await wait('Moor');
    await move(1, 1);
    await page.waitForFunction(() => Math.abs(window.film.rows.at(-1).heading) > 0.54, null, { timeout: 3500 });
    await release();
    await move(1);
    await page.waitForTimeout(1020);
    await release();
    await move(-1);
    await page.waitForFunction(() => window.film.rows.at(-1).u < 115.52, null, { timeout: 8600 });
    await release();
    await wait('Moor');
    await action('Moor');
    await wait('Board Vaarles');
    await page.waitForTimeout(730);
  } finally {
    await save(join(out, label + '.webm'));
    const rows = await page.evaluate(() => window.film.rows);
    await writeFile(join(out, label + '.json'), JSON.stringify(rows));
    console.log(label, rows.length, rows.at(-1)?.state, rows.at(-1)?.u, rows.at(-1)?.d);
    samples = rows;
    await page.close();
  }
  const fps = samples.length / (samples.at(-1).time - samples[0].time);
  const dist = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));
  const entered = samples.find((r) => r.state === 'With the skipper');
  const moving = samples.filter((r) => r.state === 'Changing hands');
  const driving = samples.filter((r) => r.state.startsWith('Vaarles'));
  const grip = Math.max(...driving.flatMap((r) => [7, 8].map((i) => dist(r.player[i], entered.skipper[i]))));
  const apart = Math.min(...samples.map((r) => dist(r.skipper[6], r.player[6])));
  const travel = Math.max(...driving.map((r) => Math.hypot(r.u - school.approach.u, r.d - school.approach.d)));
  const roll = Math.max(...moving.map((r) => Math.abs(r.roll)));
  console.log({ fps, grip, apart, travel, roll });
  assert.ok(low ? fps < 20 : fps > 32);
  assert.ok(samples.every((r) => r.present));
  assert.equal(
    samples.some((r) => r.state === 'Skipper returning'),
    cancel,
  );
  assert.ok(moving.length > 25 && roll > 0.014);
  assert.ok(Math.hypot(moving[0].u - moving.at(-1).u, moving[0].d - moving.at(-1).d) > 0.65);
  assert.ok(apart > 0.57 && travel > 3.1 && grip < 0.002);
  assert.ok(driving.some((r) => Math.abs(r.turn) > 0.08));
  for (const name of ['player', 'skipper']) {
    const feet = moving.map((r) => [r[name][3][1], r[name][4][1]]);
    assert.ok(feet.every((pair) => Math.abs(Math.min(...pair) - 0.886) < 0.006));
    for (let i = 0; i < 2; i++) assert.ok(feet.some((pair) => pair[i] > 0.974));
    assert.ok(samples.at(-1)[name][0][0] < -4);
  }
  assert.ok(Math.abs(samples.at(-1).d - school.berth.d) < 0.001);
}
try {
  for (const [label, touch, low, cancel] of [
    ['keys', false, false, false],
    ['touch-cancel', true, true, true],
    ['touch', true, false, false],
    ['keys-cancel', false, true, true],
  ])
    if (new RegExp(requested).test(label)) await run(label, touch, low, cancel);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
