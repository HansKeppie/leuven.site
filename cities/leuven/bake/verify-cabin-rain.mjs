import assert from 'node:assert/strict';
import { stationDriver } from './stationDriver.mjs';

function inspect() {
  const {
    scene,
    lb: {
      e: { r, post },
    },
  } = window;
  const target = post.ldr.clone(),
    mat = post.mGrade,
    u = mat.uniforms;
  const previous = r.getRenderTarget(),
    old = post.quad.material;
  const roof = u.cabinBounds.value.w,
    enabled = u.reflections.value;
  const w = target.width,
    h = target.height;
  function frame(mask, water) {
    u.cabinBounds.value.w = mask;
    u.reflections.value = water;
    post.pass(mat, target);
    const data = new Uint8Array(w * h * 4);
    r.readRenderTargetPixels(target, 0, 0, w, h, data);
    return data;
  }
  // The passenger footwell occupies the lower right of this view.
  // Compare identical lighting, rain clock, depth and colour buffers.
  function diff(a, b) {
    let count = 0,
      well = 0;
    for (let i = 0; i < a.length; i += 4) {
      if (Math.abs(a[i + 1] - b[i + 1]) < 3) continue;
      count++;
      const x = ((i / 4) % w) / w,
        y = i / 4 / w / h;
      if (x > 0.6 && x < 0.95 && y < 0.31) well++;
    }
    return { count, well };
  }
  try {
    const dry = frame(roof, 0);
    const before = frame(0, 1);
    const after = frame(roof, 1);
    return {
      roof,
      enabled,
      before: diff(before, dry),
      after: diff(after, dry),
      removed: diff(before, after),
      falling: scene.getObjectByName('Street rain').material.uniforms.cabinBounds === u.cabinBounds,
      glass: scene.getObjectByName('Rain on driver window')?.visible,
    };
  } finally {
    u.cabinBounds.value.w = roof;
    u.reflections.value = enabled;
    r.setRenderTarget(previous);
    post.quad.material = old;
    target.dispose();
  }
}
await stationDriver('Dry footwells', async ({ page, select, shot, small }) => {
  await select('Weather', 'rain');
  await page.waitForFunction(() => window.lb.U.uShower.value > 0.88);
  await page.keyboard.down('2');
  await page.waitForTimeout(930);
  const result = await page.evaluate(inspect);
  console.log(small, result);
  await shot(small ? 'mini' : 'dash');
  await page.keyboard.up('2');
  await page.waitForTimeout(950);
  const road = await page.evaluate(inspect);
  console.log('road', road);
  assert.ok(result.falling && result.glass && result.roof > 1.5);
  assert.ok(result.removed.count > 45);
  assert.ok(result.after.well === 0);
  assert.ok(road.after.count > 30);
  assert.equal(road.removed.count, 0);
});
