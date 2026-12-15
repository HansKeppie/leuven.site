import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { writeFile, mkdir } from 'node:fs/promises';
const [base = 'http://127.0.0.1:8799', out = 'shots/shared'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
async function enter() {
  const page = await browser.newPage({ viewport: { width: 540, height: 600 } });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', '"mini"');
    localStorage.setItem('leuven.multiplayer', 'on');
  });
  await page.goto(base + '/?roam=-149.85,440.82,1.36', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.street-head span:text("Free roam")');
  await page.evaluate(() => {
    const { post } = window.lb.e,
      draw = post.render;
    const t = (window.race = { rows: [] });
    post.render = function (scene, cam, ...args) {
      const bikes = scene.children.filter((r) => r.userData.trafficId === 'cycling:4277:1');
      const target = bikes[0];
      if (target) {
        const p = scene.getObjectByName('Local player').position;
        const where = target.worldToLocal(p.clone());
        const npc = target.getObjectByName('Shoe 1');
        t.scene = scene;
        const clear = !scene.children.some((o) => {
          if (o.name !== 'walking' || target.position.distanceTo(o.position) > 3) return false;
          const local = target.worldToLocal(o.position.clone());
          return local.x > -1.32 && local.x < 1.6 && Math.abs(local.z) < 1.79;
        });
        t.rows.push({
          clear,
          time: window.lb.e.time,
          id: Number(document.querySelector('.roam-presence')?.dataset.player),
          target: target.name,
          local: bikes.some((r) => r.name === 'Taken bicycle'),
          one: bikes.length,
          x: where.x,
          z: where.z,
          z: where.z,
          stop: npc?.rotation.z,
          status: document.querySelector('.street-head span').textContent,
        });
      }
      return draw.call(this, scene, cam, ...args);
    };
  });
  return page;
}
try {
  const peers = await Promise.all([enter(), enter()]);
  const both = (fn) => Promise.all(peers.map(fn));
  await both((p) =>
    p.waitForFunction(() => {
      const r = window.race.rows.at(-1);
      return r?.id && r.clear && r.target === 'cycling' && r.x > 0 && r.x < 4.5 && r.stop < -0.91;
    }),
  );
  await both(async (p, i) => {
    const key = i ? 'a' : 'd';
    await p.keyboard.down(key);
    try {
      await p.waitForFunction((side) => window.race.rows.at(-1).z * side > 0.43, i ? -1 : 1, { timeout: 3500 });
    } finally {
      await p.keyboard.up(key);
    }
    await p.getByRole('button', { name: 'Take vehicle (E)', exact: true }).waitFor({ timeout: 3500 });
  });
  await both((p) => p.keyboard.press('e'));
  await both((p) =>
    p.waitForFunction(
      () => {
        const r = window.race.rows.at(-1);
        return r.status.startsWith('Cycling') || r.target?.startsWith('Vehicle ');
      },
      null,
      { timeout: 8500 },
    ),
  );
  await peers[0].waitForTimeout(1400);
  const traces = await both((p) => p.evaluate(() => window.race.rows));
  await writeFile(join(out, 'race.json'), JSON.stringify(traces));
  const results = traces.map((t) => t.at(-1));
  console.log(
    'Both reached',
    traces.map((rows) => rows.some((r) => r.local)),
    results,
  );
  assert.ok(traces.every((rows) => rows.some((r) => r.local)));
  assert.ok(results.every((r) => r.one === 1 && r.id));
  const winner = results.findIndex((r) => r.local && r.status.startsWith('Cycling'));
  assert.ok(winner >= 0);
  const other = 1 - winner;
  assert.equal(results[other].target, 'Vehicle ' + results[winner].id);
  assert.equal(results[other].status, 'Free roam');
  await peers[winner].keyboard.down('w');
  await peers[other].waitForFunction(() => Math.abs(window.race.rows.at(-1).x) > 4);
  await peers[winner].keyboard.up('w');
  await peers[winner].close();
  await peers[other].waitForFunction(() => !window.race.scene.children.some((c) => c.name.startsWith('Vehicle ')));
  assert.deepEqual(errors, []);
  console.log('One rider, one observer and no stale vehicle');
} finally {
  await browser.close();
}
