import assert from 'node:assert/strict';
import { stationDriver } from './stationDriver.mjs';

// Keep the same driver, post buffers and blade position while moving
// a pair of coloured lights across one large bead in the actual frame.
function inspect() {
  const {
    lb: {
      e: { r, post },
    },
    cam,
    windLens: mesh,
  } = window;
  const { w, h } = post;
  const u = mesh.material.uniforms,
    beads = mesh.geometry.attributes.bead;
  const saved = [u.city.value, u.depth.value, u.clock.value, u.previous.value];
  const before = r.getRenderTarget();
  const target = post.ldr.clone(),
    lamps = post.mips[0].clone(),
    block = post.ldr.clone();
  const test = post.mat(
    `
    varying vec2 vUv;
    uniform float split;
    void main(){
      gl_FragColor=vec4((vUv.x<split?vec3(3.,0.,0.):vec3(0.,0.,3.)),1.);
    }`,
    { split: 0.5 },
  );
  const black = post.mat('void main(){gl_FragColor=vec4(0.);}', {});
  function draw() {
    post.pass(black, target);
    r.render(mesh, cam);
    const pixels = new Uint8Array(w * h * 4);
    r.readRenderTargetPixels(target, 0, 0, w, h, pixels);
    return pixels;
  }
  function count(p) {
    let n = 0;
    for (let i = 0; i < p.length; i += 4) if (p[i] + p[i + 1] + p[i + 2] > 5) n++;
    return n;
  }
  try {
    const n = mesh.geometry.instanceCount;
    const actual = count(draw());
    u.clock.value = 0;
    u.previous.value = 0;
    const full = count(draw());
    u.clock.value = 0.64;
    const cleared = count(draw());
    u.clock.value = 0;
    post.pass(black, block);
    u.depth.value = block.texture;
    const hidden = count(draw());
    u.depth.value = saved[1];
    let best = 0;
    for (let i = 0; i < n; i++) {
      if (beads.getZ(i) < 0.0054) continue;
      const p = cam.position
        .clone()
        .set(beads.getX(i), beads.getY(i), 0.002)
        .applyMatrix4(mesh.matrixWorld)
        .project(cam);
      const x = w * (0.5 + 0.5 * p.x),
        y = h * (0.5 + 0.5 * p.y);
      if (x < 12 || x > w - 12 || y < 12 || y > h - 12) continue;
      test.uniforms.split.value = x / w;
      post.pass(test, lamps);
      u.city.value = lamps.texture;
      const pixels = draw();
      let left = 0,
        right = 0;
      for (let j = Math.floor(y) - 2; j <= Math.floor(y) + 2; j++)
        for (let k = Math.floor(x) - 3; k <= Math.floor(x) + 3; k++) {
          const index = (j * w + k) * 4;
          const blue = pixels[index + 2] - pixels[index];
          if (k + 0.5 < x - 0.15) left += blue;
          if (k + 0.5 > x + 0.15) right -= blue;
        }
      best = Math.max(best, Math.min(left, right));
      if (best > 55) break;
    }
    return { w, h, n, actual, full, cleared, hidden, best };
  } finally {
    [u.city.value, u.depth.value, u.clock.value, u.previous.value] = saved;
    r.setRenderTarget(before);
    for (const obj of [target, lamps, block, test, black]) obj.dispose();
  }
}

await stationDriver('Lamps through windscreen drops', async ({ page, select, shot, small }) => {
  const label = small ? 'mini' : 'high';
  await page.evaluate(() => {
    const { r } = window.lb.e,
      draw = r.render;
    window.lensCalls = 0;
    r.render = function (obj, ...rest) {
      if (obj.name === 'Lights in windscreen drops') {
        window.windLens = obj;
        window.lensCalls++;
      }
      return draw.call(this, obj, ...rest);
    };
  });
  await select('Street lighting', 'dusk');
  assert.equal(await page.evaluate(() => window.lensCalls), 0);
  await select('Weather', 'rain');
  await page.waitForFunction(() => window.lb.U.uShower.value > 0.94);
  if (small) {
    assert.equal(await page.evaluate(() => window.lensCalls), 0);
    await select('Travel motion', 'full');
  }
  await page.waitForFunction(() => window.lensCalls > 4);
  await shot(label + '-drops');
  const data = await page.evaluate(inspect);
  console.log(label, data);
  assert.ok(data.actual > 0 && data.full > data.cleared && data.cleared > 0);
  assert.equal(data.hidden, 0);
  assert.ok(data.best > 10);
  await select('Weather', 'clear');
  await page.waitForFunction(() => !window.scene.getObjectByName('Windscreen water').visible);
  const a = await page.evaluate(() => window.lensCalls);
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => window.lensCalls), a);
});
