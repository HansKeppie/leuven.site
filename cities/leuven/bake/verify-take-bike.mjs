import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { witness } from './verify-shared-ride.mjs';
import { returnToVehicle } from './verify-return.mjs';
import { watchOccupant } from './watch-occupant.mjs';
import { film } from './motionFilm.mjs';

// Start in the lane, wait for an actual approaching rider to plant a
// foot, then deliberately choose which side to approach from.
// Use the ordinary engine clock, controls, traffic and collision grid.
const [base = 'http://127.0.0.1:8799', out = 'shots/take-bike', filter = ''] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
// Follow the middle of the same lane for different crowd layouts.
const avenue = (xs) => xs.map((x) => [x, (-127.31 - 0.254 * (x - 912)).toFixed(3), -1.318].join(','));
const routes = [
  ['station', ['967,-139.944,-1.318', '963,-138.912,-1.318', '961,-138.396,-1.318', '965,-139.428,-1.318'], 3],
  ['ramberg', ['-149.85,440.82,1.36'], 1],
  ['bondgenoten', avenue([912, 911, 915, 918, 902, 914, 908, 906, 919, 921]), 0],
  ['child-seat', avenue([918, 912, 915, 921, 911, 914, 902, 908, 906, 919]), 2],
];
async function run(label, drop, style, side, touch) {
  const page = await browser.newPage({ viewport: { width: 540, height: 600 }, hasTouch: touch, isMobile: touch });
  let peer;
  try {
    page.setDefaultTimeout(75000);
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (/shader error|webgl.*invalid|unavailable/i.test(m.text())) errors.push(m.text());
    });
    await page.addInitScript(
      ({ limit, quality }) => {
        sessionStorage.setItem('lb.force', '1');
        localStorage.setItem('lb.quality', JSON.stringify(quality));
        localStorage.setItem('leuven.multiplayer', 'off');
        // Thin the browser refresh callbacks on the slower pass. Leave
        // elapsed time, the engine loop and the draw calls untouched.
        if (limit) {
          const raf = requestAnimationFrame.bind(window);
          window.requestAnimationFrame = (cb) => {
            const start = performance.now();
            const frame = (now) => (now - start < 59 ? raf(frame) : cb(now));
            return raf(frame);
          };
        }
      },
      { limit: touch, quality: process.env.LB_QUALITY || 'mini' },
    );
    peer = await witness(page, base, drop, true, touch, errors);
    await page.goto(base + '/?roam=' + drop, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.street-head span:text("Free roam")');
    // Stand inside the narrow street on Ramberg. Leave the game
    // camera and near plane alone, including through the pull.
    const save = await film(page, {
      height: 0.96,
      rise: 0.57,
      distance: style === 1 ? 2.46 : 4.12,
      fov: style === 1 ? 68 : 40,
    });
    const request = {
      style,
      side,
      source: label.startsWith('station-')
        ? 'cycling:3700:1'
        : label.startsWith('ramberg-')
          ? 'cycling:4277:1'
          : 'cycling:3700:3',
      stationReturn: label.startsWith('station-') && (process.argv.includes('--return') || !!peer),
    };
    await page.evaluate(({ style, side, stationReturn, source }) => {
      const t = (window.take = { rows: [] });
      const part = (name) => t.bike.getObjectByName(name);
      const project = (node) => node.getWorldPosition(node.position.clone());
      const elapsed = () => window.lb.e.time;
      window.film.subject = (scene) => {
        const player = scene.getObjectByName('Local player');
        if (!player?.visible || !player.getObjectByName('bag')) {
          if (t.bike?.name === 'Taken bicycle') t.lost = true;
          return;
        }
        if (!t.bike) {
          const bikes = scene.children.filter((c) => c.name === 'cycling');
          const rider = bikes.find((b) => {
            const x = player.position.x - b.position.x,
              z = player.position.z - b.position.z;
            const a = b.rotation.y;
            return (
              b.userData.trafficId === source &&
              x * Math.cos(a) - z * Math.sin(a) > 0 &&
              Math.abs(x * Math.sin(a) + z * Math.cos(a)) < 0.6 &&
              Math.hypot(x, z) < 33
            );
          });
          if (!rider) return;
          t.style = Number(rider.children[0].name.split(' ')[1]);
          if (!stationReturn && t.style !== style) {
            t.mismatch = true;
            return;
          }
          t.bike = rider;
          t.geometry = rider.geometry;
          t.bones = ['Frame', 'Front wheel', 'Rear wheel', 'Cranks', 'Torso', 'Head'].map(part);
          t.origin = player.clone(false);
        }
        const b = t.bike;
        t.origin.position.copy(b.position);
        t.origin.rotation.set(0, b.rotation.y, 0);
        const point = project(part('Torso'));
        const p = project(player.getObjectByName('head'));
        const helmet = project(part('Head'));
        // The player waits in the lane until there is room on the
        // chosen side. Let the station crowd cross the landing first.
        t.clear = !scene.children.some((o) => {
          if (o.name !== 'walking' || b.position.distanceTo(o.position) > 3) return false;
          const local = b.worldToLocal(o.position.clone());
          return local.x > -1.32 && local.x < 1.6 && local.z * side > 0 && local.z * side < 1.79;
        });
        t.rows.push({
          t: elapsed(),
          x: b.position.x,
          z: b.position.z,
          same: b.parent === scene && b.geometry === t.geometry && t.bones.every((o) => o === part(o.name)),
          visible:
            b.visible && player.getObjectByName('bag').visible && !scene.getObjectByName('Leuven · city bike').visible,
          taken: b.name === 'Taken bicycle',
          stop: part('Shoe 1').rotation.z,
          grade: b.rotation.z,
          bank: b.rotation.x,
          wheel: part('Rear wheel').rotation.z,
          crank: part('Cranks').rotation.z,
          both: part('Rear wheel').rotation.z === part('Front wheel').rotation.z,
          npc: point.toArray(),
          head: p.distanceTo(helmet),
          player: player.position.toArray(),
        });
        return t.origin;
      };
    }, request);
    await page.waitForFunction(
      () =>
        window.take.mismatch || (window.take.rows.at(-1)?.stop < -0.91 && window.take.clear) || window.lb.e.time > 30,
    );
    const stop = await page.evaluate(() => window.take.rows.at(-1));
    style = await page.evaluate(() => window.take.style);
    if (await page.evaluate(() => window.take.mismatch)) {
      console.log(drop, 'has style', style);
      return false;
    }
    assert.ok(stop?.stop < -0.91, label + ' did not meet the expected rider ' + JSON.stringify(stop));
    const watch = process.argv.includes('--watch') && (await watchOccupant(page));
    const pad = await page.locator('.street-pad').boundingBox();
    const cdp = touch && (await page.context().newCDPSession(page));
    const finger = (type, dx = 0, dy = 0) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x: pad.x + pad.width / 2 + dx, y: pad.y + pad.height / 2 + dy }],
      });
    const button = (name) => page.getByRole('button', { name, exact: true });
    const strafe = side === 1 ? 'd' : 'a';
    if (touch) {
      await finger('touchStart');
      await finger('touchMove', side * 16);
    } else await page.keyboard.down(strafe);
    // The prompt is already available in front of the bicycle. Wait
    // for the sidestep itself before checking the lean and foot plants.
    await page.waitForFunction(
      (side) => {
        const { bike, rows } = window.take;
        const [x, , z] = rows.at(-1).player;
        const angle = bike.rotation.y;
        return side * ((x - bike.position.x) * Math.sin(angle) + (z - bike.position.z) * Math.cos(angle)) > 0.43;
      },
      side,
      { timeout: 3500 },
    );
    if (touch) await finger('touchEnd');
    else await page.keyboard.up(strafe);
    await button('Take bicycle (E)').waitFor({ timeout: 5000 });
    if (touch) await button('Take bicycle (E)').tap();
    else await page.keyboard.press('e');
    await peer?.enter();
    await page.waitForFunction(() => window.take.rows.at(-1).taken, null, { timeout: 5000 });
    await page.waitForSelector('.street-head span:text("Cycling")');
    if (touch) {
      await finger('touchStart');
      await finger('touchMove', 0, -30);
    } else await page.keyboard.down('w');
    await page.waitForFunction(
      ({ x, z }) => {
        const last = window.take.rows.at(-1);
        return Math.hypot(last.x - x, last.z - z) > 3.2;
      },
      stop,
      { timeout: 12000 },
    );
    if (touch) {
      await finger('touchEnd');
      await button('Dismount').tap();
    } else {
      await page.keyboard.up('w');
      await page.keyboard.press('c');
    }
    await page.waitForSelector('.street-head span:text("Free roam")');
    const rows = await page.evaluate(() => window.take.rows);
    const check = watch && (await watch(out, label));
    await save(join(out, label + '.webm'));
    if (check) check();
    await writeFile(join(out, label + '.json'), JSON.stringify(rows));
    const take = rows.filter((r) => r.taken);
    const first = take[0],
      last = take.at(-1);
    const distance = Math.hypot(first.x - last.x, first.z - last.z);
    const fps = (take.length - 1) / (last.t - first.t);
    const gap = Math.min(...take.map((r) => r.head));
    const peak = Math.max(...take.map((r) => side * r.bank));
    const steady = take.filter((r) => Math.hypot(first.x - r.x, first.z - r.z) > 0.25);
    console.log(label, { style, fps, distance, gap, peak, grade: first.grade });
    assert.ok(!(await page.evaluate(() => window.take.lost)), 'Shoulder camera lost the rider');
    assert.ok(distance > 3 && take.every((r) => r.same && r.visible && r.both));
    for (let i = 1; i < take.length; i++) {
      const current = take[i],
        previous = take[i - 1];
      const travelled = Math.hypot(current.x - previous.x, current.z - previous.z);
      const error = current.wheel - previous.wheel + travelled / 0.343;
      assert.ok(Math.abs(Math.atan2(Math.sin(error), Math.cos(error))) < 1e-5);
    }
    assert.ok(peak > 0.21 && gap > 0.31);
    // The original rider can now walk. Their recovery must stay
    // separate from the accelerating bicycle throughout departure.
    assert.ok(steady.every((r) => Math.hypot(r.npc[0] - r.x, r.npc[2] - r.z) > 0.94));
    // A walker heading the same way can catch up during dismount.
    // Check separation while rolling and bound each walking step.
    assert.ok(steady.some((r) => Math.hypot(r.npc[0] - r.x, r.npc[2] - r.z) > 3.1));
    for (let i = 1; i < steady.length; i++) {
      const current = steady[i],
        before = steady[i - 1];
      assert.ok(
        Math.hypot(current.npc[0] - before.npc[0], current.npc[2] - before.npc[2]) <
          0.02 + 2.6 * (current.t - before.t),
      );
    }
    assert.ok(steady.some((r) => Math.abs(r.crank - first.crank) > 0.5));
    assert.ok(Math.hypot(last.player[0] - last.x, last.player[2] - last.z) > 0.45);
    if (label.startsWith('ramberg')) assert.ok(Math.abs(first.grade) > 0.07);
    await peer?.review(out, label);
    if (process.argv.includes('--return')) await returnToVehicle(page, out, label, touch, finger);
    return true;
  } finally {
    await peer?.close();
    await page.close();
  }
}

try {
  for (const [site, drops, style] of routes) {
    for (const side of [-1, 1]) {
      const touch = (side === 1) === (style % 2 === 0);
      const label = site + (side === 1 ? '-right' : '-left') + (touch ? '-touch' : '-keys');
      if (filter && !new RegExp(filter).test(label)) continue;
      console.log('Checking', label);
      try {
        // Model assignment depends on spawn order. Sample nearby
        // positions only if the expected model was absent on arrival.
        // Never retry a failed interaction or skip a model.
        let recorded = false;
        for (const drop of drops) {
          recorded = await run(label, drop, style, side, touch);
          if (recorded) break;
        }
        assert.ok(recorded, 'No cyclist with style ' + style + ' on ' + site);
      } catch (e) {
        errors.push(label + ' ' + e.message);
        console.error(label, e);
      }
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
