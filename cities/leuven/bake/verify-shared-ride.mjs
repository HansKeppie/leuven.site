import { chromium } from 'playwright';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { film } from './motionFilm.mjs';

// Run the normal walkthrough in one browser. Only the observer supplies
// these four test cameras. Both applications receive real room snapshots.
export async function witness(page, base, drop, bike, slow, errors) {
  if (!process.argv.includes('--peer')) return;
  const late = process.argv.includes('--late');
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
  try {
    await page.addInitScript(() => {
      localStorage.setItem('leuven.multiplayer', 'on');
      const Socket = WebSocket;
      window.WebSocket = class extends Socket {
        constructor(...args) {
          super(...args);
          if (new URL(this.url).pathname === '/api/roam') window.session = this;
        }
      };
    });
    const viewer = await browser.newPage({ viewport: { width: 540, height: 600 }, isMobile: slow, hasTouch: slow });
    viewer.on('pageerror', (err) => errors.push(err.message));
    await viewer.addInitScript(
      ({ late, slow }) => {
        localStorage.setItem('leuven.multiplayer', late ? 'off' : 'on');
        localStorage.setItem('lb.quality', '"mini"');
        sessionStorage.setItem('lb.force', '1');
        if (slow) {
          const raf = requestAnimationFrame.bind(window);
          window.requestAnimationFrame = (cb) => {
            const start = performance.now();
            const frame = (now) => (now - start < 59 ? raf(frame) : cb(now));
            return raf(frame);
          };
        }
      },
      { late, slow },
    );
    const [x, z, yaw] = drop.split(',').map(Number);
    await viewer.goto(base + '/?roam=' + [x - 6 * Math.cos(yaw), z + 6 * Math.sin(yaw), yaw + Math.PI / 2].join(','), {
      waitUntil: 'domcontentloaded',
    });
    await viewer.waitForSelector('.street-head span:text("Free roam")', { timeout: 60000 });
    const spray = process.env.SPRAY === '1' && !bike;
    if (spray) {
      const options = viewer.locator('.roam-options > summary');
      await options.click();
      await viewer.getByLabel('Weather', { exact: true }).selectOption('rain');
      await options.click();
      await viewer.waitForFunction(() => window.lb.U.uShower.value > 0.97);
    }
    const save = await film(
      viewer,
      bike ? { height: 1, rise: 0.36, distance: 3.6, fov: 48 } : { height: 1.04, rise: 1.18, distance: 6.16, fov: 59 },
    );
    await viewer.evaluate(({ bike, spray }) => {
      const t = (window.watch = { rows: [] });
      window.film.clearance = bike ? 2.36 : 3.5;
      window.film.subject = (scene) => {
        t.scene = scene;
        const vehicle = scene.children.find((c) => c.name.startsWith('Vehicle '));
        if (!vehicle) return;
        const id = vehicle.name.slice(8);
        const actor = scene.getObjectByName('Player ' + id);
        const npc = bike ? vehicle.getObjectByName('Head') : scene.children.find((c) => c.name.startsWith('Motorist'));
        if (!npc || !actor) return;
        const { trafficId: key, phase, time } = vehicle.userData;
        const wheel = vehicle.getObjectByName(bike ? 'Rear wheel' : 'Rear left');
        const origin = (t.origin ??= actor.clone(false));
        origin.position.copy(vehicle.position);
        origin.rotation.set(0, vehicle.rotation.y, 0);
        const pos = (o) => o?.getWorldPosition(origin.position.clone()).toArray();
        const head = actor.getObjectByName('head'),
          other = bike ? npc : npc.getObjectByName('head');
        if (!head || !other) return;
        const joints = (o) => ['head', 'armloL', 'armloR', 'ikfootL', 'ikfootR'].map((n) => pos(o.getObjectByName(n)));
        // Count fresh births at the four observed contact patches only.
        // Another car passing the van may still be throwing water.
        let water;
        if (spray) {
          const drops = scene.getObjectByName('Tyre spray');
          const { spawn } = drops.geometry.attributes;
          const now = drops.material.uniforms.clock.value;
          const tyres = vehicle.children.filter((c) => /^(Rear|Front) (left|right)$/.test(c.name)).map(pos);
          let fresh = 0;
          for (let i = 0; i < drops.geometry.instanceCount; i++) {
            if (now - spawn.getW(i) > 0.024) continue;
            if (tyres.some(([x, , z]) => Math.hypot(x - spawn.getX(i), z - spawn.getZ(i)) < 0.19)) fresh++;
          }
          water = {
            fresh,
            count: drops.geometry.instanceCount,
            steer: vehicle.getObjectByName('Front left').rotation.y,
          };
        }
        t.rows.push({
          water,
          frame: performance.now(),
          id,
          key,
          phase,
          time,
          x: vehicle.position.x,
          z: vehicle.position.z,
          slot: vehicle.children[0].name,
          one: scene.children.filter((r) => r.userData.trafficId === key).length,
          visible: actor.visible && npc.visible && vehicle.visible,
          all: vehicle.id,
          wheel: wheel.rotation.z,
          yaw: vehicle.rotation.y,
          door: vehicle.getObjectByName('Driver door')?.rotation.y,
          player: joints(actor),
          occupant: bike
            ? ['Head', 'Forearm -1', 'Forearm 1', 'Shoe -1', 'Shoe 1'].map((n) => pos(vehicle.getObjectByName(n)))
            : joints(npc),
        });
        return origin;
      };
    }, { bike, spray });
    return {
      close: () => browser.close(),
      async enter() {
        if (!late) return;
        await viewer.waitForTimeout(bike ? 1350 : 2950);
        await viewer.locator('.roam-options > summary').click();
        await viewer.locator('.roam-sharing input').check();
        await viewer.locator('.roam-options > summary').click();
      },
      async review(out, label) {
        const name = label + (late ? '-late' : '-peer');
        await viewer
          .waitForFunction(() => window.watch.rows.some((r) => r.phase === 'park'), null, { timeout: 8500 })
          .catch(() => {});
        await viewer.waitForTimeout(475);
        const rows = await viewer.evaluate(() => window.watch.rows);
        await writeFile(join(out, name + '.json'), JSON.stringify(rows));
        if (rows.length) await save(join(out, name + '.webm'));
        assert.ok(rows.length > 18, 'No remote vehicle');
        const first = rows[0],
          last = rows.at(-1),
          paired = rows.filter((r) => r.phase === 'exchange');
        const fps = ((rows.length - 1) * 1000) / (last.frame - first.frame);
        console.log(name, {
          fps,
          first: first.time,
          last: last.phase,
          model: first.slot,
          key: first.key,
          paired: paired.length,
        });
        assert.ok(rows.every((r) => r.all === first.all && r.one === 1 && r.visible && r.id === first.id));
        assert.ok(paired.length > 3 && first.phase === 'exchange' && last.phase === 'park');
        assert.ok(late ? first.time > 0 : first.time < 0.24);
        assert.ok(paired.every((r, i) => !i || r.time >= paired[i - 1].time));
        assert.ok(rows.some((r) => r.phase === 'ride') && Math.hypot(last.x - first.x, last.z - first.z) > 3);
        assert.ok(Math.abs(last.wheel - first.wheel) > 0.02);
        assert.ok(slow ? fps < 20 : fps > 35);
        if (!bike) assert.ok(rows.some((r) => r.door < -0.98) && last.door === 0);
        if (spray) {
          const moving = rows.filter((r) => r.phase === 'ride' && r.water.fresh);
          const start = moving.filter((r) => Math.hypot(r.x - first.x, r.z - first.z) < 1.9);
          const turn = moving.filter((r) => Math.abs(r.water.steer) > 0.17);
          const parked = rows.filter((r) => r.phase === 'park' || (r.phase === 'exchange' && r.time > 1));
          const peak = Math.max(...rows.map((r) => r.water.count));
          console.log('Observed spray', { start: start.length, turn: turn.length, parked: parked.length, peak });
          assert.ok(start.length && turn.length && peak <= 240);
          assert.ok(parked.length && parked.every((r) => !r.water.fresh));
        }
        const local = await page.evaluate(() => {
          const ref = window.take?.bike ?? window.carTrial.car;
          return { slot: ref.children[0].name, key: ref.userData.trafficId, x: ref.position.x, z: ref.position.z };
        });
        assert.ok(
          last.slot === local.slot && last.key === local.key && Math.hypot(last.x - local.x, last.z - local.z) < 0.02,
        );
        const removed = () =>
          viewer.waitForFunction(
            () => {
              const children = window.watch.scene.children;
              return !children.some((c) => /^Vehicle |^Motorist|^Player \d/.test(c.name));
            },
            null,
            { timeout: 5000 },
          );
        await page.evaluate(() => window.session.close());
        await removed();
        await viewer.waitForFunction(
          (id) => window.watch.scene.children.some((c) => c.name.startsWith('Vehicle ') && c.name !== 'Vehicle ' + id),
          first.id,
          { timeout: 6500 },
        );
        const again = await viewer.evaluate(() => {
          const children = window.watch.scene.children;
          const vehicle = children.find((c) => c.name.startsWith('Vehicle '));
          const { trafficId: key, phase } = vehicle.userData;
          return { key, phase, one: children.filter((c) => c.userData.trafficId === key).length };
        });
        assert.ok(again.key === last.key && again.one === 1 && again.phase === 'park');
        await page.getByRole('button', { name: 'Map', exact: true }).click();
        await removed();
        console.log(name, 'reconnected and removed both actors with the vehicle');
      },
    };
  } catch (e) {
    await browser.close();
    throw e;
  }
}
