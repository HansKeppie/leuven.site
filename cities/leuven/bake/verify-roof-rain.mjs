import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { glassRoom, zarzaDoor } from '../../../shared/zarza.ts';

const origin = process.argv[2] ?? 'http://127.0.0.1:8787';
await streetWalk('Glass roof', async ({ page, shot, arrive, walk, look }) => {
  if (new URL(origin).protocol === 'https:') {
    await page.route('**/*', (route) => {
      const r = route.request(),
        url = new URL(r.url());
      if (r.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
      return route.continue();
    });
    await page.context().routeWebSocket('**/*', (socket) => socket.close());
  }
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.language.v1', 'en');
    if (sessionStorage.getItem('savedVisit')) return;
    sessionStorage.setItem('savedVisit', '1');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
    localStorage.setItem('leuven.postcards', '["Rechtestraat"]');
  });
  const at = glassRoom.at;
  const change = (name, value) => page.getByLabel(name, { exact: true }).selectOption(value, { force: true });
  const ready = () => !!window.scene.getObjectByName('Zarza_Room');
  const clock = () => page.evaluate(() => window.lb.U.uPaneTime.value);
  const inside = at(0, -12.59);
  const gaze = at(0.644, -13.21);
  const roof = async (name) => look(name, gaze, 1.138);
  async function measure(name, visible = true) {
    const result = await page.evaluate(async () => {
      const room = window.scene.getObjectByName('Zarza_Room');
      const times = [];
      let draws = 0;
      const last = room.onBeforeRender;
      room.onBeforeRender = function (r, s, c) {
        if (!c.isOrthographicCamera) draws++;
        return last.apply(this, arguments);
      };
      for (let i = 0; i < 91; i++) times.push(await new Promise((resolve) => requestAnimationFrame(resolve)));
      room.onBeforeRender = last;
      const dt = times
        .slice(1)
        .map((t, i) => t - times[i])
        .sort((a, b) => a - b);
      return { draws, median: dt[44], p95: dt[85], rain: window.lb.U.uShower.value };
    });
    console.log(name, result);
    assert.equal(result.draws > 0, visible);
  }
  await arrive(glassRoom.approach, zarzaDoor, ready);
  await walk(glassRoom.entry);
  await walk(at(0, -1.89));
  await walk(at(0, -8.34));
  await walk(inside);
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  await change('Travel motion', 'full');
  await change('Street lighting', 'day');
  await change('Weather', 'clear');
  await page.waitForFunction(() => window.lb.U.uShower.value < 0.01);
  console.log(inside.x, inside.z, Math.atan2(inside.x - gaze.x, inside.z - gaze.z));
  await roof('dry');
  await measure('clear');
  await change('Weather', 'rain');
  await page.waitForFunction(() => window.lb.U.uShower.value > 0.21);
  await shot('drizzle');
  await page.waitForFunction(() => window.lb.U.uShower.value > 0.985);
  const t = await clock();
  await shot('pour');
  await measure('rain');
  assert.notEqual(await clock(), t);
  await shot('later');
  await look('table', at(1.605, -11.64), -0.51);
  await change('Travel motion', 'reduced');
  await page.waitForTimeout(300);
  const frozen = await clock();
  await roof('still');
  await walk(at(0, -11.23));
  await look('lantern', at(0, -16), 0.509);
  assert.equal(await clock(), frozen);
  await walk(at(0, -6.12));
  await look('bar', at(0.12, -15.58), 0.176);
  await change('Weather', 'clear');
  await page.waitForFunction(() => window.lb.U.uShower.value < 0.01);
  await shot('bar-clear');
  await change('Weather', 'rain');
  await page.waitForFunction(() => window.lb.U.uShower.value > 0.21);
  await shot('bar-drizzle');
  await arrive(glassRoom.approach, zarzaDoor, ready, true);
  await change('Weather', 'rain');
  await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
  await look('outside', glassRoom.point(0, 12), 0.18);
  await page.waitForFunction(() => !window.scene.getObjectByName('Zarza_Room').visible, undefined, { timeout: 3500 });
  await measure('facing away', false);
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await page.setViewportSize({ width: 375, height: 760 });
  await page.goto(origin + '/?roam=705.57014,-57.57363,-2.89115&camera=first&pitch=0.78&light=day&torch=off');
  const exit = page.getByRole('button', { name: 'Back to Bondgenotenlaan (E)', exact: true });
  await exit.waitFor({ timeout: 18000 });
  assert.equal(await page.getByLabel('Travel motion').inputValue(), 'reduced');
  await change('Weather', 'rain');
  await page.waitForFunction(() => window.lb.U.uShower.value > 0.98);
  const atRest = await clock();
  await shot('phone');
  assert.equal(await clock(), atRest);
  const b = await exit.boundingBox();
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 }],
  });
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForFunction(
    ({ x, z }) => Math.hypot(window.lb.U.uTorch.value.x - x, window.lb.U.uTorch.value.z - z) < 0.28,
    glassRoom.exit,
    { timeout: 5000 },
  );
  assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
    '["Boekarest"]',
    '["Rechtestraat"]',
  ]);
});
