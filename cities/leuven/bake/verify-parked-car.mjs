import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { film } from './motionFilm.mjs';

// Run against npm start. Record four angles on the square and on
// the sloping kerb, then keep the normal cameras through the turn.
const [base = 'http://127.0.0.1:8799', out = 'shots/parked-car', filter = ''] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];

async function run(label, touch, four, slope) {
  const page = await browser.newPage({ viewport: { width: 540, height: 600 }, hasTouch: touch, isMobile: touch });
  try {
    page.setDefaultTimeout(75000);
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (/shader error|webgl.*invalid|unavailable/i.test(m.text())) errors.push(m.text());
    });
    await page.addInitScript((limit) => {
      sessionStorage.setItem('lb.force', '1');
      localStorage.setItem('lb.quality', '"mini"');
      localStorage.setItem('leuven.multiplayer', 'off');
      if (limit) {
        const raf = requestAnimationFrame.bind(window);
        window.requestAnimationFrame = (cb) => {
          const start = performance.now();
          const frame = (now) => (now - start < 59 ? raf(frame) : cb(now));
          return raf(frame);
        };
      }
    }, touch);
    const drop = slope ? '1041.339,-66.727,-1.322' : '965.075,-152.113,-1.151';
    await page.goto(base + '/?roam=' + drop, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.street-head span:text("Free roam")');
    // Give the passing walkers time to clear all four sightlines.
    await page.waitForTimeout(2250);
    const save = four && (await film(page, { height: 0.91, rise: 0.72, distance: 5.72, fov: 57 }));
    await page.evaluate((four) => {
      const t = (window.carTrial = { rows: [] });
      function watch(scene, cam) {
        const player = scene.getObjectByName('Local player'),
          car = scene.getObjectByName('Station estate');
        if (!player?.getObjectByName('bag') || !car) return;
        if (!t.car) {
          t.car = car;
          t.parts = ['Driver door', 'Steering rim', 'Rear left', 'Front left', 'Car 2'].map((n) =>
            car.getObjectByName(n),
          );
          t.origin = player.clone(false);
        }
        const [door, rim, rear, front, body] = t.parts;
        const p = car.position;
        const local = (node) => car.worldToLocal(node.getWorldPosition(p.clone())).toArray();
        const occupied = document.querySelector('.street-head span').textContent;
        t.rows.push({
          t: window.lb.e.time,
          state: occupied,
          x: p.x,
          z: p.z,
          yaw: car.rotation.y,
          front: front.rotation.y,
          wheel: rear.rotation.z,
          grade: body.rotation.z,
          bank: body.rotation.x,
          door: door.rotation.y,
          rim: rim.quaternion.toArray(),
          player: local(player),
          head: local(player.getObjectByName('head')),
          visible: player.visible && player.getObjectByName('bag').visible,
          same: car === t.car && car.visible && t.parts.every((c) => car.getObjectByName(c.name) === c),
          camera: cam && local(cam),
        });
        t.origin.position.copy(car.localToWorld(p.clone().set(0, 0, -0.45)));
        t.origin.rotation.set(0, car.rotation.y, 0);
        return t.origin;
      }
      if (four) window.film.subject = watch;
      else {
        const { post } = window.lb.e,
          draw = post.render;
        post.render = function (scene, cam, ...args) {
          watch(scene, cam);
          const result = draw.call(this, scene, cam, ...args);
          const row = t.rows.at(-1);
          if (row?.yaw > 0.85 && !t.snapshot) t.snapshot = window.lb.e.canvas.toDataURL('image/jpeg', 0.93);
          return result;
        };
      }
    }, four);
    await page.waitForFunction(() => window.carTrial.rows.at(-1)?.visible);
    const pad = await page.locator('.street-pad').boundingBox();
    const cdp = touch && (await page.context().newCDPSession(page));
    const finger = (type, dx = 0, dy = 0) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x: pad.x + pad.width / 2 + dx, y: pad.y + pad.height / 2 + dy }],
      });
    const button = (name) => page.getByRole('button', { name, exact: true });
    const click = (name, key) => (touch ? button(name).tap() : page.keyboard.press(key));
    async function move(forward, steer = 0) {
      if (touch) {
        await finger('touchStart');
        await finger('touchMove', steer * 52, -forward * 36);
      } else {
        if (steer) await page.keyboard.down(steer < 0 ? 'a' : 'd');
        await page.keyboard.down(forward > 0 ? 'w' : 's');
      }
    }
    async function release() {
      if (touch) await finger('touchEnd');
      else for (const key of ['w', 's', 'a', 'd']) await page.keyboard.up(key);
    }
    await move(0.48);
    await page.waitForFunction(() => window.carTrial.rows.at(-1).player[0] > -1.23, null, { timeout: 8000 });
    await release();
    await button('Drive car (E)').waitFor({ timeout: 8000 });
    await click('Drive car (E)', 'e');
    await page.waitForSelector('.street-head span:text("Driving")', { timeout: 26000 });
    const driver = !four && touch;
    if (driver) await click('First person', 'v');
    await move(1, -1);
    await page.waitForFunction((yaw) => window.carTrial.rows.at(-1).yaw > yaw, slope ? 0.684 : 1.46, { timeout: 8000 });
    await release();
    await click('Brake', 'Space');
    await page.waitForSelector('.street-head span:text("Driving · 0 km/h")');
    if (driver) await click('Third person', 'v');
    const turn = await page.evaluate(() => window.carTrial.rows.at(-1));
    await move(-1);
    await page.waitForFunction(
      ({ x, z }) => {
        const p = window.carTrial.rows.at(-1);
        return Math.hypot(p.x - x, p.z - z) > 0.88;
      },
      turn,
      { timeout: 8000 },
    );
    await release();
    await click('Brake', 'Space');
    await button('Park and exit (E)').waitFor({ timeout: 13000 });
    await click('Park and exit (E)', 'e');
    await page.waitForSelector('.street-head span:text("Free roam")', { timeout: 26000 });
    await page.waitForTimeout(540);
    if (save) await save(join(out, label + '.webm'));
    else {
      const data = await page.evaluate(() => window.carTrial.snapshot);
      await writeFile(join(out, label + '.jpg'), Buffer.from(data.split(',')[1], 'base64'));
    }
    const rows = await page.evaluate(() => window.carTrial.rows);
    await writeFile(join(out, label + '.json'), JSON.stringify(rows));
    const start = rows[0],
      parked = rows.at(-1),
      fps = (rows.length - 1) / (parked.t - start.t);
    const distance = Math.hypot(turn.x - start.x, turn.z - start.z);
    const reverse = Math.hypot(parked.x - turn.x, parked.z - turn.z);
    const arcs = rows.filter((p, i) => p.door <= -1 && rows[i - 1]?.door > -1);
    const report = {
      fps,
      distance,
      reverse,
      turn: turn.yaw - start.yaw,
      grade: start.grade,
      parked: parked.grade,
      arcs: arcs.length,
    };
    console.log(label, report);
    assert.ok(
      rows.every((r) => r.same && (!four || r.visible)),
      'Lost actor or vehicle',
    );
    assert.ok(distance > (slope ? 2.1 : 3) && reverse > 0.6 && turn.wheel < -3 && parked.wheel > turn.wheel + 1.5);
    assert.ok(arcs.length === 2 && parked.door === 0 && parked.player[2] < -1.23);
    assert.ok(
      rows.some((p) => p.front > 0.31 && Math.abs(p.rim.reduce((dot, q, i) => dot + q * start.rim[i], 0)) < 0.98),
    );
    assert.ok(touch ? fps <= 18 : fps > 40, 'Repeat once the real-time refresh rate is stable');
    assert.ok(Math.abs(start.grade) > (slope ? 0.075 : 0.003));
    if (driver) {
      const inCab = rows.filter((r) => r.camera[0] > -0.8 && r.state.startsWith('Driving'));
      assert.ok(inCab.length > 1 && inCab.every((r) => r.camera[1] < 1.59 && r.camera[1] > 1.21));
      assert.ok(inCab.at(-1).yaw - inCab[0].yaw > 0.8);
    } else if (!four) {
      const chase = rows.filter((r) => r.state.startsWith('Driving'));
      assert.ok(chase.every((r) => r.camera[0] < -1.6 && r.visible));
      assert.ok(chase.at(-1).yaw - chase[0].yaw > 0.8);
    }
  } catch (e) {
    await page.screenshot({ path: join(out, label + '-error.jpg') }).catch(() => {});
    console.error(label, e, await page.evaluate(() => window.carTrial?.rows.at(-1)).catch(() => {}));
    errors.push(label + ' ' + e.message);
  } finally {
    await page.close();
  }
}
try {
  for (const site of ['angles', 'slope', 'cameras'])
    for (const touch of [false, true]) {
      const label = site + (touch ? '-touch' : '-keys');
      if (!filter || new RegExp(filter).test(label)) await run(label, touch, site !== 'cameras', site === 'slope');
    }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
