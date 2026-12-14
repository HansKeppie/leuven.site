import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { campusLocal, campusPoint, driveAngle } from '../../../shared/sportcampus.ts';
import { onSportkotTrack } from '../../../shared/sportkot.ts';

const [origin = 'http://localhost:8787', out = '/tmp/leuven-sportcampus'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (m) => {
    if (/shader error|webgl.*invalid|Sportcampus unavailable/i.test(m.text())) errors.push(m.text());
  });
  await page.addInitScript(() => {
    localStorage.setItem('lb.quality', '"medium"');
    sessionStorage.setItem('lb.force', '1');
  });
  const start = campusPoint(3.835, -31);
  const ahead = Math.PI - driveAngle,
    angle = Math.atan(0.164);
  const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 92 });
  await page.goto(origin + '/?roam=' + [start.x, start.z, ahead - angle].join(','), { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.street-head span:text("Free roam")');
  await page.evaluate(() => {
    const post = window.lb.e.post,
      draw = post.render;
    post.render = function (scene, ...args) {
      window.entrance = scene.getObjectByName('Gymnasium drive');
      return draw.call(this, scene, ...args);
    };
  });
  await page.waitForFunction(
    () => window.entrance?.visible && window.entrance.children.length === 5 && window.lb.e.city.pending === 0,
  );
  const position = async () => {
    const [x, y, z] = await page.evaluate(() => window.lb.U.uTorch.value.toArray());
    return { ...campusLocal(x, z), x, y, z };
  };
  async function reach(distance) {
    const end = Date.now() + 32000;
    let p = await position();
    while (p.v < distance && Date.now() < end) {
      await page.waitForTimeout(35);
      p = await position();
      assert.ok(Math.abs(p.u) < 5, JSON.stringify(p));
    }
    assert.ok(p.v >= distance, 'Stopped before ' + distance + ' at ' + JSON.stringify(p));
    console.log('Passed', distance, 'm at offset', p.u.toFixed(2));
  }
  async function turn(delta) {
    await page.mouse.move(640, 380);
    await page.mouse.down();
    await page.mouse.move(640 - delta / 0.004, 380, { steps: 10 });
    await page.mouse.up();
  }
  async function brake() {
    await page.keyboard.up('w');
    await page.keyboard.down('s');
    await page.getByText('Cycling · 0 km/h', { exact: true }).waitFor();
    await page.keyboard.up('s');
  }
  await page.keyboard.press('c');
  await page.waitForSelector('.street-head span:text("Cycling")');
  await shot('tervuursevest');
  await page.keyboard.down('w');
  await reach(-4);
  await brake();
  await turn(angle);
  await page.keyboard.down('w');
  await reach(26);
  await shot('drive');
  await reach(45);
  await brake();
  await page.keyboard.press('c');
  await page.waitForSelector('.street-head span:text("Free roam")');
  await turn(1.42);
  await shot('cycle-parking');
  await turn(-2.84);
  await shot('gymnasium');
  await turn(1.42);
  await shot('gateway');
  await page.keyboard.down('Shift');
  await page.keyboard.down('w');
  await reach(73);
  await shot('covered');
  await reach(86);
  await page.keyboard.up('w');
  await turn(-0.85);
  await shot('topsporthal');
  await turn(0.85);
  await page.keyboard.down('w');
  await reach(168);
  await page.keyboard.up('w');
  await page.keyboard.up('Shift');
  const finish = await position();
  assert.ok(onSportkotTrack(finish.x, finish.z), JSON.stringify(finish));
  await shot('bend');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
