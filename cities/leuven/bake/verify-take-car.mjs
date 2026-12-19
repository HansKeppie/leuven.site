import { chromium } from 'playwright';
import { Euler, Vector3 } from 'three';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { witness } from './verify-shared-ride.mjs';
import { returnToVehicle } from './verify-return.mjs';
import { watchOccupant } from './watch-occupant.mjs';
import { film } from './motionFilm.mjs';

// Run against npm start. Use the real local traffic and normal action controls.
// Select by spawn and route alone, with no simulation overrides.
const [base = 'http://127.0.0.1:8799', out = 'shots/take-car', filter = ''] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [],
  coverage = new Set();

// The ankle traces use the chassis axes. Follow the step through the
// measured suspension angles so the same 5 mm tolerance works on a bank.
function checkStep(rows) {
  for (const [actor, state] of [
    ['driver', 'Taking vehicle'],
    ['runner', 'Getting in'],
    ['runner', 'Stepping out'],
  ]) {
    let start,
      longest = 0;
    for (const row of rows) {
      if (row.state !== state) continue;
      const tread = new Vector3(0.348, 0.249, -1.039).applyEuler(new Euler(row.bank, 0, row.grade, 'ZXY'));
      tread.y += row.heave;
      if (tread.distanceTo(new Vector3(...row[actor][4])) > 0.005) start = undefined;
      else {
        start ??= row.t;
        longest = Math.max(longest, row.t - start);
      }
    }
    assert.ok(longest > 0.25, state + ' missed the van step');
  }
}

