import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { werf } from '../../../shared/fittedFronts.ts';
import { deWerf } from '../../../shared/werf.ts';
import { windowSeats } from '../../../shared/werfSeats.ts';

const origin = process.argv[2] ?? 'http://localhost:8787';
const local = new URL(origin).protocol !== 'https:' && process.env.SOLO !== '1';
const seat = windowSeats[5];
const start = deWerf.approach;
const button = (page, name) => page.getByRole('button', { name, exact: true });
const ready = () => window.scene?.getObjectByName('Werf_Room');
await streetWalk('Window seat', async ({ page, arrive, walk, aim, syncAim, position, shot }) => {
  await page.addInitScript((local) => {
    localStorage.setItem('leuven.multiplayer', local ? 'on' : 'off');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
  }, local);
  if (!local) {
    await page.route('**/*', (route) => {
      const req = route.request(),
        url = new URL(req.url());
      if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
      return route.continue();
    });
    await page.context().routeWebSocket('**/*', (socket) => socket.close());
  }
  await arrive(start, werf, ready, true);
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  await page.keyboard.press('h');
  await button(page, 'Enter De Werf (E)').waitFor();
  await page.keyboard.press('e');
  await button(page, 'Back to Hogeschoolplein (E)').waitFor();
  await syncAim();
  await walk(deWerf.point(-0.78, -1.84));
  await aim(seat, -0.34);
  const sit = button(page, 'Window seat (E)'),
    stand = button(page, 'Stand up (E)');
  await sit.waitFor({ timeout: 4000 });
  const aisle = await position();
  const level = () => page.evaluate(() => window.cam.position.y);
  const height = await level();
  await page.keyboard.press('e');
  await stand.waitFor({ timeout: 4000 });
  await page.waitForTimeout(550);
  assert.ok(Math.abs((await level()) - height + 0.49) < 0.02);
  await shot('window');
  await syncAim();
  await aim(werf, 0);
  await page.keyboard.down('w');
  await page.waitForTimeout(450);
  await page.keyboard.up('w');
  const seated = await position();
  assert.ok(Math.hypot(seated.x - seat.x, seated.z - seat.z) < 0.01);
  await page.keyboard.press('e');
  await sit.waitFor({ timeout: 4000 });
  const returned = await position();
  assert.ok(Math.hypot(returned.x - aisle.x, returned.z - aisle.z) < 0.01);
  await page.setViewportSize({ width: 375, height: 760 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  async function tap(control) {
    const box = await control.boundingBox();
    assert.ok(box && box.x >= 0 && box.x + box.width <= 375 && box.y + box.height <= 760);
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2, id: 1 }],
    });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  await tap(sit);
  await stand.waitFor({ timeout: 4000 });
  await shot('phone');
  if (local) {
    const other = await page
      .context()
      .browser()
      .newPage({ viewport: { width: 800, height: 720 } });
    await other.addInitScript(() => {
      sessionStorage.setItem('lb.force', '1');
      localStorage.setItem('lb.quality', '"mini"');
      localStorage.setItem('leuven.multiplayer', 'on');
    });
    await other.goto(origin + '/?roam=' + [start.x, start.z, werf.yaw] + '&camera=first');
    await button(other, 'Enter De Werf (E)').click();
    await button(other, 'Back to Hogeschoolplein (E)').waitFor();
    await other.keyboard.down('a');
    try {
      await other.waitForFunction(
        ({ x, z, yaw }) => {
          const p = window.lb.U.uTorch.value;
          return (p.x - x) * Math.cos(yaw) - (p.z - z) * Math.sin(yaw) < -0.5;
        },
        werf,
        { timeout: 5000 },
      );
    } finally {
      await other.keyboard.up('a');
    }
    await other.mouse.move(620, 380);
    await other.mouse.down();
    await other.mouse.move(230, 380);
    await other.mouse.up();
    const taken = button(other, 'Seat taken');
    await taken.waitFor({ timeout: 6000 });
    assert.ok(await taken.isDisabled());
    await other.screenshot({ path: process.argv[3] + '/guest.jpg' });
    await page.waitForTimeout(550);
    await tap(stand);
    await stand.waitFor({ state: 'hidden', timeout: 4000 });
    const free = await position();
    assert.ok(Math.hypot(free.x - aisle.x, free.z - aisle.z) > 0.53);
    assert.ok(deWerf.visit(free)?.inside);
    await button(other, 'Window seat (E)').waitFor({ timeout: 5000 });
    await other.keyboard.press('e');
    await button(other, 'Stand up (E)').waitFor({ timeout: 4000 });
    await other.close();
    console.log('Second visitor saw occupied seat, blocked the aisle and sat after release');
  } else {
    await tap(stand);
    await sit.waitFor({ timeout: 4000 });
  }
  await page.waitForTimeout(540);
  await syncAim();
  await aim(werf);
  await page.waitForTimeout(290);
  await shot('exit');
  await button(page, 'Back to Hogeschoolplein (E)').click({ timeout: 4000 });
  await button(page, 'Enter De Werf (E)').waitFor();
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false });
  for (const point of [aisle, seat]) {
    const yaw = Math.atan2(aisle.x - seat.x, aisle.z - seat.z);
    await page.goto(origin + '/?roam=' + [point.x, point.z, yaw] + '&camera=first');
    await sit.waitFor({ timeout: 16000 });
    const reopened = await position();
    assert.ok(deWerf.visit(reopened)?.inside);
    if (point === aisle) assert.ok(Math.hypot(reopened.x - aisle.x, reopened.z - aisle.z) < 0.01);
    console.log('Location link opened at', deWerf.local(reopened));
    await shot(point === aisle ? 'reopened' : 'beside');
  }
  assert.equal(await page.evaluate(() => localStorage['leuven.stamps']), '["Boekarest"]');
  console.log('Sat, looked outside, stood, repeated on touch and left with saved stamps');
});
