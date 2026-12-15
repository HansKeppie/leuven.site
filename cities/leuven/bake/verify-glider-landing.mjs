import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { eastPoint } from '../../../shared/ladeuzeRoof.ts';
import { playableGrid } from '../tests/playableGrid.ts';
import { canResume } from '../../../web/src/game/returnPoint.ts';
import { clearPath } from '../../../shared/game.ts';

const [base = 'http://localhost:8787', out = '/tmp/leuven-glider-landing', short] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const courtyard = eastPoint(24, 24);
const river = { x: -158, z: 12 };
const nav = playableGrid();
assert.ok(!nav.positionOpen(courtyard) && !nav.positionOpen(river));
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
const page = await browser.newPage({ viewport: { width: 1010, height: 687 } });
page.setDefaultTimeout(155000);
page.on('pageerror', (err) => errors.push(err.message));
try {
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.motion.v1', 'full');
    localStorage.setItem('leuven.flightTips.v1', 'seen');
    localStorage.setItem('lb.quality', '"mini"');
  });
  await page.goto(base + '/?roam=401,104,-2.46', { waitUntil: 'domcontentloaded' });
  await page.locator('.explore:enabled').waitFor();
  await page.evaluate(
    ({ route, short }) => {
      const { e, U } = window.lb;
      const buttons = Array.from({ length: 16 }, () => ({ pressed: false }));
      const pad = { index: 0, connected: true, mapping: 'standard', buttons, axes: [0, 0, 0, 0] };
      const flight = (window.testFlight = { rows: [], leg: 0, done: false });
      const post = e.post,
        render = post.render;
      let marker,
        climbUntil = 0;
      post.render = function (scene, ...args) {
        marker ??= scene.getObjectByName('Glider touchdown');
        return render.call(this, scene, ...args);
      };
      let last = e.time,
        heading = 1.31;
      navigator.getGamepads = () => {
        const dt = e.time - last;
        last = e.time;
        if (document.querySelector('.glide-rate')?.hidden || !document.hasFocus()) {
          // Release the stick and descent button on touchdown, before the
          // next frame interprets them as walking backwards and sprinting.
          pad.axes.fill(0);
          buttons[2].pressed = buttons[4].pressed = false;
          return [pad];
        }
        const { x, y: eye, z } = U.uTorch.value;
        const y = eye - 1.43;
        const leg = flight.leg;
        const target = route[leg];
        const distance = Math.hypot(target.x - x, target.z - z);
        const yaw = Math.atan2(x - target.x, z - target.z);
        const turn = Math.min(1, Math.max(-1, Math.atan2(Math.sin(heading - yaw), Math.cos(heading - yaw)) * 3));
        pad.axes[2] = turn ? Math.sign(turn) * (0.18 + 0.82 * Math.abs(turn)) : 0;
        heading -= turn * 1.68 * dt;
        const square = leg === route.length - 1;
        const descending = square && (short || x > 373);
        pad.axes[1] = descending ? 1 : -1;
        const spot = marker?.visible ? { x: marker.position.x, z: marker.position.z } : undefined;
        const row = {
          x,
          y,
          z,
          leg,
          distance,
          spot,
          time: e.time,
          label: document.querySelector('.glide-rate span').textContent,
        };
        if (spot && !climbUntil && descending) climbUntil = e.time + 1.25;
        const abort = e.time < climbUntil;
        buttons[2].pressed = abort || (!descending && y < 50 && distance > 60);
        buttons[4].pressed = !abort && (descending || (!square && y > 55) || (!square && distance < 44));
        flight.rows.push({ ...row, abort });
        if (!square && distance < 3) flight.leg++;
        return [pad];
      };
    },
    { route: short ? [{ x: 290, z: 143 }] : [courtyard, river, { x: 490, z: 157 }], short: !!short },
  );
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  await page.getByRole('button', { name: 'Paraglide', exact: true }).click();
  await page.locator('.glide-rate').waitFor();
  const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 90 });
  if (!short)
    for (const [leg, name] of ['courtyard', 'river'].entries()) {
      await page.waitForFunction((i) => window.testFlight.rows.some((r) => r.leg === i && r.distance < 16), leg);
      await shot(name);
      console.log('Passed', name);
    }
  await page.waitForFunction(() => window.testFlight.rows.some((r) => r.abort));
  await page.waitForFunction(() => window.testFlight.rows.at(-1)?.spot && !window.testFlight.rows.at(-1)?.abort);
  // The actual pin is a pseudo-element on a zero-size projection anchor.
  await page.waitForFunction(
    () => {
      const pin = document.querySelector('.landing-pin');
      return !pin.hidden && getComputedStyle(pin, '::before').width === '20px';
    },
    undefined,
    { timeout: 5000 },
  );
  await shot('preview');
  await page
    .locator('.glide-rate span')
    .filter({ hasText: / m\s+·\s+Landing$/ })
    .waitFor({ timeout: 10000 });
  await shot('final');
  await page.locator('.glide-rate').waitFor({ state: 'hidden', timeout: 12000 });
  assert.equal(await page.locator('.landing-pin').evaluate((pin) => pin.hidden), true);
  const rows = await page.evaluate(() => window.testFlight.rows);
  const approved = rows.filter((r) => r.spot);
  const abort = rows.filter((r) => r.abort);
  assert.ok(abort.length > 2 && abort.slice(1).every((r) => !r.spot));
  if (!short)
    for (const i of [0, 1]) {
      const over = rows.filter((r) => r.leg === i && r.distance < 6);
      assert.ok(over.length > 0 && over.every((r) => !r.spot));
    }
  for (const row of approved) {
    assert.ok(canResume(nav, row.spot));
    assert.ok(clearPath(nav, row, row.spot));
  }
  const last = approved.at(-1).spot;
  const landed = await page.evaluate(() => {
    const { x, z } = window.lb.U.uTorch.value;
    return { x, z };
  });
  const error = Math.hypot(landed.x - last.x, landed.z - last.z);
  console.log({ approved: approved.length, aborted: abort.length, landed, error });
  assert.ok(error < 0.1);
  assert.deepEqual(errors, []);
} finally {
  const track = await page.evaluate(() => window.testFlight?.rows).catch(() => null);
  if (track?.length) {
    console.log('Last', track.at(-1));
    await writeFile(join(out, 'track.json'), JSON.stringify(track));
  }
  await browser.close();
}
