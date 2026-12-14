import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

import { innoView } from '../../../web/src/game/wardrobe.ts';
import { fountainView } from '../../../shared/groteMarkt.ts';

const [origin = 'http://localhost:8787', output = '/tmp/leuven-winkelstraten'] = process.argv.slice(2);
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
  const { x, z, yaw } = touch ? innoView : { x: 306, z: -57.1, yaw: 1.14 };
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
  await page.waitForFunction(() =>
    ['InnoWest', 'InnoEntrance', 'InnoEast', 'Boog', 'Kroonlijst'].every(
      (id) => window.scene?.getObjectByName('Leuven winkelstraten')?.getObjectByName(id)?.visible,
    ),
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

const enter = 'Try on jackets (E)';
const panel = '.fitting-room[open]';
const saved = (p) => p.evaluate(() => localStorage.getItem('leuven.jacket'));
async function preview(p) {
  await p.locator(panel).waitFor();
  await p.waitForFunction(() => window.scene.getObjectByName('Paskamer')?.visible && window.camera.fov < 46.5);
  await p.evaluate(() => {
    const room = window.scene.getObjectByName('Paskamer');
    const person = window.scene.children.find(
      (q) => q !== room && q.visible && q.position.distanceTo(room.position) < 0.01,
    );
    window.avatar = person;
    person.traverse((m) => {
      if (m.material?.name === 'Cotton work coat') window.coat = m;
    });
  });
  assert.ok(await p.evaluate(() => window.coat?.isMesh));
}
async function checkLayout(p) {
  const area = await p.locator(panel).boundingBox(),
    { width, height } = p.viewportSize();
  assert.ok(area.x >= 0 && area.y >= 0 && area.x + area.width <= width + 1 && area.y + area.height <= height + 1);
  assert.ok(
    await p.evaluate(() => {
      const el = document.querySelector('.fitting-room');
      const r = el.getBoundingClientRect();
      const foot = window.avatar.position.clone().project(window.camera);
      const head = window.avatar.position.clone();
      head.y += 1.88;
      head.project(window.camera);
      return (
        el.scrollHeight <= el.clientHeight + 1 &&
        head.y < 1 &&
        foot.y > -1 &&
        (innerWidth <= innerHeight
          ? (1 - foot.y) * innerHeight * 0.5 < r.top
          : (1 + foot.x) * innerWidth * 0.5 < r.left)
      );
    }),
    'fitting room controls or preview clipped',
  );
}
try {
  const p = await setup();
  await p.keyboard.press('v');
  await shot(p, 'diest');
  await p.locator('.explore').click();
  await button(p, 'Try on jackets · INNO').click();
  await near(p, innoView);
  await button(p, enter).waitFor();
  await shot(p, 'inno');
  await p.keyboard.press('h');
  await p.keyboard.press('e');
  await preview(p);
  await checkLayout(p);
  const old = await p.evaluate(() => window.coat.material.uuid);
  await p.keyboard.press('2');
  await p.waitForFunction((id) => window.coat.material.uuid !== id, old);
  await shot(p, 'bordeaux');
  await p.keyboard.press('ArrowLeft');
  await p.waitForFunction(() => window.avatar.rotation.y < -0.42);
  await p.keyboard.press('Escape');
  await p.keyboard.press('h');
  await button(p, enter).waitFor();
  assert.equal(await saved(p), null);
  assert.equal(await p.evaluate(() => window.coat.material.uuid), old);
  await p.keyboard.press('e');
  await preview(p);
  await p.keyboard.press('4');
  await shot(p, 'saffron');
  await p.keyboard.press('Enter');
  await button(p, enter).waitFor();
  assert.equal(await saved(p), '5');
  await p.keyboard.press('v');
  await shot(p, 'wear');
  await p.locator('.roam-options > summary').click();
  await p.getByLabel('Resolution', { exact: true }).selectOption('mini');
  await p.locator('.roam-options > summary').click();
  await p.waitForFunction(() => window.lb.e.quality === 'mini');
  assert.ok(await p.evaluate(() => window.scene.getObjectByName('InnoEntrance')?.visible));
  await shot(p, 'reduced');
  await p.reload({ waitUntil: 'domcontentloaded' });
  await button(p, enter).waitFor();
  await p.keyboard.press('e');
  await p.locator(panel).waitFor();
  assert.equal(await p.locator('.jacket-title strong').innerText(), 'Saffron');
  await button(p, 'Cancel').click();
  await p.keyboard.press('z');
  await near(p, fountainView);
  await p.close();
  const phone = await setup(true);
  await button(phone, enter).tap();
  await preview(phone);
  await button(phone, 'Sage').tap();
  await checkLayout(phone);
  await shot(phone, 'portrait');
  await phone.setViewportSize({ width: 320, height: 568 });
  await phone.waitForFunction(() => window.camera.aspect > 0.55);
  await checkLayout(phone);
  await shot(phone, 'compact');
  await button(phone, 'Turn around').tap();
  await phone.waitForFunction(() => window.avatar.rotation.y > 3);
  await phone.setViewportSize({ width: 844, height: 390 });
  await phone.waitForFunction(() => window.camera.aspect > 2);
  await checkLayout(phone);
  await shot(phone, 'landscape');
  await button(phone, 'Wear jacket').tap();
  await button(phone, enter).waitFor();
  assert.equal(await saved(phone), '9');
  await near(phone, innoView);
  await phone.close();
  assert.deepEqual(issues, []);
  console.log('Shopping streets, fitting room, camera, jacket persistence, resolution and touch controls passed');
} finally {
  await browser.close();
}
