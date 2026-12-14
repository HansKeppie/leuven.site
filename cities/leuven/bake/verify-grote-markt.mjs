import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

import { fountainView, hotelApproach, hotelSeats, tafelrondView } from '../../../shared/groteMarkt.ts';

const [origin = 'http://localhost:8787', output = '/tmp/leuven-grote-markt'] = process.argv.slice(2);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const issues = [];
async function setup(touch = false) {
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1440, height: 890 },
    isMobile: touch,
    hasTouch: touch,
  });
  page.setDefaultTimeout(45000);
  page.on('pageerror', (e) => issues.push(e.message));
  page.on('console', (m) => {
    if (/invalid operation|shader error|unavailable|could not load pedestrian|webgl.*error/i.test(m.text()))
      issues.push(m.text());
  });
  page.on('response', (r) => {
    if (r.status() >= 400 && new URL(r.url()).pathname.startsWith('/game/')) issues.push(r.url());
  });
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', '"medium"');
  });
  const { x, z, yaw } = touch ? fountainView : { x: 95, z: 73, yaw: 2.22 };
  await page.goto(origin + '/?roam=' + [x, z, yaw].join(','), { waitUntil: 'domcontentloaded' });
  await page.locator('.street-head span').waitFor();
  await page.evaluate(() => {
    const post = window.lb.e.post;
    const render = post.render;
    post.render = function (scene, cam, ...args) {
      window.scene = scene;
      window.camera = cam;
      return render.call(this, scene, cam, ...args);
    };
  });
  await page.waitForFunction(
    () =>
      window.scene?.getObjectByName('Grote Markt')?.visible &&
      window.scene.getObjectByName('Tafelrond')?.position.y > 27 &&
      window.scene.getObjectByName('Brouwershuis')?.position.y > 26 &&
      window.scene.getObjectByName('Onthaal')?.position.y > 27,
  );
  return page;
}
const button = (p, name) => p.getByRole('button', { name, exact: true });
const position = (p) => p.evaluate(() => window.lb.U.uTorch.value.toArray().slice(0, 3));
async function shot(p, name) {
  await p.waitForFunction(() => window.lb.e.city.pending === 0);
  await p.waitForTimeout(475);
  console.log(name, await position(p), await p.locator('.street-head').innerText());
  await p.screenshot({ path: join(output, name + '.jpg'), quality: 94 });
}

async function near(p, point) {
  await p.waitForFunction(({ x, z }) => {
    const loc = window.lb.U.uTorch.value;
    return Math.hypot(x - loc.x, z - loc.z) < 0.15;
  }, point);
}
async function checkSeat(p, touch) {
  await near(p, hotelApproach);
  const seat = button(p, 'Take a seat (E)');
  await seat.waitFor();
  if (touch) await seat.tap();
  else await p.keyboard.press('e');
  await button(p, 'Stand up (E)').waitFor();
  await near(
    p,
    hotelSeats.find((s) => s.reserved && s.x > 97),
  );
  await shot(p, touch ? 'mobile-seat' : 'seat');
  if (touch) await button(p, 'Stand up (E)').tap();
  else await p.keyboard.press('e');
  await near(p, hotelApproach);
}
try {
  const p = await setup();
  await shot(p, 'welcome');
  const counts = await p.evaluate(() => {
    const list = window.scene.getObjectByName('Grote Markt').children;
    return ['Linnen', 'Buxus'].map((key) => list.filter((o) => o.name === key && o.position.y > 27).length);
  });
  assert.deepEqual(counts, [4, 4]);
  await p.locator('.explore').click();
  await button(p, 'Fonske & Tafelrond').click();
  await near(p, fountainView);
  await button(p, 'Tafelrond (E)').waitFor();
  await p.waitForFunction(() => window.scene.getObjectByName('Fonske water')?.visible);
  await shot(p, 'fonske');
  const phase = () =>
    p.evaluate(
      () => window.scene.getObjectByName('Fonske water').children.find((o) => o.isInstancedMesh).instanceMatrix.version,
    );
  const before = await phase();
  await p.keyboard.press('v');
  await shot(p, 'fountain');
  assert.ok((await phase()) > before);
  await p.keyboard.press('e');
  await near(p, tafelrondView);
  await p.waitForFunction(() => !window.scene.getObjectByName('Fonske water').visible);
  await shot(p, 'tafelrond');
  await p.keyboard.press('l');
  await p.keyboard.press('l');
  await p.waitForFunction(() => window.lb.U.uHour.value === 0);
  await shot(p, 'night');
  await p.keyboard.press('l');
  await p.keyboard.press('l');
  await p.keyboard.press('z');
  await near(p, fountainView);
  await p.keyboard.press('z');
  await checkSeat(p, false);
  await p.close();
  const phone = await setup(true);
  await shot(phone, 'mobile-fonske');
  await button(phone, 'Tafelrond (E)').tap();
  await near(phone, tafelrondView);
  await shot(phone, 'mobile-gable');
  await button(phone, 'Terrace (E)').tap();
  await checkSeat(phone, true);
  await phone.close();
  assert.deepEqual(issues, []);
  console.log('Grote Markt, fountain, terrace and touch controls passed');
} finally {
  await browser.close();
}
