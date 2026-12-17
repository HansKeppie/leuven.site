import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

// Change only the render camera, after movement, collision and animation have
// run. Save consecutive game frames, including a sample from each direction.
export async function playerViews(name, check) {
  const [origin = 'http://localhost:8787', out = '/tmp/leuven-' + name] = process.argv.slice(2);
  await mkdir(out, { recursive: true });
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
  const errors = [];
  try {
    async function enter(drop = '419,122,1.82', multiplayer = false, prepare) {
      const page = await browser.newPage({ viewport: { width: 660, height: 720 } });
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => {
        if (/shader error|webgl.*invalid|unavailable/i.test(m.text())) errors.push(m.text());
      });
      await page.addInitScript(({ multiplayer, quality }) => {
        sessionStorage.setItem('lb.force', '1');
        localStorage.setItem('lb.quality', JSON.stringify(quality));
        if (!multiplayer) localStorage.setItem('leuven.multiplayer', 'off');
      }, { multiplayer, quality: process.env.LB_QUALITY || 'medium' });
      await prepare?.(page);
      await page.goto(origin + '/?roam=' + drop, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.street-head span:text("Free roam")');
      await page.keyboard.press('h');
      await page.evaluate(() => {
        const { post, canvas } = window.lb.e,
          draw = post.render;
        const state = (window.trial = { shots: [], frames: 0, detached: 0 });
        post.render = function (scene, cam, ...args) {
          const player = (state.player = scene.getObjectByName('Local player'));
          const board = (state.board = scene.getObjectByName('Leuven · electric longboard'));
          state.scene = scene;
          const pack = player?.getObjectByName('bag');
          if (!player?.visible || (!state.pack && !pack)) return draw.call(this, scene, cam, ...args);
          state.frames++;
          state.pack ??= pack;
          if (!pack?.visible || pack !== state.pack || pack.parent.name !== 'torso') state.detached++;
          state.sample?.(player, board);
          if (!state.queue?.length) return draw.call(this, scene, cam, ...args);
          const angle = state.queue.shift(),
            copy = cam.clone();
          const point = (x, y, z) => player.localToWorld(cam.position.clone().set(x, y, z));
          copy.position.copy(point(Math.sin(angle) * 3.25, 1.04, Math.cos(angle) * 3.25));
          copy.lookAt(point(0, 0.84, 0));
          copy.fov = 40;
          copy.updateProjectionMatrix();
          copy.updateMatrixWorld(true);
          const result = draw.call(this, scene, copy, ...args);
          state.shots.push(canvas.toDataURL('image/jpeg', 0.93));
          return result;
        };
      });
      await page.waitForFunction(() => window.trial.frames >= 4 && window.lb.e.city.pending === 0);
      return page;
    }
    const position = (page) => page.evaluate(() => window.trial.player.position.toArray());
    async function views(page, label) {
      await page.evaluate(() => {
        window.trial.shots = [];
        window.trial.queue = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
      });
      await page.waitForFunction(() => window.trial.shots.length === 4);
      const data = await page.evaluate(() => window.trial.shots);
      for (const [i, view] of ['front', 'left', 'back', 'right'].entries()) {
        await writeFile(join(out, label + '-' + view + '.jpg'), Buffer.from(data[i].split(',')[1], 'base64'));
      }
    }
    await check({ enter, position, views, out });
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
