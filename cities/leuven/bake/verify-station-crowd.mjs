import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

// Stay by the stop. Watch two waves arrive from the same street camera,
// checking incoming pedestrians against the closest ones at their spawn.
await streetWalk('station-crowd', async ({ page, arrive, shot }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await arrive(
    { x: 974, z: -141.75 },
    { x: 957, z: -134 },
    () => window.scene.children.filter((o) => o.name === 'walking' && o.getObjectByName('shirt')).length >= 20,
  );
  await page.evaluate(() => {
    const e = window.lb.e,
      post = e.post,
      render = post.render;
    e.manual = true;
    const seen = new Set(),
      fresh = new Set();
    let clock = performance.now(),
      capture = false;
    const walkers = () => window.scene.children.filter((o) => o.name === 'walking' && o.getObjectByName('shirt'));
    for (const w of walkers()) seen.add(w.id);
    post.render = function (...args) {
      if (capture) return render.apply(this, args);
    };
    const face = (w) => [0, 1, 2, 3].find((n) => w.getObjectByName('RunnerPortrait' + n).visible);
    const coat = (w) => w.getObjectByName('shirt').material.id;
    window.wave = (frames) => {
      const rows = [];
      for (let i = 0; i < frames; i++) {
        capture = i === frames - 1;
        e.frame(0.1, (clock += 100));
        const crowd = walkers();
        for (const w of crowd) {
          if (seen.has(w.id)) continue;
          const d = (o) => o.position.distanceTo(w.position);
          const adjacent = crowd
            .filter((o) => seen.has(o.id) && d(o) < 11.65)
            .sort((a, b) => d(a) - d(b))
            .slice(0, 3);
          for (const other of adjacent) rows.push([face(w), face(other), coat(w), coat(other)]);
          seen.add(w.id);
          fresh.add(w.id);
        }
      }
      const visible = walkers().filter((w) => {
        const p = w.position.clone();
        p.y += 1;
        if (p.distanceTo(window.cam.position) > 46) return false;
        p.project(window.cam);
        return w.visible && Math.abs(p.x) < 0.98 && Math.abs(p.y) < 0.98 && p.z >= 0 && p.z < 1;
      });
      return {
        checked: rows,
        ids: visible.map((w) => w.id),
        faces: visible.map(face),
        coats: visible.map(coat),
        arrivals: fresh.size,
        view: window.cam.quaternion.toArray(),
      };
    };
  });
  const first = await page.evaluate(() => window.wave(1));
  await shot('first-arrival');
  const samples = [];
  for (let i = 0; i < 7; i++) samples.push(await page.evaluate(() => window.wave(100)));
  const last = samples.at(-1);
  await shot('next-arrival');
  const pairs = samples.flatMap((s) => s.checked);
  for (let i = 0; i < 24 && pairs.length < 8; i++) pairs.push(...(await page.evaluate(() => window.wave(100))).checked);
  console.log('Arrivals', last.arrivals, 'pairs', pairs.length, 'visible', first.ids.length, last.ids.length);
  for (const wave of [first, last]) {
    const outfits = wave.faces.map((face, i) => face + '-' + wave.coats[i]);
    console.log(outfits);
    assert.equal(new Set(outfits).size, outfits.length);
    assert.ok(new Set(wave.faces).size >= 3);
    assert.ok(new Set(wave.coats).size >= 4);
  }
  assert.deepEqual(first.view, last.view);
  assert.ok(last.ids.filter((id) => !first.ids.includes(id)).length >= 3);
  assert.ok(pairs.length >= 5);
  for (const [a, b, x, y] of pairs) {
    assert.notEqual(a, b);
    assert.notEqual(x, y);
  }
});
