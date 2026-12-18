import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';
import { campusSigns } from '../../../shared/gasthuisberg.ts';

// Read back the installed sign function on a flat board at fixed eye and
// lamp positions. Only this test builds the small measurement target.
function probe() {
  const {
    e: { post, r },
    U,
  } = window.lb;
  const shader = {
    uniforms: {},
    vertexShader: '#include <project_vertex>',
    fragmentShader: 'void main() {\n#include <opaque_fragment>\n}',
  };
  const sign = window.scene.getObjectByName('Campus Oost');
  sign.material.onBeforeCompile(shader, r);
  const lamp = shader.fragmentShader.match(/uniform float uDipped;[\s\S]*?return illumination;\s*}/)[0];
  const response = shader.fragmentShader.match(/float signSheet\([\s\S]*?\n}/)[0];
  const prev = r.getRenderTarget(),
    old = post.quad.material,
    target = post.mips[0].clone();
  target.setSize(6, 1);
  const test = new post.mDown.constructor({
    uniforms: {
      ...U,
      uTorch: { value: U.uTorch.value.clone().set(0, 0.94, 0, 132) },
      uTorchDir: { value: U.uTorchDir.value.clone().set(0, -0.083, -1).normalize() },
      uDipped: { value: 1 },
    },
    vertexShader: post.mDown.vertexShader,
    fragmentShader: `
    ${lamp}
    ${response}
    void main() {
      float i=floor(gl_FragCoord.x);
      float y=i==1.?2.1:.88;
      vec3 face=i==2.?vec3(0.,0.,-1.):vec3(0.,0.,1.);
      vec3 eye=vec3(i==3.?9.:0.,1.62,1.);
      gl_FragColor=vec4(vec3(signSheet(vec3(i==4.?16.:0.,y,i==5.?-60.:-14.),face,eye)),1.);
    }`,
    depthTest: false,
    depthWrite: false,
  });
  try {
    const rows = [];
    for (const mode of [0, 1, 2]) {
      test.uniforms.uDipped.value = mode === 1 ? 1 : 0;
      test.uniforms.uTorch.value.w = [0, 132, 89][mode];
      post.pass(test, target);
      const pixels = new Uint16Array(6 * 4);
      r.readRenderTargetPixels(target, 0, 0, 6, 1, pixels);
      const half = (v) => (v < 1024 ? v / 16777216 : ((v % 1024) + 1024) * 2 ** ((v >> 10) - 25));
      rows.push(Array.from({ length: 6 }, (_, i) => half(pixels[i * 4])));
    }
    return rows;
  } finally {
    post.quad.material = old;
    r.setRenderTarget(prev);
    target.dispose();
    test.dispose();
  }
}

await lightingWalk('Reflective signs', async ({ page, arrive, aim, position, select, shot, phone }) => {
  const start = { x: -1680, z: 59 },
    east = campusSigns[1];
  await arrive(start, east, () => window.scene.getObjectByName('Campus Oost')?.visible);
  const p = await position();
  assert.ok(Math.hypot(p.x - start.x, p.z - start.z) < 0.1);
  await aim(east, 0.07);
  await select('Street lighting', 'day');
  await select('Weather', 'clear');
  await shot('day');
  await select('Street lighting', 'night');
  await page.waitForFunction(() => window.lb.U.uLamps.value > 0.97);
  if (await page.evaluate(() => window.lb.U.uTorch.value.w > 0)) await page.keyboard.press('t');
  await page.waitForTimeout(470);
  await shot('dark');
  await page.keyboard.press('t');
  await page.waitForFunction(() => window.lb.U.uTorch.value.w > 1);
  await page.waitForTimeout(470);
  await shot('torch');
  async function compare() {
    const [unlit, dipped, torch] = await page.evaluate(probe);
    console.log({ unlit, dipped, torch });
    assert.ok(unlit.every((v) => v === 0));
    for (const [low, , back, other, miss, far] of [dipped, torch]) {
      assert.ok(low > 0.04 && low < 1.5 && other === 0 && back === 0 && miss === 0 && far < low * 0.35);
    }
    assert.ok(dipped[1] < torch[1] * 0.25);
  }
  await compare();
  await select('Weather', 'rain');
  await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
  await shot('rain');
  await phone(start, east);
  await select('Street lighting', 'night');
  await page.waitForFunction(() => window.lb.U.uLamps.value > 0.97);
  await compare();
  await shot('phone-night');
});
