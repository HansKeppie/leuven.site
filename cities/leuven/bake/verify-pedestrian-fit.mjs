import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

// Compare exact poses. Capture the player's skeleton twice on each frame,
// borrowing only geometry from a broad pedestrian in the station crowd.
await streetWalk('pedestrian-fit', async ({ page, arrive, position }) => {
  const out = process.argv[3] ?? '/tmp/leuven-pedestrian-fit';
  await mkdir(out, { recursive: true });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await arrive({ x: 974, z: -141.75 }, { x: 957, z: -134 }, () =>
    window.scene.children.some(
      (o) => o.name === 'walking' && o.getObjectByName('shirt')?.geometry.name === 'Broad fit',
    ),
  );
  if (!(await page.evaluate(() => window.scene.getObjectByName('Local player').visible)))
    await page.keyboard.press('v');
  await page.waitForFunction(() => window.scene.getObjectByName('Local player').visible);
  await page.evaluate(() => {
    const e = window.lb.e,
      post = e.post,
      draw = post.render;
    e.manual = true;
    const source = window.scene.children.find(
      (o) => o.name === 'walking' && o.getObjectByName('shirt')?.geometry.name === 'Broad fit',
    );
    const actor = window.scene.getObjectByName('Local player');
    const cloth = ['shirt', 'Tailored_fittings', 'manpants'].map((name) => {
      const mesh = actor.getObjectByName(name);
      return { mesh, cuts: [mesh.geometry, source.getObjectByName(name).geometry] };
    });
    let clock = performance.now();
    const sheet = document.createElement('canvas'),
      ctx = sheet.getContext('2d');
    sheet.width = 4 * 300;
    sheet.height = 3 * 450;
    let col;
    const canvas = Array.from(document.querySelectorAll('canvas')).sort((a, b) => b.width - a.width)[0];
    post.render = function (scene, cam, ...args) {
      if (col === undefined) return;
      if (!actor.visible) throw new Error('lost player');
      // Preserve actor simulation while keeping passing commuters
      // between the lens and the player out of these fitting photographs.
      const passing = scene.children.filter(
        (o) => o.visible && /^(walking|cycling|Bus |driving)/.test(o.name) && o.position.distanceTo(actor.position) < 9,
      );
      for (const other of passing) other.visible = false;
      const view = cam.clone(),
        target = actor.position.clone();
      target.y += 0.94;
      view.fov = 39;
      view.updateProjectionMatrix();
      for (let side = 0; side < 2; side++) {
        const a = actor.rotation.y + side * Math.PI * 0.43;
        view.position.copy(target);
        view.position.x += Math.sin(a) * 3.1;
        view.position.z += Math.cos(a) * 3.1;
        view.lookAt(target);
        view.updateMatrixWorld(true);
        for (let k = 0; k < 2; k++) {
          for (const { mesh, cuts } of cloth) mesh.geometry = cuts[k];
          const bag = actor.getObjectByName('bag');
          const scale = bag.scale.clone();
          if (k) bag.scale.set(1.18 * scale.x, scale.y, 1.28 * scale.z);
          draw.call(this, scene, view, ...args);
          bag.scale.copy(scale);
          const h = canvas.height,
            w = (h * 2) / 3;
          ctx.drawImage(canvas, (canvas.width - w) / 2, 0, w, h, (side * 2 + k) * 300, col * 450, 300, 450);
        }
      }
      for (const { mesh, cuts } of cloth) mesh.geometry = cuts[0];
      for (const other of passing) other.visible = true;
    };
    window.sample = (frames, row) => {
      for (let i = 0; i < frames; i++) {
        col = i === frames - 1 ? row : undefined;
        e.frame(1 / 60, (clock += 1000 / 60));
      }
      return row === 2 ? sheet.toDataURL('image/jpeg', 0.95) : null;
    };
  });
  for (const [mode, keys] of [
    ['idle', []],
    ['walk', ['w']],
    ['run', ['Shift', 'w']],
  ]) {
    for (const key of keys) await page.keyboard.down(key);
    const start = await position();
    for (let i = 0; i < 3; i++) {
      const data = await page.evaluate((i) => window.sample(i === 0 ? 32 : 8, i), i);
      if (data) await writeFile(join(out, mode + '.jpg'), Buffer.from(data.split(',')[1], 'base64'));
    }
    const end = await position();
    const moved = Math.hypot(end.x - start.x, end.z - start.z);
    console.log(mode, moved);
    assert.ok(mode === 'run' ? moved > 3.76 : mode === 'idle' ? moved < 0.1 : moved > 1 && moved < 3.76);
    for (const key of keys) await page.keyboard.up(key);
  }
});
