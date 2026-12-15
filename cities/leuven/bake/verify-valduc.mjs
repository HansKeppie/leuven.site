import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { valduc, valducPoint } from '../../../shared/valduc.ts';

const [origin = 'http://localhost:8787', out = '/tmp/leuven-valduc'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const issues = [];
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  p.on('pageerror', (e) => issues.push(e.message));
  p.on('console', (m) => {
    if (/invalid operation|shader error|Shopping streets unavailable|webgl.*error/i.test(m.text()))
      issues.push(m.text());
  });
  await p.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', '"medium"');
  });
  const button = (name) => p.getByRole('button', { name, exact: true });
  const yaw = Math.atan2(7 - valduc.x, 401 - valduc.z);
  await p.goto(origin + '/?roam=7,401,' + yaw, { waitUntil: 'domcontentloaded' });
  await p.waitForSelector('.street-head span:text("Free roam")');
  await p.evaluate(() => {
    const post = window.lb.e.post,
      draw = post.render;
    post.render = function (scene, cam, ...args) {
      window.scene = scene;
      window.cam = cam;
      return draw.call(this, scene, cam, ...args);
    };
  });
  const wait = async () => {
    await p.waitForFunction(
      () =>
        ['Valduc', 'ValducSteen', 'ValducGlas'].every((name) => {
          const o = window.scene?.getObjectByName(name);
          return o?.visible && o.count === 1;
        }) && window.lb.e.city.pending === 0,
    );
  };
  async function aim(point, height) {
    const [dx, dy] = await p.evaluate(
      ({ x, z, height }) => {
        const { position, rotation } = window.cam;
        const a = position.x - x,
          b = position.z - z;
        const angle = Math.atan2(a, b) - rotation.y;
        const pitch = Math.atan2(height - position.y, Math.hypot(a, b));
        return [-Math.atan2(Math.sin(angle), Math.cos(angle)) / 0.004, (rotation.x - pitch) / 0.0036];
      },
      { ...point, height },
    );
    const start = dx > 0 ? 275 : 1125;
    await p.mouse.move(start, 450);
    await p.mouse.down();
    await p.mouse.move(start + dx, 450 + dy, { steps: 5 });
    await p.mouse.up();
    await p.waitForTimeout(320);
  }
  async function view(label) {
    await wait();
    const result = await p.evaluate(
      ({ x, z, base, edge }) => {
        const mesh = window.scene.getObjectByName('Valduc');
        const transform = mesh.matrixWorld.clone();
        mesh.getMatrixAt(0, transform);
        const roof = window.cam.position
          .clone()
          .set(edge.x, base + 9.54, edge.z)
          .project(window.cam);
        return {
          offset: Math.hypot(transform.elements[12] - x, transform.elements[14] - z, transform.elements[13] - base),
          edge: roof.toArray(),
          eye: window.cam.position.toArray(),
        };
      },
      { ...valduc, edge: valducPoint(valduc.width / 2, 0) },
    );
    console.log(label, result);
    await p.screenshot({ path: join(out, label + '.jpg'), quality: 94 });
    assert.ok(result.offset < 0.001);
    assert.ok(
      result.edge.every((n) => Math.abs(n) < 1),
      'Corner outside the view',
    );
    return result;
  }
  await wait();
  await button('Enter church (E)').waitFor();
  await p.keyboard.press('v');
  await p.waitForTimeout(500);
  await aim(valduc, valduc.base + 6.6);
  const steps = await view('steps');
  assert.ok(Math.hypot(steps.eye[0] - 7, steps.eye[2] - 401) < 0.5);
  await aim(valducPoint(5, 0), valduc.base + 6);
  await view('corner');
  await p.locator('.explore').click();
  const panel = p.locator('.bus-planner');
  await panel.locator('summary').click();
  await panel.getByLabel('Line and direction').selectOption({ index: 2 });
  await panel.getByLabel('Boarding stop').selectOption({ label: 'Rector De Somerplein perron C' });
  await panel.getByRole('button', { name: 'Board at this stop' }).click();
  await button('Outside view').waitFor();
  await p.keyboard.press('z');
  await button('Walk to Sint-Michielskerk (F)').waitFor();
  await p.waitForTimeout(400);
  await aim(valducPoint(2, 0), valduc.base + 7);
  const bus = await view('bus-2');
  assert.ok(Math.hypot(bus.eye[0] + 10.35, bus.eye[2] - 402.35) < 2);
  // The headliner masks the roof from the seat. Check the same corner
  // over the bus from the outside camera before getting off.
  await button('Outside view').click();
  await p.mouse.move(350, 480);
  await p.mouse.down();
  await p.mouse.move(875, 353, { steps: 6 });
  await p.mouse.up();
  await p.waitForTimeout(500);
  await view('outside');
  await p.keyboard.press('f');
  await button('Ride board').waitFor();
  await aim(valducPoint(4, 0), valduc.base + 7);
  await view('pavement');
  await p.keyboard.press('h');
  await p.evaluate(({ x, z }) => {
    const post = window.lb.e.post,
      draw = post.render;
    post.render = function (scene, cam, ...args) {
      const top = cam.clone();
      top.position.set(x - 2, 77, z - 5);
      top.up.set(-1, 0, 0);
      top.lookAt(x - 2, 36, z - 5);
      top.updateMatrixWorld(true);
      return draw.call(this, scene, top, ...args);
    };
  }, valduc);
  await p.waitForTimeout(550);
  await p.screenshot({ path: join(out, 'roof.jpg'), quality: 92 });
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
}