async function run(label, touch, rolling, drop) {
  const high = label.includes('van');
  const cameras = label.startsWith('cameras');
  const windscreen = cameras && touch;
  const page = await browser.newPage({ viewport: { width: 540, height: 600 }, hasTouch: touch, isMobile: touch });
  let peer;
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
      localStorage.setItem('leuven.stamps', '["Boekarest"]');
      if (limit) {
        const raf = requestAnimationFrame.bind(window);
        window.requestAnimationFrame = (cb) => {
          const start = performance.now();
          const frame = (now) => (now - start < 59 ? raf(frame) : cb(now));
          return raf(frame);
        };
      }
    }, touch);
    if (new URL(base).protocol === 'https:') {
      await page.route('**/*', (route) => {
        const req = route.request(), url = new URL(req.url());
        if (req.method() !== 'GET' || url.origin !== base || url.pathname === '/api/stream') return route.abort();
        return route.continue();
      });
      await page.context().routeWebSocket('**/*', (socket) => socket.close());
    } else peer = await witness(page, base, drop, false, touch, errors);
    await page.goto(base + '/?roam=' + drop, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.street-head span:text("Free roam")');
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    const save =
      !cameras &&
      (await film(
        page,
        high
          ? { height: 1.04, rise: 1.18, distance: 6.16, fov: 59 }
          : { height: 0.91, rise: 1.18, distance: 5.3, fov: 61 },
      ));
    const options = { high, cameras };
    await page.evaluate(({ high, cameras }) => {
      const t = (window.carTrial = { rows: [] });
      function watch(scene, cam) {
        const player = scene.getObjectByName('Local player');
        if (!player?.getObjectByName('bag')) return;
        t.start ??= player.position.clone();
        t.travel = player.position.distanceTo(t.start);
        if (!t.car) {
          const c = scene.children.find((c) => {
            if (
              (c.children[0]?.name === 'Van') !== high ||
              c.name !== 'driving' ||
              !c.visible ||
              !c.getObjectByName('Motorist')?.getObjectByName('head')
            )
              return false;
            const p = c.worldToLocal(player.position.clone());
            return p.x > -1.32 && p.x < 3.52 && p.z < -1.16 && p.z > -2.04;
          });
          if (!c) return;
          t.car = c;
          t.driver = c.getObjectByName('Motorist');
          t.parts = ['Driver door', 'Steering rim', 'Rear left', 'Front left'].map((n) => c.getObjectByName(n));
          t.origin = player.clone(false);
        }
        const { car, driver } = t,
          body = car.children[0];
        const [door, rim, rear, front] = t.parts;
        const p = car.position;
        const local = (node) => car.worldToLocal(node.getWorldPosition(p.clone())).toArray();
        const joints = (actor) =>
          ['head', 'armloL', 'armloR', 'ikfootL', 'ikfootR'].map((n) => local(actor.getObjectByName(n)));
        const left = driver.getObjectByName('armloL').localToWorld(p.clone().set(-0.05271, 0.53703, -0.03821));
        const right = player.getObjectByName('armloR').localToWorld(p.clone().set(0.03943, 0.58793, 0.01044));
        const prev = t.rows.at(-1),
          now = window.lb.e.time;
        t.rows.push({
          t: now,
          wall: performance.now(),
          state: document.querySelector('.street-head span').textContent,
          claimed: car.name === (high ? 'Taken van' : 'Taken car'),
          model: body.name,
          x: p.x,
          z: p.z,
          yaw: car.rotation.y,
          speed: prev && now > prev.t ? Math.hypot(p.x - prev.x, p.z - prev.z) / (now - prev.t) : 0,
          front: front.rotation.y,
          wheel: rear.rotation.z,
          heave: body.position.y,
          grade: body.rotation.z,
          bank: body.rotation.x,
          door: door.rotation.y,
          rim: rim.quaternion.toArray(),
          player: local(player),
          npc: local(driver),
          driver: joints(driver),
          runner: joints(player),
          camera: cam && local(cam),
          grip: left.distanceTo(right),
          visible:
            player.visible &&
            player.getObjectByName('bag').visible &&
            driver.visible &&
            driver.getObjectByName('head').visible,
          same:
            car.parent === scene &&
            car.visible &&
            !!scene.getObjectById(driver.id) &&
            t.parts.every((c) => car.getObjectByName(c.name) === c),
        });
        t.origin.position.copy(car.localToWorld(p.clone().set(0, 0, -0.75)));
        t.origin.rotation.set(0, car.rotation.y, 0);
        return t.origin;
      }
      if (cameras) {
        const { post } = window.lb.e,
          draw = post.render;
        post.render = function (scene, cam, ...args) {
          watch(scene, cam);
          const result = draw.call(this, scene, cam, ...args);
          const row = t.rows.at(-1);
          if (row?.state.startsWith('Driving') && Math.abs(row.front) > 0.17 && !t.snapshot)
            t.snapshot = window.lb.e.canvas.toDataURL('image/jpeg', 0.93);
          return result;
        };
      } else {
        // Keep both actors, swinging door and entire chassis within
        // the near planes of all four test lenses.
        window.film.clearance = high ? 3.82 : 3.7;
        window.film.subject = watch;
      }
    }, options);
    const watch = !cameras && process.argv.includes('--watch') && (await watchOccupant(page));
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
    if (label.startsWith('kerb-')) {
      await page.waitForFunction(() => window.lb.e.time >= 3.9);
      await move(1);
      await page.waitForFunction(() => window.carTrial.travel >= 2.85, null, { timeout: 3000 });
      await release();
    }
    await page.waitForFunction(() => window.carTrial.rows.at(-1)?.player[0] < 0.46, null, {
      timeout: label.startsWith('estate-') ? 36000 : 16000,
    });
    const offer = high ? 'Take van (E)' : 'Take car (E)';
    await button(offer).waitFor({ timeout: 16000 });
    assert.equal(await page.locator('.rider-pin:not([hidden]), .rider-hint:not([hidden])').count(), 1);
    if (!rolling)
      await page.waitForFunction(
        () => window.carTrial.rows.at(-1)?.speed === 0 && window.carTrial.rows.at(-1).player[0] < 0,
        null,
        { timeout: 3500 },
      );
    await click(offer, 'e');
    await peer?.enter();
    await page.waitForSelector('.street-head span:text("Driving")', { timeout: 14000 });
    if (windscreen) await click('First person', 'v');
    await move(1);
    await page.waitForFunction(
      () => {
        const rows = window.carTrial.rows;
        const stop = rows.find((r) => r.door < -0.99),
          last = rows.at(-1);
        return Math.hypot(last.x - stop.x, last.z - stop.z) > 3.1;
      },
      null,
      { timeout: 4500 },
    );
    if (high) {
      await release();
      await move(1, 1);
      await page.waitForFunction(
        () => Math.abs(window.carTrial.rows.at(-1).yaw - window.carTrial.rows[0].yaw) > 0.083,
        null,
        { timeout: 1400 },
      );
    }
    await release();
    await click('Brake', 'Space');
    await page.waitForSelector('.street-head span:text("Driving · 0 km/h")', { timeout: 4500 });
    if (windscreen) await click('Third person', 'v');
    if (high) {
      // The scheduled bus can still be alongside when we stop. The
      // door must remain locked until its swept path is clear.
      if (await button('Move for door clearance').isVisible()) {
        assert.ok(await button('Move for door clearance').isDisabled());
        console.log(label, 'waiting for a clear door');
      }
      await button('Park and exit (E)').waitFor({ timeout: 18000 });
      // On a slow touch frame the bus can reach the door between Playwright's
      // actionability check and pointerdown. Retry only a tap that landed on
      // the disabled clearance warning. An ignored enabled tap must still fail.
      if (touch) await page.evaluate(() => {
        window.blockedExitTap = false;
        document.addEventListener('pointerdown', (event) => {
          const target = event.target.closest('button');
          window.blockedExitTap = target?.disabled && target.textContent === 'Move for door clearance';
        }, { capture: true, once: true });
      });
      await click('Park and exit (E)', 'e');
      if (touch && await page.evaluate(() => window.blockedExitTap)) {
        console.log(label, 'door blocked at pointerdown, waiting for the bus to pass');
        await button('Park and exit (E)').waitFor({ timeout: 18000 });
        await click('Park and exit (E)', 'e');
      }
      // A bus may pass the closed door as soon as both feet are back
      // on the pavement. Wait for walking controls, independent of when
      // it will be safe to open the door again.
      await page.waitForSelector('.street-head span:text("Free roam")', { timeout: 9000 });
    }
    await page.waitForTimeout(425);
    const rows = await page.evaluate(() => window.carTrial.rows);
    if (save) {
      const check = watch && (await watch(out, label));
      await save(join(out, label + '.webm'));
      if (check) check();
    } else {
      const data = await page.evaluate(() => window.carTrial.snapshot);
      await writeFile(join(out, label + '.jpg'), Buffer.from(data.split(',')[1], 'base64'));
    }

    await writeFile(join(out, label + '.json'), JSON.stringify(rows));
    const at = rows.findIndex((r) => r.claimed),
      first = rows[at],
      last = rows.at(-1);
    const stop = rows.find((r) => r.door < -0.99);
    const fps = (1000 * (rows.length - 1)) / (last.wall - rows[0].wall);
    const distance = Math.hypot(last.x - stop.x, last.z - stop.z);
    const speed = rows[at - 1].speed;
    console.log(label, { model: first.model, speed, grade: stop.grade, fps, distance, turn: last.yaw - stop.yaw });
    assert.ok(
      rows.every((r) => r.same && r.visible),
      'Lost an actor or a wheel',
    );
    assert.ok(
      rolling
        ? speed > 0.1 && speed < 2.34 && first.wheel < rows[at - 1].wheel
        : speed === 0 && first.wheel === rows[at - 1].wheel,
    );
    const hold = rows.filter((r) => r.door < -0.99 && r.grip < 0.085 && r.grip > 0.066);
    assert.ok(hold.at(-1)?.t - hold[0]?.t > 0.99, 'Lost the grip before the driver stood up');
    const recover = rows.find((r) => r.npc[2] < -2.78);
    assert.ok(recover && recover.player[2] < -1.25 && recover.door < -0.99);
    assert.ok(distance > 2.65 && last.wheel < stop.wheel - 7 && last.door === 0);
    assert.ok(Math.hypot(last.npc[0], last.npc[2]) > 3);
    if (high) {
      checkStep(rows);
      const travel = Math.max(...rows.map((r) => Math.abs(r.heave)));
      assert.ok(travel <= 0.0521);
      console.log(label, 'vertical travel in mm', Math.round(travel * 1000));
      assert.equal(await page.evaluate(() => localStorage['leuven.stamps']), '["Boekarest"]');
      if (cameras) {
        const turning = rows.filter((r) => r.state.startsWith('Driving') && Math.abs(r.front) > 0.17);
        assert.ok(turning.length >= 3);
        if (windscreen)
          assert.ok(
            turning.every((r) => r.camera[0] > 0 && r.camera[0] < 0.75 && r.camera[1] > 1.48 && r.camera[1] < 1.9),
          );
        else assert.ok(turning.every((r) => r.camera[0] < -1.6 && r.camera[1] > 3.7));
      }
      assert.ok(rows.some((r) => r.state.startsWith('Driving') && Math.abs(r.player[2] + 0.448) < 0.05));
      assert.ok(rows.some((r) => Math.abs(r.front) > 0.18));
      assert.ok(Math.abs(last.yaw - stop.yaw) > 0.125);
      assert.ok(rows.some((r) => r.state.includes('Stepping out') && r.door < -1.05));
      assert.ok(Math.abs(last.player[2] + 1.498) < 0.05 && last.state === 'Free roam');
    } else assert.ok(Math.abs(last.player[2] + 0.432) < 0.05);
    assert.ok(touch ? fps < 19 : fps > 40, 'Repeat once the real-time refresh rate is stable');
    if (label.startsWith('kerb')) assert.ok(Math.abs(stop.grade) > 0.03);
    coverage.add(first.model + (rolling ? ' rolling' : ' stopped'));
    if (peer && !high) {
      await button('Park and exit (E)').waitFor({ timeout: 26000 });
      await click('Park and exit (E)', 'e');
      await page.waitForSelector('.street-head span:text("Free roam")');
    }
    await peer?.review(out, label);
    if (process.argv.includes('--return')) await returnToVehicle(page, out, label, touch, finger);
  } catch (e) {
    await page.screenshot({ path: join(out, label + '-error.jpg') }).catch(() => {});
    console.error(label, e, await page.evaluate(() => window.carTrial?.rows.at(-1)).catch(() => {}));
    errors.push(label + ' ' + e.message);
  } finally {
    await peer?.close();
    await page.close();
  }
}
try {
  const routes = {
    van: '840,-111.48,-1.318',
    kerbvan: '-1877.266,-602.421,-1.889',
    'cameras-van': '840,-111.48,-1.318',
    kerb: '-1879.268,-603.080,-1.889',
    avenue: '830,-108.95,-1.318',
    // Stand beside the upstream queue. The stop line around x=839
    // can keep the estate west of the former observation point.
    estate: '826.5,-108.06,-1.318',
  };
  const match = filter && new RegExp(filter);
  let runs = 0;
  for (const [site, drop] of Object.entries(routes))
    for (const [rolling, touch] of [
      [true, false],
      [false, true],
      [false, false],
      [true, true],
    ]) {
      if (site === 'cameras-van' && rolling) continue;
      const label = site + (rolling ? '-rolling' : '-stopped') + (touch ? '-touch' : '-keys');
      if (match && !match.test(label)) continue;
      runs++;
      await run(label, touch, rolling, drop);
    }
  assert.ok(runs, 'No car handover matched ' + filter);
  assert.deepEqual(errors, []);
  if (!filter)
    for (const model of ['Car 1', 'Car 2', 'Car 3', 'Van'])
      for (const state of [' rolling', ' stopped'])
        assert.ok(coverage.has(model + state), 'Traffic mix missed ' + model + state);
} finally {
  await browser.close();
}
