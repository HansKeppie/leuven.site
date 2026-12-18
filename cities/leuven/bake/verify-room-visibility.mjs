import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { werf } from '../../../shared/fittedFronts.ts';
import { deWerf } from '../../../shared/werf.ts';
import { chipShop, pepas } from '../../../shared/pepas.ts';

const baseline = process.env.BASELINE === '1';
const origin = process.argv[2] ?? 'http://localhost:8787';
const rooms = [
  {
    site: werf,
    room: deWerf,
    names: ['Werf_Room', 'Werf_Led'],
    wall: deWerf.point(1.54, 1.53),
    face: deWerf.point(1.54, 0),
    pane: deWerf.point(3.21, 0),
  },
  {
    site: pepas,
    room: chipShop,
    names: ['Pepas_Room', 'Pepas_Counter', 'Pepas_Neon', 'Pepas_Light'],
    wall: { x: -8.96, z: 298.74 },
    face: { x: -8.57, z: 297.14 },
    pane: { x: -6.32, z: 297.79 },
  },
];

await streetWalk('Room visibility', async ({ page, arrive, aim, position, shot, walk }) => {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
  });
  if (new URL(origin).protocol === 'https:') {
    await page.route('**/*', (route) => {
      const req = route.request(),
        url = new URL(req.url());
      if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
      return route.continue();
    });
    await page.context().routeWebSocket('**/*', (socket) => socket.close());
  }
  await page.setViewportSize({ width: 375, height: 760 });
  for (const { site, room, names, wall, face, pane } of rooms) {
    const tag = names[0].split('_')[0];
    await arrive(
      room.approach,
      site,
      () => window.scene?.getObjectByName('Werf_Room') || window.scene?.getObjectByName('Pepas_Room'),
      true,
    );
    await page.waitForFunction((name) => !!window.scene.getObjectByName(name), names[0]);
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    await page.getByLabel('Street lighting').selectOption('day', { force: true });
    await page.evaluate((names) => {
      const meshes = names.map((name) => window.scene.getObjectByName(name));
      let calls = 0;
      for (const mesh of meshes) {
        const render = mesh.onBeforeRender;
        mesh.onBeforeRender = function (...args) {
          calls++;
          return render.apply(this, args);
        };
      }
      window.watchTurn = () => {
        window.turn = [];
        function sample() {
          if (!window.turn) return;
          window.turn.push(meshes.every((m) => m.visible));
          requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample);
      };
      window.stats = async () => {
        const times = [],
          samples = [];
        for (let i = 0; i < 91; i++) {
          calls = 0;
          const time = await new Promise((r) => requestAnimationFrame(r));
          if (i) samples.push(calls);
          times.push(time);
        }
        const intervals = times
          .slice(1)
          .map((t, i) => t - times[i])
          .sort((a, b) => a - b);
        return {
          tier: window.lb.e.tier,
          min: Math.min(...samples),
          max: Math.max(...samples),
          p95: intervals[85].toFixed(1),
          visible: meshes.every((m) => m.visible),
        };
      };
    }, names);
    async function check(name, target, visible = true) {
      await aim(target, 0);
      await page.waitForTimeout(360);
      const stats = await page.evaluate(() => window.stats());
      console.log(tag, name, stats);
      await shot(tag + '-' + name);
      assert.equal(stats.tier, 'mini');
      if (!baseline || visible) {
        assert.equal(stats.visible, visible);
        if (visible) assert.ok(stats.min > 0);
        else assert.equal(stats.max, 0);
      }
    }
    await check('door', site);
    await walk(wall);
    await check('wall', face, false);
    await check('pane', pane);
    await walk(room.approach);
    await walk(room.point(0, 0.1));
    await page.evaluate(() => window.watchTurn());
    await aim(room.approach);
    await aim(room.entry);
    const turn = await page.evaluate(() => {
      const samples = window.turn;
      window.turn = undefined;
      return samples;
    });
    console.log(tag, 'rapid turn', turn.length, 'frames');
    assert.ok(turn.length > 0 && turn.every(Boolean));
    await check('turn', room.entry);
    await walk(room.entry);
    assert.ok(room.visit(await position()).inside);
    await check('inside', site);
    await walk(room.approach);
    assert.equal(await page.evaluate(() => localStorage['leuven.stamps']), '["Boekarest"]');
  }
});
