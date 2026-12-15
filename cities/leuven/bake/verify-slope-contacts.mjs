import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [origin = 'http://127.0.0.1:8787', out = 'shots/ramberg-contact', baseline] = process.argv.slice(2);
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(origin).hostname));
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 1200, height: 720 } });
page.setDefaultTimeout(45000);
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (/shader error|webgl.*invalid/i.test(m.text())) errors.push(m.text()); });
try {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"mini"');
  });
  await page.goto(origin + '/?roam=-149.85,440.82,1.36', { waitUntil: 'domcontentloaded' });
  await page.locator('.explore:enabled').waitFor();
  await page.evaluate(() => {
    const { city, canvas, post } = window.lb.e, render = post.render;
    const record = window.record = { rows: [], shots: {} };
    const treads = new WeakMap();
    // Find the lowest points of each tyre against the Ramberg terrain.
    function contact(actor, wheel) {
      let rim = treads.get(wheel);
      if (!rim) {
        const { position, skinIndex } = actor.geometry.attributes, id = actor.skeleton.bones.indexOf(wheel);
        rim = [];
        for (let i = 0; i < skinIndex.count; i++) {
          if (skinIndex.getX(i) !== id) continue;
          const p = actor.position.clone().fromBufferAttribute(position, i);
          if (Math.hypot(p.x, p.y) >= 0.3429) rim.push(p);
        }
        treads.set(wheel, rim);
      }
      let gap = Infinity, at;
      for (const local of rim) {
        const p = local.clone().applyMatrix4(wheel.matrixWorld);
        const delta = p.y - city.height(p.x, p.z);
        if (delta < gap) { gap = delta; at = p; }
      }
      return at;
    }
    const last = new WeakMap();
    post.render = function (scene, cam, ...args) {
      const mode = record.mode;
      if (!mode) return render.call(this, scene, cam, ...args);
      const shadow = scene.getObjectByName('Actor contact shadows');
      const data = shadow.instanceMatrix.array;
      const player = scene.getObjectByName('Local player');
      let shot;
      for (const actor of scene.children) {
        const bike = actor.name === 'cycling';
        if ((!bike && actor.name !== 'walking') || !actor.visible) continue;
        const { x, y, z } = actor.position;
        const d = Math.hypot(x - player.position.x, z - player.position.z);
        if (d >= 14 || x < -162 || x > -135) continue;
        const previous = last.get(actor);
        last.set(actor, x);
        if (previous === undefined || Math.abs(x - previous) < .001) continue;
        const grade = city.height(x + .5, z) - city.height(x - .5, z);
        if (Math.abs(grade) < .07) continue;
        actor.updateMatrixWorld(true);
        for (const name of bike ? ['Rear wheel','Front wheel'] : ['ikfootL','ikfootR']) {
          const bone = actor.getObjectByName(name);
          if (!bone) continue;
          let p;
          if (bike) p = contact(actor, bone);
          else {
            p = bone.getWorldPosition(actor.position.clone());
            if (p.y - y > .059) continue;
            // Measure the visible shoe independently of its ankle offset.
            const shoes = actor.getObjectByName('CanvasCourtShoes');
            const indices = shoes.geometry.attributes.skinIndex;
            const min = p.clone().setScalar(Infinity), max = p.clone().setScalar(-Infinity), v = p.clone();
            for (let i = 0; i < shoes.geometry.attributes.position.count; i++) {
              if (!shoes.skeleton.bones[indices.getX(i)].name.endsWith(name.at(-1))) continue;
              shoes.getVertexPosition(i, v).applyMatrix4(shoes.matrixWorld);
              min.min(v);
              max.max(v);
            }
            p.addVectors(min, max).multiplyScalar(.5);
          }
          let gap = Infinity, lift;
          for (let i = 0; i < shadow.count * 16; i += 16) {
            const distance = Math.hypot(p.x - data[i+12], p.z - data[i+14]);
            if (distance >= gap) continue;
            gap = distance;
            lift = data[i+13] - city.height(data[i+12], data[i+14]);
          }
          record.rows.push({ mode, kind: actor.name, grade, gap, lift, pixels: post.w * post.h });
          const key = mode + '-' + actor.name;
          if (!shot && !record.shots[key] && d > 2.5) shot = { key, actor };
        }
      }
      if (!shot) return render.call(this, scene, cam, ...args);
      // Inspect a real frame from beside the actor, after the normal simulation.
      const { actor, key } = shot, { x, y, z } = actor.position;
      const side = cam.clone();
      side.position.set(x - .44, y + .84, z + 2.06);
      side.lookAt(x, y + .39, z);
      side.fov = 43;
      side.updateProjectionMatrix();
      side.updateMatrixWorld(true);
      const result = render.call(this, scene, side, ...args);
      const crop = document.createElement('canvas');
      crop.width = actor.name === 'cycling' ? 840 : 490;
      crop.height = 380;
      crop.getContext('2d').drawImage(canvas, (canvas.width - crop.width) / 2, 235,
        crop.width, crop.height, 0, 0, crop.width, crop.height);
      record.shots[key] = crop.toDataURL('image/jpeg', 0.83);
      return result;
    };
  });
  for (const mode of ['mini', 'high']) {
    const settings = page.locator('.roam-options > summary');
    await settings.click();
    await page.getByLabel('Resolution').selectOption(mode);
    await settings.click();
    await page.waitForFunction(mode => {
      const { w, h } = window.lb.e.post;
      return mode === 'mini' ? w*h < 630000 : w*h > 800000;
    }, mode);
    await page.evaluate(mode => { window.record.mode = mode; }, mode);
    await page.waitForFunction(mode => ['walking', 'cycling'].every(kind =>
      window.record.rows.filter(r => r.mode === mode && r.kind === kind).length >= 24 &&
      window.record.shots[mode + '-' + kind]), mode);
    await page.evaluate(() => { window.record.mode = null; });
  }
  const { rows, shots } = await page.evaluate(() => window.record);
  for (const [key, frame] of Object.entries(shots))
    await writeFile(join(out, key + '.jpg'), Buffer.from(frame.split(',')[1], 'base64'));
  for (const mode of ['mini', 'high']) for (const kind of ['walking', 'cycling']) {
    const samples = rows.filter(r => r.mode === mode && r.kind === kind);
    const max = field => Math.max(...samples.map(r => Math.abs(r[field])));
    console.log(mode, kind, samples.length, 'samples', samples[0].pixels, 'pixels',
      'peak grade', max('grade'), 'gap', max('gap'), 'lift', max('lift'));
    if (baseline !== 'baseline') {
      assert.ok(max('gap') < .05);
      assert.ok(samples.every(r => r.lift >= .001 && r.lift <= .024));
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
