import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

// Exercise the built game through free roam controls. Only the final
// overhead photograph uses a camera outside normal street play.
export async function streetWalk(name, check) {
  const [origin = 'http://localhost:8787', out = '/tmp/leuven-' + name] = process.argv.slice(2);
  await mkdir(out, { recursive: true });
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (m) => {
      if (/shader error|webgl.*invalid|unavailable/i.test(m.text())) errors.push(m.text());
    });
    const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 94 });
    await page.addInitScript(() => {
      sessionStorage.setItem('lb.force', '1');
      localStorage.setItem('lb.quality', window.name === 'small' ? '"mini"' : '"medium"');
    });
    const bearing = (p, q) => Math.atan2(p.x - q.x, p.z - q.z);

    let yaw, pitch;
    async function arrive(start, facing, ready, small = false, label = 'Free roam') {
      yaw = bearing(start, facing);
      await page.evaluate((small) => {
        window.name = small ? 'small' : '';
      }, small);
      await page.goto(origin + '/?roam=' + [start.x, start.z, yaw], { waitUntil: 'domcontentloaded' });
      await page.locator('.street-head span').filter({ hasText: label }).first().waitFor();
      await page.evaluate(() => {
        const post = window.lb.e.post,
          draw = post.render;
        post.render = function (scene, cam, ...args) {
          window.scene = scene;
          window.cam = cam;
          return draw.call(this, scene, cam, ...args);
        };
      });

      await page.waitForFunction(() => window.scene && window.lb.e.city.pending === 0);
      if (ready) await page.waitForFunction(ready);
      await page.keyboard.press('v');
      await page.keyboard.press('h');
      await page.waitForTimeout(500);
      pitch = await page.evaluate(() => window.cam.rotation.x);
    }
    const position = () =>
      page.evaluate(() => {
        const { x, z } = window.lb.U.uTorch.value;
        return { x, z };
      });
    async function aim(to, height = 0) {
      const delta = bearing(await position(), to) - yaw;
      const dx = Math.round(Math.atan2(Math.sin(delta), Math.cos(delta)) / 0.004),
        dy = Math.round((height - pitch) / 0.0036);
      // Split long turns so each drag starts on the street even on a phone.
      const { width, height: screenHeight } = page.viewportSize();
      const parts = Math.max(1, Math.ceil(Math.abs(dx) / (width * .71)), Math.ceil(Math.abs(dy) / (screenHeight * .56)));
      for (let i = 0; i < parts; i++) {
        const partX = Math.round(dx*(i+1)/parts) - Math.round(dx*i/parts);
        const partY = Math.round(dy*(i+1)/parts) - Math.round(dy*i/parts);
        const x = Math.round((width + partX) / 2);
        const y = Math.round((screenHeight + partY) / 2) - 10;
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x - partX, y - partY);
        await page.mouse.up();
      }
      yaw += dx * 0.004;
      pitch += dy * 0.0036;
    }
    async function walk(to) {
      const distance = (p) => Math.hypot(p.x - to.x, p.z - to.z);
      let p = await position();
      const deadline = Date.now() + 7000 + distance(p) * 1120;
      while (distance(p) > 0.27 && Date.now() < deadline) {
        await aim(to);
        const heading = yaw;
        await page.keyboard.down('w');
        try {
          await page.waitForFunction(
            ({ x, z, heading }) => {
              const p = window.lb.U.uTorch.value;
              const dx = p.x - x,
                dz = p.z - z;
              return (
                Math.hypot(dx, dz) < 0.25 ||
                Math.abs(dx * Math.cos(heading) - dz * Math.sin(heading)) > 0.18 ||
                dx * Math.sin(heading) + dz * Math.cos(heading) < 0
              );
            },
            { ...to, heading },
            { timeout: Math.max(1000, deadline - Date.now()) },
          );
        } catch (e) {
          await shot('blocked');
          console.error('Walk stopped', await position(), 'towards', to, 'bearing', heading);
          throw e;
        } finally {
          await page.keyboard.up('w');
        }
        p = await position();
      }
      assert.ok(Math.hypot(p.x - to.x, p.z - to.z) < 0.44, JSON.stringify(p));
      console.log('walked to', p.x.toFixed(2), p.z.toFixed(2));
    }
    async function look(name, to, height) {
      await aim(to, height);
      await page.waitForTimeout(450);
      await shot(name);
    }

    async function overhead({ x, z }, height = 100, angle = 0) {
      await page.evaluate(
        ({ x, z, height, angle }) => {
          const post = window.lb.e.post,
            draw = post.render;
          post.render = function (scene, cam, ...args) {
            const o = cam.clone();
            o.position.set(x, height, z);
            o.up.set(Math.sin(angle), 0, -Math.cos(angle));
            o.lookAt(x, height - 50, z);
            o.updateMatrixWorld(true);
            return draw.call(this, scene, o, ...args);
          };
        },
        { x, z, height, angle },
      );
      await page.waitForTimeout(670);
      await shot('overhead');
    }
    // Disembarking aligns the camera with the bus. Read the new bearing
    // before applying mouse input for the rest of the walk.
    async function syncAim() {
      [yaw, pitch] = await page.evaluate(() => [window.cam.rotation.y, window.cam.rotation.x]);
    }
    await check({ page, arrive, walk, aim, position, shot, look, overhead, syncAim });
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
