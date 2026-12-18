import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { tyreRadius } from '../../../web/src/game/livingVehicles.ts';

// Feed the observer in this browser only. Never connect to a real room
// or transmit any test poses, including while checking a public build.
await streetWalk('Van tyres', async ({ page, arrive, aim, shot, position }) => {
  const origin = process.argv[2] ?? 'http://localhost:8787';
  await page.context().routeWebSocket('**/*', (ws) => {
    if (new URL(ws.url()).pathname === '/api/roam') ws.send('42');
    else ws.close();
  });
  if (new URL(origin).protocol === 'https:')
    await page.route('**/*', (route) => {
      const req = route.request(),
        url = new URL(req.url());
      if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
      return route.continue();
    });
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'on');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
    localStorage.setItem('leuven.postcards', '["Rechtestraat"]');
    const Socket = WebSocket;
    window.WebSocket = class extends Socket {
      constructor(...args) {
        super(...args);
        if (new URL(this.url).pathname === '/api/roam') window.room = this;
      }
    };
  });
  const start = { x: 1005, z: -132 },
    target = { x: 999.63, z: -143.35 };
  await arrive(start, target, () => Number(document.querySelector('.roam-presence')?.dataset.player) === 42, true);
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  const p = await position();
  assert.ok(Math.hypot(p.x - start.x, p.z - start.z) < 0.1);
  await aim(target, -0.145);
  await page.evaluate((radius) => {
    const { e } = window.lb,
      review = window.room.onmessage;
    const y = window.cam.position.y - 1.64,
      z = -139.9;
    let epoch = 0;
    const metres = [
      0, 0.16, 0.66, 1.52, 2.77, 4.29, 5.89, 7.49, 8.85, 9.42, 9.42, 9.42, 9.22, 8.62, 7.73, 6.53, 5.28, 4.58, 4.58,
      4.58,
    ];
    function feed(i) {
      const x = 995.4 + metres[i];
      const vehicle = {
        key: 'driving:3700:1',
        slot: 3,
        time: 4.42,
        phase: 'ride',
        side: -1,
        x,
        y,
        z,
        yaw: 0,
        grade: 0,
        bank: 0,
        steer: 0,
        wheel: (-metres[i] / radius) % (2 * Math.PI),
        crank: 0,
        weight: 1,
        backwards: false,
      };
      const value = {
        x,
        y,
        z,
        yaw: 0,
        speed: i ? 10 * (metres[i] - metres[i - 1]) : 0,
        mode: 'ride',
        jacket: 4,
        vehicle,
        tick: epoch + i * 100,
      };
      review({ data: JSON.stringify([[801, value]]) });
    }
    feed(0);
    window.reviewWheels = (fps) => {
      e.manual = true;
      let stamp = performance.now();
      epoch += 3000;
      feed(0);
      for (let i = 0; i < 20; i++) e.frame(0.05, (stamp += 50));
      const car = window.scene.getObjectByName('Vehicle 801');
      const wheels = ['Front left', 'Rear left', 'Front right', 'Rear right'].map((name) => car.getObjectByName(name));
      let x = car.position.x,
        angle = wheels[0].rotation.z,
        bad = 0,
        slip = 0,
        forward = 0,
        reverse = 0,
        stopped = 0,
        drift = 0;
      for (let i = 1; i <= fps * 2.7; i++) {
        const k = i / (fps / 10);
        if (Number.isInteger(k) && k < metres.length && k !== 6 && k !== 15) feed(k);
        e.frame(1 / fps, (stamp += 1000 / fps));
        const dx = car.position.x - x,
          delta = wheels[0].rotation.z - angle;
        const roll = -radius * Math.atan2(Math.sin(delta), Math.cos(delta));
        if (Math.abs(dx) < 1e-6) {
          drift += Math.abs(roll);
          stopped++;
        } else {
          if (dx * roll < 0) bad++;
          if (dx > 0) forward += dx;
          else reverse -= dx;
        }
        for (const w of wheels) slip = Math.max(slip, Math.abs(w.rotation.z - wheels[0].rotation.z));
        slip = Math.max(slip, Math.abs(dx - roll));
        x = car.position.x;
        angle = wheels[0].rotation.z;
      }
      return { fps, bad, slip, forward, reverse, stopped, drift };
    };
  }, tyreRadius);
  await page.waitForFunction(() => window.scene.getObjectByName('Vehicle 801')?.getObjectByName('Rear left'));
  for (const fps of [30, 60, 120]) {
    const result = await page.evaluate((fps) => window.reviewWheels(fps), fps);
    console.log(result);
    if (process.env.BASELINE) continue;
    assert.equal(result.bad, 0);
    assert.ok(result.slip < 0.0005 && result.drift < 0.0005 && result.stopped >= fps * 0.4);
    assert.ok(Math.abs(result.forward - 9.42) < 0.001 && Math.abs(result.reverse - 4.84) < 0.001);
  }
  await shot('parked');
  assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
    '["Boekarest"]',
    '["Rechtestraat"]',
  ]);
});
