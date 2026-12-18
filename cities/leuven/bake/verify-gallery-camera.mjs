import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { peacockRoom as room, raffatPlan } from '../../../shared/raffat.ts';
import { STREET_EYE_HEIGHT } from '../../../shared/game.ts';

const origin = process.argv[2] ?? 'http://localhost:8787';
const at = (d) => room.at(-1.53, d, Math.PI - Math.atan(raffatPlan.skew));
const bottom = at(-12.52),
  mid = at(-9.3),
  top = at(-4.58);
await streetWalk('Gallery camera', async ({ page, syncAim, walk, shot, aim, position }) => {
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
  await page.addInitScript(() => localStorage.setItem('lb.quality', '"mini"'));
  await page.goto(origin + '/?roam=' + [bottom.x, bottom.z, bottom.yaw] + '&camera=first&pitch=0');
  await page.getByRole('button', { name: 'Back to Naamsestraat (E)', exact: true }).waitFor();
  await page.keyboard.press('h');
  await page.waitForFunction(() => window.lb.e.city.pending === 0);
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  const trace = () =>
    page.evaluate((height) => {
      const e = window.lb.e,
        draw = e.post.render;
      window.steps = [];
      let clock = 0;
      const frame = e.streetFrame;
      e.streetFrame = function (dt, now) {
        clock += dt * 1000;
        return frame.call(this, dt, now);
      };
      e.post.render = function (scene, cam, ...args) {
        window.cam = cam;
        const { x, y, z } = window.lb.U.uTorch.value;
        window.steps.push([
          clock,
          y - 1.43 + height,
          cam.position.y,
          cam.rotation.x,
          Math.hypot(x - cam.position.x, z - cam.position.z),
        ]);
        return draw.call(this, scene, cam, ...args);
      };
    }, STREET_EYE_HEIGHT);
  await trace();
  await page.waitForFunction(() => window.cam);
  await syncAim();
  const end = async (key) => {
    await page.waitForTimeout(380);
    const rows = await page.evaluate(() => window.steps.splice(0));
    const offset = rows.map((r) => r[2] - r[1]);
    const pitch = rows.map((r) => r[3]);
    const accel = (col) => {
      const v = rows.slice(1).map((r, i) => ((r[col] - rows[i][col]) * 1000) / Math.max(1, r[0] - rows[i][0]));
      return Math.max(
        ...v.slice(1).map((speed, i) => (Math.abs(speed - v[i]) * 2000) / Math.max(1, rows[i + 2][0] - rows[i][0])),
      );
    };
    console.log(
      key,
      rows.length,
      'head and lens acceleration',
      accel(1).toFixed(2),
      accel(2).toFixed(2),
      'lag',
      Math.min(...offset).toFixed(4),
      Math.max(...offset).toFixed(4),
      'pitch',
      Math.max(...pitch) - Math.min(...pitch),
    );
    assert.ok(Math.max(...rows.map((r) => r[4])) < 0.001);
    assert.ok(Math.max(...offset.map(Math.abs)) < 0.095);
    assert.ok(Math.abs(offset.at(-1)) < 0.001);
    if (key === 'turn' || key === 'still') assert.ok(Math.max(...offset.map(Math.abs)) < 0.001);
    else if (process.env.BASELINE !== '1') {
      assert.ok(Math.max(...pitch) - Math.min(...pitch) < 0.01);
      if (key === 'down') assert.ok(Math.max(...offset) > 0.02);
      else assert.ok(Math.min(...offset) < -0.02);
    }
    await shot(key);
  };
  await walk(mid);
  await end('halfway');
  await aim(bottom);
  await aim(top);
  await end('turn');
  await walk(top);
  await end('landing');
  await page.keyboard.press('v');
  await walk(bottom);
  await end('down');
  await page.setViewportSize({ width: 375, height: 760 });
  await page.goto(origin + '/?roam=' + [mid.x, mid.z, mid.yaw] + '&camera=first&pitch=-0.16&light=day');
  await page.getByRole('button', { name: 'Back to Naamsestraat (E)', exact: true }).waitFor();
  const here = await position();
  assert.ok(Math.hypot(here.x - mid.x, here.z - mid.z) < 0.02);
  await trace();
  await page.waitForTimeout(320);
  const saved = await page.evaluate(() => window.steps.splice(0));
  assert.ok(
    saved.length > 0 && saved.every((row) => Math.abs(row[2] - row[1]) < 0.001 && Math.abs(row[3] + 0.16) < 0.001),
  );
  await shot('saved');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  const pad = await page.locator('.street-pad').boundingBox();
  const finger = { x: pad.x + pad.width / 2, y: pad.y + pad.height / 2, id: 1 };
  async function climb(key) {
    const y = await page.evaluate(() => window.lb.U.uTorch.value.y);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [finger] });
    try {
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ ...finger, y: finger.y - 32 }],
      });
      await page.waitForFunction((h) => window.lb.U.uTorch.value.y - h > 0.34, y, { timeout: 4500 });
    } finally {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    await end(key);
  }
  await climb('touch');
  await page.getByLabel('Travel motion').selectOption('reduced', { force: true });
  await climb('still');
  assert.equal(await page.evaluate(() => localStorage['leuven.stamps']), '["Boekarest"]');
});
