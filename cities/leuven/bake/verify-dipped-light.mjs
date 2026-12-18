import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';

// Evaluate the street material's actual lighting function in the HDR target.
// Compare the old round spot with the dipped one at the same range, without
// moving shadows or changing exposure between samples.
function measureBeam() {
  const {
    e: { post, r },
    U,
  } = window.lb;
  let source;
  window.scene.traverseVisible((o) => {
    if (o.material?.fragmentShader?.includes('uPal[41]')) source = o.material.fragmentShader;
  });
  const lamp = source.match(/uniform float uDipped;[\s\S]*?return illumination;\s*}/)[0];
  const prev = r.getRenderTarget(),
    old = post.quad.material;
  const target = post.mips[0].clone();
  target.setSize(6, 3);
  const test = new post.mDown.constructor({
    uniforms: {
      ...U,
      uTorch: { value: U.uTorch.value.clone().set(0, 0.94, 0, 132) },
      uTorchDir: { value: U.uTorchDir.value.clone().set(0, -0.083, -1).normalize() },
      uStreetLampCount: { value: 0 },
      uDipped: { value: 0 },
    },
    vertexShader: post.mDown.vertexShader,
    fragmentShader: `
    ${lamp}
    void main() {
      float d=gl_FragCoord.y<1.?2.:gl_FragCoord.y<2.?6.:14.;
      // Ground, road edge, pale wall, eye height, opposite side, behind.
      float i=floor(gl_FragCoord.x);
      float x=(i==1.?.43:i==4.?-.43:0.)*d;
      float y=i==2.?.67:i==3.?1.55:0.;
      vec3 normal=y==0.?vec3(0.,1.,0.):vec3(0.,0.,1.);
      gl_FragColor=vec4(streetLampAt(vec3(x,y,i==5.?d:-d),normal),1.);
    }`,
    depthTest: false,
    depthWrite: false,
  });
  try {
    const rows = [];
    for (const mode of [0, 1]) {
      test.uniforms.uDipped.value = mode;
      post.pass(test, target);
      const pixels = new Uint16Array(6 * 3 * 4);
      r.readRenderTargetPixels(target, 0, 0, 6, 3, pixels);
      const half = (v) => (v < 1024 ? v / 16777216 : ((v % 1024) + 1024) * 2 ** ((v >> 10) - 25));
      for (const [i, d] of [2, 6, 14].entries()) {
        const [road, left, wall, eyes, right, back] = Array.from({ length: 6 }, (_, x) =>
          half(pixels[(i * 6 + x) * 4]),
        );
        rows.push({ mode, d, road, left, wall, eyes, right, back });
      }
    }
    return rows;
  } finally {
    post.quad.material = old;
    r.setRenderTarget(prev);
    target.dispose();
    test.dispose();
  }
}
await lightingWalk('Dipped headlight', async ({ page, arrive, select, shot, phone }) => {
  const market = { x: 94.26742, z: 75.9834 },
    road = { x: 94, z: 77.5 };
  await page.setViewportSize({ width: 1120, height: 710 });
  await arrive(market, road);
  await select('Street lighting', 'night');
  await select('Weather', 'rain');
  await page.waitForFunction(() => window.lb.U.uShower.value > 0.9);
  const rows = await page.evaluate(measureBeam);
  console.table(rows);
  for (const [i, dipped] of rows.slice(3).entries()) {
    const round = rows[i];
    assert.ok(dipped.road > round.road && dipped.left > round.left);
    assert.ok(dipped.wall > 0 && round.eyes > 0);
    assert.equal(dipped.eyes, 0);
    assert.equal(dipped.back, 0);
    assert.equal(dipped.left, dipped.right);
    assert.ok(dipped.left < dipped.road);
  }
  const mode = () => page.evaluate(() => window.lb.U.uDipped.value);
  const lit = () => page.waitForFunction(() => window.lb.U.uTorch.value.w > 110);
  assert.equal(await mode(), 0);
  await page.keyboard.press('e');
  await lit();
  assert.equal(await mode(), 1);
  await page.waitForTimeout(750);
  await shot('road');
  await page.keyboard.press('v');
  await page.waitForTimeout(700);
  await shot('chase');
  const start = await page.evaluate(() => window.lb.U.uTorchDir.value.x);
  await page.keyboard.down('w');
  await page.keyboard.down('d');
  try {
    await page.waitForFunction((x) => Math.abs(window.lb.U.uTorchDir.value.x - x) > 0.04, start, { timeout: 3500 });
  } finally {
    await page.keyboard.up('w');
    await page.keyboard.up('d');
  }
  await page.keyboard.down('Space');
  await page.waitForTimeout(650);
  await page.keyboard.up('Space');
  await shot('turned');
  await page.keyboard.press('c');
  await page.waitForFunction(() => window.lb.U.uDipped.value === 0);
  await shot('off');
  // On a phone approach on foot, then mount using the normal Ride button.
  await phone(market, road);
  await select('Street lighting', 'night');
  await select('Weather', 'rain');
  const btn = page.getByRole('button', { name: 'Ride motorcycle (E)', exact: true });
  await btn.waitFor();
  const cdp = await page.context().newCDPSession(page);
  const b = await btn.boundingBox();
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 }],
  });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await lit();
  assert.equal(await mode(), 1);
  await page.waitForTimeout(900);
  await shot('phone-night');
  await arrive({ x: -64.5101, z: -172.8203 }, { x: -65.5, z: -174 });
  await select('Street lighting', 'night');
  await page.keyboard.press('e');
  await lit();
  assert.equal(await mode(), 0);
  await shot('mx');
});
