import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { bikeGap } from './stationBikes.ts';
import { playableGrid } from '../tests/playableGrid.ts';

const junction = (x, z) => ({ x: 996.05 + 0.968 * x + 0.251 * z, z: -151.19 - 0.251 * x + 0.968 * z });
const nav = playableGrid();
await streetWalk('koerier', async ({ page, arrive, aim, shot }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await arrive({ x: 985, z: -160 }, junction(-1.5, 2), () => window.scene.children.some((o) => o.name === 'driving'));
  await page.evaluate(() => {
    const e = window.lb.e,
      post = e.post,
      draw = post.render;
    e.manual = true;
    let clock = performance.now(),
      capture = false;
    const shots = new Set();
    post.render = function (...args) {
      if (capture) return draw.apply(this, args);
    };
    window.scan = (night) => {
      const rows = [];
      for (let i = 0; i < 100; i++) {
        const cars = [];
        let label;
        for (const car of window.scene.children) {
          if (!car.visible || car.name !== 'driving') continue;
          const van = car.getObjectByName('Van'),
            body = car.children[0];
          if (van && van.geometry.name !== 'Vaart Koerier') throw Error('Missing courier body');
          const { x, z } = car.position;
          const east = (x - 996.05) * 0.968 - (z + 151.19) * 0.251;
          const south = (x - 996.05) * 0.251 + (z + 151.19) * 0.968;
          if (Math.hypot(east, south) > 22) continue;
          const wheel = car.getObjectByName('Front right');
          const steer = wheel.rotation.y;
          const row = { x, z, east, south, van: !!van, id: car.id, yaw: car.rotation.y, roll: wheel.rotation.z, steer };
          cars.push(row);
          if (Math.hypot(east + 2, south - 2) < 2.9) {
            const tag = night ? 'lamps' : van ? 'courier' : 'car';
            if (!shots.has(tag) && (!van || Math.abs(steer) > 0.1) && (van || !night)) label = tag;
          }
        }
        rows.push(cars);
        capture = !!label;
        e.frame(0.075, (clock += 75));
        if (label) {
          shots.add(label);
          return { rows, label };
        }
      }
      return { rows };
    };
  });
  const trucks = new Map(),
    seen = new Set();
  let turn;
  for (let block = 0; block < 13; block++) {
    const { rows, label } = await page.evaluate((night) => window.scan(night), seen.has('car') && seen.has('courier'));
    for (const car of rows.flat()) {
      if (!car.van) continue;
      const track = trucks.get(car.id) ?? [];
      track.push(car);
      trucks.set(car.id, track);
      if ((track[0].east < -11 && car.south > 11) || (track[0].south > 11 && car.east < -11)) turn ??= track;
    }
    if (label) {
      await shot(label);
      seen.add(label);
      if (seen.size === 2) {
        await page.keyboard.press('l');
        await page.keyboard.press('l');
      }
    }
    if (seen.size === 3 && turn) break;
  }
  for (const path of trucks.values())
    console.log(
      'truck',
      path.length,
      path[0].east,
      path[0].south,
      path.at(-1).east,
      path.at(-1).south,
      Math.max(...path.map((p) => Math.abs(p.steer))),
    );
  console.log('Seen', ...seen, 'turn', turn?.length, 'trucks', trucks.size);
  assert.ok(turn);
  let gap = Infinity,
    steering = 0;
  for (const { x, z, yaw, steer } of turn) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    steering = Math.max(steering, Math.abs(steer));
    for (const a of [-2.49, -1.68, 0, 1.68, 2.49])
      for (const b of [-1.135, 0, 1.135]) {
        const q = { x: x + c * a + s * b, z: z - s * a + c * b };
        assert.ok(nav.positionOpen(q), JSON.stringify(q));
        gap = Math.min(gap, bikeGap(q));
      }
  }
  console.log({ gap, steering });
  assert.ok(gap > 0 && steering > 0.18);
  assert.ok(turn.at(-1).roll < turn[0].roll - 40);
  assert.equal(seen.size, 3);
  // Stop on the pavement of Bondgenotenlaan for a closer side view.
  await arrive({ x: 841, z: -104.8 }, { x: 838, z: -114.9 }, () =>
    window.scene.children.some((o) => o.name === 'driving'),
  );
  await aim({ x: 838, z: -114.9 }, -0.108);
  await page.evaluate(() => {
    const e = window.lb.e,
      post = e.post,
      draw = post.render;
    let capture = false,
      clock = performance.now();
    e.manual = true;
    post.render = function (...args) {
      if (capture) return draw.apply(this, args);
    };
    window.broadside = () => {
      for (let i = 0; i < 200; i++) {
        for (const car of window.scene.children) {
          if (!car.visible || car.name !== 'driving' || !car.getObjectByName('Van')) continue;
          const p = car.position.clone();
          p.y += 1.2;
          const clip = p.clone().project(window.cam);
          if (p.distanceTo(window.cam.position) < 11 && Math.abs(clip.x) < 0.12 && clip.z > 0 && clip.z < 1)
            capture = true;
        }
        e.frame(0.05, (clock += 50));
        if (capture) return true;
      }
    };
  });
  for (let i = 0; i < 9; i++) {
    if (await page.evaluate(() => window.broadside())) {
      await shot('broadside');
      return;
    }
  }
  assert.fail('No visible van on Bondgenotenlaan');
});
