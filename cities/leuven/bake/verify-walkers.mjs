import { join } from 'node:path';
import assert from 'node:assert/strict';
import { playerViews } from './playerViews.mjs';
import { film } from './motionFilm.mjs';

await playerViews('walkers', async ({ enter, out }) => {
  const page = await enter('975,-158.3,0.25');
  await page.waitForFunction(
    () => window.trial.scene.children.filter((c) => c.name === 'walking' && c.children.length).length > 14,
  );
  const save = await film(page);
  await page.evaluate(() => {
    const t = window.trial;
    const walkers = () => t.scene.children.filter((c) => c.name === 'walking' && c.children.length);
    const start = window.lb.e.time;
    const nearby = walkers().filter(
      (p) =>
        p.position.x > 956 && p.position.x < 970 && Math.abs(p.position.z + 156) < 3 && Math.sin(p.rotation.y) > 0.8,
    );
    const subject = nearby[0];
    if (!subject) throw Error('Missing eastbound walker at the station');
    window.film.subject = () => subject;
    const actors = new Map();
    const result = (t.result = {
      sizes: [],
      frames: 0,
      turns: 0,
      stops: 0,
      starts: 0,
      peak: 0,
      yaw: 0,
      slip: [],
      subject: [],
      hidden: 0,
    });
    t.sample = () => {
      const now = window.lb.e.time - start;
      result.frames++;
      if (now > 12) window.film.distance = 25;
      for (const actor of walkers()) {
        const { x, z } = actor.position;
        const yaw = actor.rotation.y;
        const size = actor.children[0].scale.x / 0.54;
        const prev = actors.get(actor);
        if (!prev) {
          if (!result.sizes.includes(size)) result.sizes.push(size);
          actors.set(actor, { x, z, yaw, now, moving: 0, still: 0, foot: actor.getObjectByName('ikfootL') });
          continue;
        }
        const dt = now - prev.now;
        if (!dt) continue;
        const dx = x - prev.x,
          dz = z - prev.z;
        const speed = Math.hypot(dx, dz) / dt,
          angle = Math.atan2(Math.sin(yaw - prev.yaw), Math.cos(yaw - prev.yaw));
        result.peak = Math.max(result.peak, speed);
        result.yaw = Math.max(result.yaw, Math.abs(angle) / dt);
        if (speed > 0.18) {
          if (prev.still > 0.18) result.starts++;
          prev.still = 0;
          prev.moving += dt;
        } else {
          if (prev.moving > 0.3) result.stops++;
          prev.still += dt;
          prev.moving = 0;
        }
        if (Math.abs(angle) / dt > 1.3) result.turns++;
        if (actor === subject) {
          const player = t.player.position;
          const distance = Math.hypot(x - player.x, z - player.z);
          if (!actor.visible) result.hidden++;
          result.subject.push({ now, x, z, yaw, speed, distance });
        }
        const anchor = prev.foot.getWorldPosition(actor.position.clone());
        const local = actor.worldToLocal(anchor.clone());
        const planted = prev.moving > 0.32 && local.y / size < 0.038 && Math.abs(local.z / size) < 0.15;
        if (
          planted &&
          prev.planted &&
          Math.abs(angle) < 0.005 &&
          Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) < 0.001
        ) {
          result.slip.push({ size, d: Math.hypot(anchor.x - prev.anchor.x, anchor.z - prev.anchor.z) });
        }
        Object.assign(prev, { x, z, yaw, now, anchor, planted });
      }
    };
  });
  await page.waitForFunction(() => window.trial.result.subject.at(-1)?.now > 14);
  await save(join(out, 'walkers.webm'));
  const r = await page.evaluate(() => window.trial.result);
  const m = r.subject.reduce((a, b) => (a.distance < b.distance ? a : b));
  const span = (xs) => Math.max(...xs) - Math.min(...xs);
  console.log(
    'Samples',
    r.frames,
    'height variants',
    r.sizes.length,
    'stops',
    r.stops,
    'starts',
    r.starts,
    'turn frames',
    r.turns,
    'peak speed',
    r.peak,
    'angular speed',
    r.yaw,
  );
  console.log('Eastbound walker', r.subject[0], m, r.subject.at(-1), 'hidden frames', r.hidden);
  console.log(
    'Foot plants',
    r.slip.length,
    'sizes',
    new Set(r.slip.map((p) => p.size)).size,
    'worst slip',
    Math.max(...r.slip.map((p) => p.d)),
  );
  assert.ok(r.sizes.length >= 10 && r.stops && r.starts && r.turns > 12);
  assert.ok(r.peak < 3 && r.yaw < 6.41);
  assert.ok(r.slip.length > 100 && Math.max(...r.slip.map((p) => p.d)) < 0.005);
  assert.ok(m.distance > 0.58 && m.distance < 2 && r.subject.at(-1).x > 975.5 && !r.hidden);
  assert.ok(span(r.subject.filter((p) => p.distance < 4.2).map((p) => p.yaw)) > 0.3);
});
