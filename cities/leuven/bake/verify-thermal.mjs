import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { thermals, nearestThermal } from '../../../web/src/game/gliderLift.ts';

const [base = 'http://localhost:8787', out = '/tmp/leuven-thermal'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1220, height: 786 } });
  page.setDefaultTimeout(50000);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (m) => {
    if (/shader error|webgl.*invalid/i.test(m.text())) errors.push(m.text());
  });
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"medium"');
    localStorage.setItem('leuven.flightTips.v1', 'seen');
  });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const settings = page.locator('.roam-options > summary');
  const switcher = page.getByLabel('Show rising air', { exact: true });
  const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 92 });
  const start = async () => {
    await button('Explore').click();
    await button('Paraglide').click();
    await page.locator('.glide-rate').waitFor();
  };
  await page.goto(base + '/?roam=401,104,-2.46', { waitUntil: 'domcontentloaded' });
  await page.locator('.explore:enabled').waitFor();
  await page.evaluate(() => {
    const { e, U } = window.lb;
    const post = e.post,
      render = post.render;
    window.track = [];
    post.render = function (scene, ...args) {
      const result = render.call(this, scene, ...args);
      const cue = (window.cue ??= scene.getObjectByName('Ladeuzeplein rising air'));
      const wing = scene.getObjectByName('Paraglider');
      if (cue && wing?.visible) {
        const { x, y, z } = U.uTorch.value;
        const { x: cx, z: cz } = cue.position;
        window.track.push({
          time: e.time,
          wisp: cue.geometry.attributes.position.getY(0),
          x,
          y,
          z,
          cx,
          cz,
          distance: Math.hypot(x - cx, z - cz),
          bank: wing.getObjectByName('Canopy')?.rotation.z,
          shown: cue.visible,
          rate: parseFloat(document.querySelector('.glide-rate strong').textContent),
        });
      }
      return result;
    };
  });
  await start();
  await page.waitForFunction(() => window.cue?.visible && window.track.at(-1)?.distance < 78);
  await shot('approach');
  await page.waitForFunction(() => window.track.at(-1)?.distance < 22);
  await page.keyboard.down('d');
  await page.waitForFunction(() => Math.abs(window.track.at(-1).bank) > 0.21);
  await shot('turn');
  await page.keyboard.up('d');
  await page.waitForFunction(() => window.track.some((row) => row.distance < 18) && window.track.at(-1).distance > 50);
  const rows = await page.evaluate(() => window.track);
  await writeFile(join(out, 'flight.json'), JSON.stringify(rows));
  const centre = thermals[0];
  const shown = rows.filter((r) => r.shown);
  assert.ok(shown.every((r) => r.cx === centre.x && r.cz === centre.z));
  const first = shown[0];
  const next = shown.find((r) => r.time >= first.time + 2);
  const speed = (next.wisp - first.wisp) / (next.time - first.time);
  assert.ok(Math.abs(speed - nearestThermal(centre).rise) < 0.02);
  const turn = shown.filter((r) => r.distance < centre.r && Math.abs(r.bank) > 0.11 && nearestThermal(r).rise > 4);
  const rising = turn.filter((r) => r.rate > 1);
  const gain = rising.at(-1)?.y - rising[0]?.y;
  console.log({
    speed,
    frames: rows.length,
    turn: turn.length,
    rising: rising.length,
    gain,
    roll: Math.max(...shown.map((r) => Math.abs(r.bank ?? 0))),
    minDistance: Math.min(...shown.map((r) => r.distance)),
  });
  assert.ok(rising.length >= 5 && gain > 0.25);
  assert.ok(shown.some((r) => r.distance > centre.r && r.rate < 0));
  await settings.click();
  await switcher.uncheck();
  await page.waitForFunction(() => !window.cue.visible);
  await settings.click();
  await start();
  await page.waitForFunction(() => window.track.at(-1).distance < 35 && window.track.at(-1).rate > 0);
  assert.equal(await page.evaluate(() => window.cue.visible), false);
  await shot('off');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('.explore:enabled').waitFor();
  await settings.click();
  assert.ok(!(await switcher.isChecked()));
  await switcher.check();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
