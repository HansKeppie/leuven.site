import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { dijleWalk } from '../tests/dijleWalk.ts';
import { Path } from '../../../web/src/game/routes.ts';

const [origin = 'http://localhost:8787', out = '/tmp/leuven-dijle'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (m) => {
    if (/shader error|webgl.*invalid|texture image units|too many textures/i.test(m.text())) errors.push(m.text());
  });
  await page.addInitScript(() => {
    localStorage.setItem('lb.quality', '"medium"');
    sessionStorage.setItem('lb.force', '1');
  });
  const lap = new Path(dijleWalk);
  const start = lap.at(0);
  const angle = Math.atan2(start.x - lap.at(4).x, start.z - lap.at(4).z);
  const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 92 });
  await page.goto(origin + '/?roam=' + [start.x, start.z, angle].join(','), { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.street-head span:text("Free roam")');
  await page.waitForFunction(() => window.lb.e.city.pending === 0);
  await page.waitForTimeout(800);

  await page.evaluate(() => {
    const post = window.lb.e.post,
      draw = post.render;
    post.render = function (scene, ...args) {
      window.rails = scene.getObjectByName('Dijle')?.getObjectByName('Leuning');
      if (window.rails) post.render = draw;
      return draw.call(this, scene, ...args);
    };
  });
  await page.waitForFunction(() => window.rails?.isInstancedMesh);
  await shot('trail');
  const position = () =>
    page.evaluate(() => {
      const { x, z } = window.lb.U.uTorch.value;
      return { x, z };
    });
  let yaw = angle;
  async function travel(path, returning) {
    let last = 0,
      error = 0,
      cursor = 720,
      capture = 0,
      moving = false,
      running = false;
    const checks = returning
      ? [
          [24, 'tickets'],
          [78, 'turnstiles'],
          [216, 'south-return'],
          [283, 'weir-return'],
          [355, 'campus-return'],
          [445, 'gymnasium'],
        ]
      : [
          [110, 'drive'],
          [146, 'campus'],
          [218, 'weir'],
          [295, 'south'],
          [444, 'stand'],
          [480, 'bank'],
          [514, 'entrance'],
        ];
    const limit = Date.now() + 320000;
    await page.mouse.move(cursor, 420);
    await page.mouse.down();
    while (last < path.length - 0.45 && Date.now() < limit) {
      const p = await position();
      const { distance, at } = path.nearest(p);
      error = Math.max(error, distance);
      assert.ok(distance < 1.1 && at < last + 6, JSON.stringify({ p, at, distance }));
      last = at;
      const target = path.at(at + 1.5);
      const delta = Math.atan2(p.x - target.x, p.z - target.z) - yaw;
      const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
      if (cursor - turn / 0.004 < 60 || cursor - turn / 0.004 > 1380) {
        await page.mouse.up();
        cursor = turn > 0 ? 1050 : 390;
        await page.mouse.move(cursor, 420);
        await page.mouse.down();
      }
      yaw += turn;
      cursor -= turn / 0.004;
      await page.mouse.move(cursor, 420);
      // Walk all three bridges, the landings and the stadium approach. Jog along the straights.
      const d = returning ? path.length - last : last;
      const jog = (d > 5 && d < 140) || (d > 248 && d < 291) || (d > 323 && d < 440);
      if (jog !== running) {
        if (jog) await page.keyboard.down('Shift');
        else await page.keyboard.up('Shift');
        running = jog;
      }
      if (!moving) {
        await page.keyboard.down('w');
        moving = true;
      }
      if (capture < checks.length && last >= checks[capture][0]) {
        const label = checks[capture++][1];
        await shot(label);
        console.log(label, last.toFixed(2), 'm, deviation', error.toFixed(2));
      }
      await page.waitForTimeout(20);
    }
    await page.mouse.up();
    await page.keyboard.up('w');
    await page.keyboard.up('Shift');
    const end = await position(),
      goal = path.at(path.length);
    assert.ok(Math.hypot(end.x - goal.x, end.z - goal.z) < 1, JSON.stringify({ last, end, goal }));
    assert.equal(capture, checks.length);
    console.log(returning ? 'back' : 'out', last.toFixed(2), 'm, maximum deviation', error.toFixed(2), 'm');
  }
  await travel(lap, false);
  await page.waitForSelector('.street-head strong:text("Den Dreef")');
  await shot('forecourt');
  await travel(new Path([...dijleWalk].reverse()), true);
  await shot('return');
  await page.keyboard.press('h');
  // Inspect the undersides at river level and the complete route from the air.
  for (const [name, eye, target] of [
    ['cycle-water', [-507, 23.34, 1106], [-503, 24.1, 1110]],
    ['weir-water', [-474, 23.38, 1138], [-468, 24.9, 1130]],
    ['south-water', [-442, 23.37, 1185], [-432, 24.8, 1185]],
    ['crossings', [-473, 119, 1149], [-473, 23, 1149]],
    ['bend', [-498, 115, 1290], [-498, 23, 1290]],
  ]) {
    await page.evaluate(
      ({ eye, target }) => {
        const post = window.lb.e.post;
        post.originalRender ??= post.render;
        post.render = function (scene, cam, ...args) {
          const view = cam.clone();
          view.position.set(...eye);
          if (eye[1] > 100) view.up.set(0, 0, -1);
          view.lookAt(...target);
          view.updateMatrixWorld(true);
          return post.originalRender.call(this, scene, view, ...args);
        };
      },
      { eye, target },
    );
    await page.waitForTimeout(390);
    await shot(name);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
