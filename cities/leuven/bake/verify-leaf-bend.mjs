import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';

// Compare the same posed canopy with and without the additional leaf
// movement. Render only the trees, holding weather and exposure still.
function check() {
  const {
    lb: {
      e: { r, post },
    },
    scene,
    cam,
  } = window;
  const near = scene.getObjectByName('Street trees'),
    far = scene.getObjectByName('District trees');
  const mat = near.material,
    wind = mat.uniforms.uStreetWind.value;
  const source = mat.vertexShader;
  const original = mat.clone();
  original.uniforms = mat.uniforms;
  original.vertexShader = source.replace('vec3 bend=leafBend(uv,normal,seed,gust,tree.xz);', 'vec3 bend=vec3(0.);');
  const prior = r.getRenderTarget(),
    before = wind.clone();
  const target = post.mips[0].clone();
  const width = 512,
    height = 384;
  target.depthBuffer = true;
  target.setSize(width, height);
  const half = (v) => (v < 1024 ? v / 16777216 : ((v % 1024) + 1024) * 2 ** ((v >> 10) - 25));
  function frame(shader, t, w) {
    near.material = shader;
    wind.set(0.8, 0.6, t, w);
    r.clear();
    r.render(near, cam);
    const pixels = new Uint16Array(width * height * 4);
    r.readRenderTargetPixels(target, 0, 0, width, height, pixels);
    return pixels;
  }
  function diff(a, b) {
    let n = 0;
    for (let i = 0; i < a.length; i += 4) if (Math.abs(half(a[i + 1]) - half(b[i + 1])) > 0.004) n++;
    return n;
  }
  try {
    r.setRenderTarget(target);
    const still = frame(mat, 5, 0);
    const rest = diff(still, frame(mat, 5.16, 0));
    const quiet = diff(still, frame(original, 5, 0));
    const now = frame(mat, 6, 1);
    const tips = diff(now, frame(original, 6, 1));
    const later = diff(frame(mat, 6.12, 1), frame(original, 6.12, 1));
    const wrap = diff(now, frame(mat, 6 + 200 * Math.PI, 1));
    return {
      rest,
      quiet,
      tips,
      later,
      wrap,
      trees: near.geometry.instanceCount,
      grove: far.geometry.instanceCount,
      wind: before.w,
      shared: [near.material, far.material, near.userData.depth, far.userData.depth].every(
        (m) =>
          m.vertexShader === source &&
          m.uniforms.uStreetWind.value === wind &&
          m.uniforms.uStreetTreeRange === mat.uniforms.uStreetTreeRange,
      ),
    };
  } finally {
    wind.copy(before);
    near.material = mat;
    r.setRenderTarget(prior);
    original.dispose();
    target.dispose();
  }
}
await lightingWalk('Park leaves', async ({ page, arrive, phone, select, shot, aim }) => {
  const pond = { x: 176.66, z: 520.48 },
    east = { x: 206, z: 514 };
  for (const small of [false, true]) {
    if (small) await phone(pond, east);
    else await arrive(pond, east);
    await select('Resolution', small ? 'mini' : 'high');
    await select('Street lighting', 'morning');
    await select('Weather', small ? 'rain' : 'clear');
    await select('Travel motion', 'full');
    await aim({ x: pond.x + 55 * Math.sin(1.06), z: pond.z - 55 * Math.cos(1.06) }, 0.53);
    await page.waitForFunction(() => window.scene.getObjectByName('Street trees')?.visible);
    if (small) await page.waitForFunction(() => window.lb.U.uShower.value > 0.85);
    await page.waitForTimeout(600);
    const result = await page.evaluate(check);
    console.log(small, result);
    assert.ok(result.shared && result.trees > 0 && result.grove > 0);
    assert.equal(result.rest + result.quiet, 0);
    assert.ok(Math.min(result.tips, result.later) > 200);
    // Folding the wind clock can change a few coverage samples at leaf edges.
    assert.ok(result.wrap < result.tips * 0.025);
    await shot(small ? 'mini' : 'canopy');
    await select('Travel motion', 'reduced');
    await page.waitForFunction(
      () => window.scene.getObjectByName('Street trees').material.uniforms.uStreetWind.value.w === 0,
    );
    await shot(small ? 'mini-still' : 'still');
  }
});
