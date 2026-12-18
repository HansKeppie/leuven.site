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
const postcard = process.argv.includes('--postcard');
async function printCard(page, shot, tap) {
  const view = () =>
    page.evaluate(() => [...window.cam.position.toArray(), window.cam.rotation.x, window.cam.rotation.y]);
  const start = await view();
  const open = async () => {
    if (tap) await tap(button(page, 'Take postcard (P)'));
    else await page.keyboard.press('p');
    await page.getByLabel('Postcard caption').waitFor({ timeout: 4000 });
  };
  await open();
  const caption = page.getByLabel('Postcard caption');
  const stamp = page.getByRole('checkbox', { name: 'Café postmark' });
  const picture = page.locator('.postcard-preview canvas');
  const parts = () =>
    picture.evaluate((canvas) => {
      const c = canvas.getContext('2d');
      const y = canvas.height - Math.ceil(canvas.width * 0.14);
      function fingerprint(x, y, width, height) {
        const data = c.getImageData(x, y, width, height).data;
        let hash = 0;
        for (let i = 0; i < data.length; i += 4) hash = (hash * 31 + data[i]) | 0;
        return hash;
      }
      const split = Math.round(canvas.width * 0.825);
      const stamp = c.getImageData(
        split,
        y + Math.ceil(canvas.width * 0.012),
        canvas.width - split,
        canvas.height - y,
      ).data;
      let coffee = 0;
      for (let i = 3; i < stamp.length; i += 4) if (stamp[i] && stamp[i - 2] < 162) coffee++;
      return {
        image: fingerprint(0, 0, canvas.width, y),
        label: fingerprint(0, y, split, canvas.height - y),
        stamp: coffee,
      };
    });
  assert.ok(await stamp.isChecked());
  const initial = await parts();
  await caption.fill('Nog één koffie op het plein?');
  const written = await parts();
  assert.equal(written.image, initial.image);
  assert.notEqual(written.label, initial.label);
  assert.ok(written.stamp > 8 && initial.stamp > 8);
  const panel = page.locator('.postcard-preview');
  assert.ok(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
  await shot(tap ? 'card-phone' : 'card');
  if (tap) await tap(stamp);
  else await stamp.uncheck();
  const plain = await parts();
  assert.equal(plain.image, written.image);
  assert.equal(plain.stamp, 0);
  if (!tap) await stamp.check();
  const file = page.waitForEvent('download', { timeout: 5000 });
  const save = button(page, 'Save postcard');
  if (tap) await tap(save);
  else await save.click();
  const download = await file;
  assert.equal(download.suggestedFilename(), 'leuven-de-werf.jpg');
  await download.saveAs(process.argv[3] + (tap ? '/phone-print.jpg' : '/print.jpg'));
  const close = button(page, 'Back to game');
  if (tap) await tap(close);
  else await page.keyboard.press('Escape');
  await panel.waitFor({ state: 'hidden', timeout: 3000 });
  await open();
  assert.equal(await caption.inputValue(), '');
  assert.ok(await stamp.isChecked());
  await close.click();
  await page.waitForTimeout(300);
  const restored = await view();
  assert.ok(
    start.every((v, i) => Math.abs(v - restored[i]) < 0.001),
    JSON.stringify([start, restored]),
  );
  await button(page, 'Stand up (E)').waitFor();
  console.log('Caption, stamp, original photo, download, retry and pose', tap ? 'touch' : 'keyboard');
}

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
  if (postcard) await printCard(page, shot);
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
    if (postcard) await printCard(page, shot, tap);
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
    await page.waitForTimeout(520);
    if (postcard) await printCard(page, shot, tap);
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
  if (postcard) {
    await page.keyboard.press('p');
    await button(page, 'Save postcard').waitFor();
    assert.ok(await page.getByLabel('Postcard caption').isHidden());
    await button(page, 'Back to game').click();
  }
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
