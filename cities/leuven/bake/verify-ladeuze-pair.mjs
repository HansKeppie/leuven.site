import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { marketLocal, marketPoint } from '../../../shared/kerstmarkt.ts';

// Watch one whole crossing, then cycle past the same obstacle from each
// side. Keep the usual street controls, collision grid and camera.
await streetWalk('ladeuze-pair', async ({ page, arrive, shot }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  for (const side of [0, 1, -1]) {
    const start = side ? marketPoint(side * 20, 2.14) : marketPoint(0, 11.8);
    const target = marketPoint(0, 2.14);
    await arrive(
      start,
      target,
      () =>
        window.scene.children.filter((o) => o.userData.companion !== undefined && o.getObjectByName('shirt')).length ===
        2,
      true,
    );
    await page.evaluate(() => {
      const e = window.lb.e,
        post = e.post,
        draw = post.render;
      e.manual = true;
      let capture = false,
        now = performance.now();
      post.render = function (...args) {
        if (capture) return draw.apply(this, args);
      };
      window.stepPair = (n) => {
        const rows = [];
        for (let i = 0; i < n; i++) {
          capture = i === n - 1;
          e.frame(1 / 30, (now += 1000 / 30));
          const [a, b] = window.scene.children
            .filter((o) => o.userData.companion !== undefined)
            .sort((a, b) => a.userData.companion - b.userData.companion);
          const player = window.lb.U.uTorch.value;
          rows.push([a, b, { position: player }].map((o) => ({ x: o.position.x, z: o.position.z, id: o.id })));
        }
        return rows;
      };
    });
    const rows = [];
    async function frames(n, name) {
      rows.push(...(await page.evaluate((n) => window.stepPair(n), n)));
      if (name) await shot(name);
    }
    await frames(2);
    const initial = marketLocal(rows[0][0]);
    console.log('side', side, 'start', initial);
    async function until(x, name) {
      for (let i = 0; i < 30; i++) {
        const q = rows.at(-1);
        const u = (marketLocal(q[0]).u + marketLocal(q[1]).u) / 2;
        const d = x - u * (side || 1);
        if (d < 0.1) break;
        await frames(Math.max(4, Math.min(90, Math.round((d / 1.29) * 30))));
      }
      if (name) await shot(name);
    }
    if (!side) {
      await until(-6.9, 'abreast');
      await until(0, 'single-file');
      await until(8, 'together');
    } else {
      await page.keyboard.press('c');
      await until(-5.9);
      await page.keyboard.down('w');
      await frames(112, side > 0 ? 'ride-west' : 'ride-east');
      await frames(82);
      await page.keyboard.up('w');
      await page.keyboard.down('s');
      await frames(35);
      await page.keyboard.up('s');
      await until(8);
    }
    const local = rows.map((row) => row.map(marketLocal));
    const last = local.at(-1),
      sign = side || 1;
    let closest = Infinity,
      single = 0,
      stopped = 0,
      longest = 0;
    for (const [i, [a, b, p]] of local.entries()) {
      assert.equal(rows[i][0].id, rows[0][0].id);
      assert.equal(rows[i][1].id, rows[0][1].id);
      if (Math.abs(a.d - b.d) < 0.1 && Math.abs(a.u - b.u) > 1.16) single++;
      if (i && Math.abs(a.u - local[i - 1][0].u) < 0.0001) stopped++;
      else stopped = 0;
      longest = Math.max(longest, stopped);
      for (const q of [a, b]) closest = Math.min(closest, Math.hypot(p.u - q.u, p.d - q.d));
    }
    console.log({ last, closest, single, longest });
    assert.ok(single > 30);
    assert.ok(longest < 75);
    assert.ok(Math.abs(last[0].d - last[1].d) > 1 && Math.abs(last[0].u - last[1].u) < 0.05);
    assert.ok(last[0].u * sign > 7.5);
    if (side) assert.ok(last[2].u * side < -10 && closest > 0.92);
  }
});
