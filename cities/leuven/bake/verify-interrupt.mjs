import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { film } from './motionFilm.mjs';

// Cancellation and travel must work through the normal controls, including
// the same overlapping touches and repeated keys that start a handover.
const [base = 'http://127.0.0.1:8799', out = 'shots/interrupt', filter = ''] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
async function trial(label, kind, touch, mode) {
  const bike = kind === 'bike';
  const drop = bike
    ? touch
      ? '-149.85,440.82,1.36'
      : '963,-138.912,-1.318'
    : kind === 'van'
      ? '840,-111.48,-1.318'
      : '830,-108.95,-1.318';
  const page = await browser.newPage({ viewport: { width: 540, height: 600 }, hasTouch: touch, isMobile: touch });
  try {
    page.setDefaultTimeout(18000);
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript((limit) => {
      sessionStorage.setItem('lb.force', '1');
      localStorage.setItem('leuven.multiplayer', 'off');
      localStorage.setItem('lb.quality', '"mini"');
      if (limit) {
        const raf = requestAnimationFrame.bind(window);
        window.requestAnimationFrame = (cb) => {
          const start = performance.now();
          const tick = (now) => (now - start < 59 ? raf(tick) : cb(now));
          return raf(tick);
        };
      }
    }, touch);
    await page.goto(base + '/?roam=' + drop, { waitUntil: 'domcontentloaded' });
    const button = (name) => page.getByRole('button', { name, exact: true });
    const click = (name, key) => (touch ? button(name).tap() : key ? page.keyboard.press(key) : button(name).click());
    await page.waitForSelector('.street-head span:text("Free roam")');
    const save =
      mode === 'cancel' && (await film(page, { height: 1, rise: 1.04, distance: bike ? 4.13 : 5.86, fov: 61 }));
    const options = { kind, record: !!save, side: touch ? -1 : 1 };
    await page.evaluate(({ kind, record, side }) => {
      const bike = kind === 'bike';
      const t = (window.trial = { rows: [] });
      function watch(scene) {
        const player = scene.getObjectByName('Local player');
        if (!player?.getObjectByName('head')) return;
        if (!t.root) {
          const root = scene.children.find((c) => {
            if (!c.visible || c.name !== (bike ? 'cycling' : 'driving')) return false;
            if (
              !bike &&
              ((c.children[0]?.name === 'Van') !== (kind === 'van') ||
                !c.getObjectByName('Motorist')?.getObjectByName('head'))
            )
              return false;
            const pos = c.worldToLocal(player.position.clone());
            return bike
              ? pos.x > 0 && pos.x < 7 && Math.abs(pos.z) < 0.55
              : pos.x > -0.6 && pos.x < 4 && pos.z < -1.16 && pos.z > -2.04;
          });
          if (!root) return;
          t.root = root;
          t.npc = root.getObjectByName(bike ? 'Torso' : 'Motorist');
          t.wheel = root.getObjectByName(bike ? 'Rear wheel' : 'Rear left');
          t.follow = player.clone(false);
        }
        const { root, npc, wheel } = t,
          now = window.lb.e.time;
        const pos = root.worldToLocal(player.position.clone());
        // Wait for the pavement to clear before approaching the rider.
        if (bike && !t.claim)
          t.clear = !scene.children.some((n) => {
            if (n.name !== 'walking' || n.position.distanceTo(root.position) > 3) return false;
            const local = root.worldToLocal(n.position.clone());
            return local.x > -1.32 && local.x < 1.6 && local.z * side > 0 && local.z * side < 1.79;
          });
        const claimed = root.name.startsWith('Taken ');
        if (claimed) t.claim ??= now;
        if (claimed && Math.abs(pos.x - 0.32) < 0.03 && Math.abs(Math.abs(pos.z) - 0.79) < 0.03) t.reach ??= now;
        if (t.claim && !claimed) t.returned ??= now;
        const state = document.querySelector('.street-head span').textContent;
        const row = {
          now,
          state,
          claimed,
          x: root.position.x,
          z: root.position.z,
          player: player.position.toArray(),
          pose: pos.toArray(),
          hand: player.getObjectByName('armloR').getWorldPosition(pos.clone()).toArray(),
          visible: root.visible && npc.visible && player.visible,
          same: scene.getObjectById(npc.id) === npc && scene.getObjectById(wheel.id) === wheel,
          seated: root.getObjectById(npc.id) === npc,
          door: root.getObjectByName('Driver door')?.rotation.y,
          shoe: root.getObjectByName('Shoe 1')?.rotation.z,
          wheel: wheel.rotation.z,
        };
        t.rows.push(row);
        t.follow.position.copy(root.position);
        t.follow.rotation.set(0, root.rotation.y, 0);
        return t.follow;
      }
      if (record) window.film.subject = watch;
      else {
        const post = window.lb.e.post,
          draw = post.render;
        post.render = function (scene, cam, ...args) {
          watch(scene);
          return draw.call(this, scene, cam, ...args);
        };
      }
    }, options);
    const pad = await page.locator('.street-pad').boundingBox();
    const cdp = touch && (await page.context().newCDPSession(page));
    const finger = (type, x = 0, y = 0) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x: pad.x + pad.width / 2 + x, y: pad.y + pad.height / 2 + y }],
      });
    if (bike) {
      await page.waitForFunction(() => window.trial.rows.at(-1)?.shoe < -0.91 && window.trial.clear);
      if (touch) {
        await finger('touchStart');
        await finger('touchMove', -16);
      } else await page.keyboard.down('d');
      await page.waitForFunction((side) => window.trial.rows.at(-1).pose[2] * side > 0.43, options.side);
      if (touch) await finger('touchEnd');
      else await page.keyboard.up('d');
    } else await page.waitForFunction(() => window.trial.rows.at(-1)?.pose[0] < 0.46);
    const offer = bike ? 'Take bicycle (E)' : kind === 'van' ? 'Take van (E)' : 'Take car (E)';
    await button(offer).waitFor({ timeout: 4200 });
    await click(offer, 'e');
    if (!touch) await page.keyboard.press('e');
    await page.waitForFunction(() => window.trial.claim, null, { timeout: 2100 });
    await button('Cancel (E)').waitFor({ timeout: 2100 });
    if (mode === 'map') {
      await click('Map');
      await page.waitForSelector('.street-head', { state: 'detached' });
    } else if (mode === 'travel') {
      await click('Explore', 'm');
      await click('Cycle from the station');
      await page.waitForSelector('.street-head span:text("Cycling")');
      await page.waitForFunction(() => window.trial.returned !== undefined, null, { timeout: 3000 });
    } else {
      if (bike) await page.waitForFunction(() => window.trial.reach, null, { timeout: 3200 });
      else await page.waitForFunction(() => window.trial.rows.at(-1)?.door < -0.008, null, { timeout: 1600 });
      await click('Cancel (E)', 'e');
      await page.waitForFunction(() => window.trial.returned, null, { timeout: 2400 });
      await page.waitForSelector('.street-head span:text("Free roam")');
      if (touch) {
        await finger('touchStart');
        await finger('touchMove', 0, 33);
      } else await page.keyboard.down('s');
      await page.waitForTimeout(540);
      if (touch) await finger('touchEnd');
      else await page.keyboard.up('s');
      await page.waitForTimeout(760);
      await save(join(out, label + '.webm'));
      const rows = await page.evaluate(() => window.trial.rows);
      await writeFile(join(out, label + '.json'), JSON.stringify(rows));
      const first = rows.findIndex((r) => r.claimed),
        returned = rows.findIndex((r, i) => i > first && !r.claimed),
        last = rows.at(-1);
      assert.ok(rows.every((r) => r.same && r.visible));
      const elbow = rows[returned].hand;
      assert.ok(
        Math.hypot(...elbow.map((n, i) => n - rows[returned - 1].hand[i])) < 0.12,
        'Arm snapped on return to walking',
      );
      assert.ok(rows.slice(returned).every((r) => !r.claimed && r.seated && !r.door));
      assert.ok(rows.some((r) => r.state === 'Stepping back'));
      assert.ok(Math.hypot(last.x - rows[returned].x, last.z - rows[returned].z) > 0.28);
      assert.ok(
        Math.hypot(last.player[0] - rows[returned].player[0], last.player[2] - rows[returned].player[2]) > 0.32,
      );
    }
    console.log(label, 'passed');
  } catch (e) {
    await page.screenshot({ path: join(out, label + '-error.jpg') }).catch(() => {});
    console.error(label, e.message, await page.evaluate(() => window.trial?.rows.at(-1)).catch(() => {}));
    errors.push(label);
  } finally {
    await page.close();
  }
}
try {
  for (const mode of ['cancel', 'map', 'travel'])
    for (const kind of ['bike', 'van', 'car'])
      for (const touch of [false, true]) {
        const label = [kind, mode, touch ? 'touch' : 'keys'].join('-');
        if (!filter || new RegExp(filter).test(label)) await trial(label, kind, touch, mode);
      }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
