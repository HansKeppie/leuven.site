import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { axleOffset, halfTrack } from '../../../web/src/game/livingVehicles.ts';
import { van } from '../../../web/src/game/van.ts';

const url = new URL(process.argv[2] ?? 'http://localhost:8787');
const local = ['127.0.0.1', 'localhost'].includes(url.hostname);
const start = { x: 1005, z: -132 };
const to = { x: 999.63, z: -143.35 };
if (local)
  await streetWalk('Late steering', async ({ page, arrive, aim, shot }) => {
    await page.addInitScript(() => {
      localStorage.setItem('leuven.multiplayer', 'on');
      const Socket = WebSocket;
      window.WebSocket = class extends Socket {
        constructor(...args) {
          super(...args);
          if (new URL(this.url).pathname === '/api/roam') window.room = this;
        }
      };
    });
    await arrive(start, to, () => Number(document.querySelector('.roam-presence')?.dataset.player) > 0, true);
    await page.getByLabel('Street lighting').selectOption('dusk', { force: true });
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await aim(to, -0.16);
    await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
    // Replay a fixed sequence in the observer only. The driver snapshots
    // never go out over the socket, even on the local server.
    await page.evaluate(
      ({ axle, halfTrack, radius }) => {
        const { e } = window.lb;
        const review = window.room.onmessage;
        window.room.onmessage = null;
        const y = window.cam.position.y - 1.64;
        let epoch = 0;
        const feed = (tick, steer) => {
          const t = Math.min(tick / 1000, 1.3);
          const x = 1000.65 - t * 1.03,
            z = -139.1 - t * 3.86;
          const vehicle = {
            key: 'driving:3700:1',
            slot: 3,
            time: 4.42,
            phase: 'ride',
            side: -1,
            x,
            y,
            z,
            yaw: 1.829,
            grade: 0,
            bank: 0,
            steer,
            wheel: -12 * t,
            crank: 0,
            weight: 1,
            backwards: false,
          };
          const value = {
            x,
            y,
            z,
            yaw: 1.829,
            speed: t < 1.3 ? 4 : 0,
            mode: 'ride',
            jacket: 4,
            vehicle,
            tick: epoch + tick,
          };
          review({ data: JSON.stringify([[801, value]]) });
        };
        feed(0, 0);
        window.measure = (fps) => {
          e.manual = true;
          epoch += 3000;
          // Return the observer to the start, then empty the interpolation queue.
          feed(0, 0);
          for (let j = 0; j < 20; j++) e.frame(0.05, performance.now());
          const actor = window.scene.getObjectByName('Player 801');
          const car = window.scene.getObjectByName('Vehicle 801');
          const wheel = car.getObjectByName('Steering rim');
          const front = car.getObjectByName('Front right');
          const neutral = wheel.quaternion.clone().invert();
          const p = car.position.clone();
          const values = [
            0, 0.032, 0.141, 0.246, 0.279, 0.221, 0.116, -0.02, -0.158, -0.26, -0.226, -0.156, -0.044, 0, 0, 0,
          ];
          let now = performance.now(),
            prev = 0,
            rate = 0,
            peak = 0,
            grip = 0,
            max = 0,
            error = 0,
            packet = 0;
          const cpu = [];
          for (let i = 0; i < fps * 2.4; i++) {
            const ms = (i * 1000) / fps;
            // The 600 ms packet arrives 80 ms late.
            if (packet + 1 < values.length && ms >= (packet + 1) * 100 + (packet === 5 ? 80 : 0)) {
              packet++;
              feed(packet * 100, values[packet]);
            }
            const t = performance.now();
            e.frame(1 / fps, (now += 1000 / fps));
            cpu.push(performance.now() - t);
            const q = wheel.quaternion.clone().multiply(neutral);
            const angle = 2 * Math.atan2(Math.hypot(q.x, q.y, q.z) * Math.sign(q.y), q.w);
            const k = Math.tan(front.rotation.y);
            const steer = Math.atan2(k, 1 - (halfTrack * k) / (2 * axle));
            error = Math.max(error, Math.abs(steer * 1.41 - angle));
            for (const side of ['L', 'R']) {
              const arm = actor.getObjectByName('armlo' + side);
              if (side === 'L') p.set(-0.05271, 0.53703, -0.03821);
              else p.set(0.03943, 0.58793, 0.01044);
              wheel.worldToLocal(arm.localToWorld(p));
              grip = Math.max(grip, Math.hypot(p.x + (side === 'L' ? radius : -radius), p.y, p.z));
            }
            const speed = (angle - prev) * fps;
            peak = Math.max(peak, Math.abs(speed - rate) * fps);
            rate = speed;
            prev = angle;
            max = Math.max(max, Math.abs(angle));
          }
          cpu.sort((a, b) => a - b);
          return { fps, peak, grip, error, max, stop: prev, frame95: cpu[Math.ceil(cpu.length * 0.95) - 1] };
        };
      },
      { axle: axleOffset('van', 3), halfTrack, radius: van.rim },
    );
    await page.waitForFunction(
      () =>
        window.scene.getObjectByName('Vehicle 801') &&
        window.scene.getObjectByName('Player 801')?.getObjectByName('armloL'),
    );
    for (const fps of [30, 60, 120]) {
      const result = await page.evaluate((fps) => window.measure(fps), fps);
      console.log(result);
      if (fps === 60) await shot('van');
      if (process.env.BASELINE) continue;
      assert.ok(result.peak < (fps === 30 ? 39 : 55));
      assert.ok(result.max > 0.35 && result.max < 0.4);
      assert.ok(result.grip < 0.005 && result.error < 0.0001);
      assert.ok(Math.abs(result.stop) < 0.00001);
    }
  });

// On a public release, stick to the normal solo approach. The paired
// drive and the repeatable packet replay are both local checks.
if (!local) await import('./verify-wet-headlights.mjs');
