import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';

// Sweep an eye ray past a lamp and the sun on the installed car finish.
// Use the actual HDR pass type and read back linear values before grading.
function sweep() {
  const {
    e: { post, r },
    U,
  } = window.lb;
  const shader = {
    uniforms: {},
    vertexShader: '#include <project_vertex>',
    fragmentShader: 'void main(){\n#include <opaque_fragment>\n}',
  };
  const paint = window.scene.getObjectByName('Station estate').getObjectByName('Car 2').material;
  paint.onBeforeCompile(shader, r);
  const formula = shader.fragmentShader.match(/float coatGlint\([\s\S]*?vec3 coatResponse\([\s\S]*?\n}/)[0];
  const target = post.mips[0].clone(),
    old = post.quad.material,
    prev = r.getRenderTarget();
  target.setSize(33, 5);
  const m = new post.mDown.constructor({
    uniforms: {},
    vertexShader: post.mDown.vertexShader,
    depthTest: false,
    depthWrite: false,
    fragmentShader: `
    const vec3 uSunCol=vec3(1.);
    const vec3 uSunDir=vec3(0.,1.,0.);
    vec3 uSkyCol,uGndCol;
    vec4 uStreetLampLights[${U.uStreetLampLights.value.length}];
    int uStreetLampCount;
    ${formula}
    void main(){
      float i=floor(gl_FragCoord.x),j=floor(gl_FragCoord.y);
      uStreetLampLights[0]=vec4(0.,3.,0.,1.);
      uStreetLampCount=(j==3.)?1:0;
      uSkyCol=vec3(j==4.?1.:0.);
      uGndCol=vec3(0.);
      float a=i*.02;
      vec3 ray=vec3(sin(a),cos(a),0.);
      vec3 sampleLight=coatResponse(vec3(0.),vec3(0.),uSunDir,ray,ray.y,0.,j==1.?.2:0.,j<2.?1.:0.);
      gl_FragColor=vec4(sampleLight,1.);
    }`,
  });
  try {
    post.pass(m, target);
    const pixels = new Uint16Array(33 * 5 * 4);
    r.readRenderTargetPixels(target, 0, 0, 33, 5, pixels);
    const half = (v) => (v < 1024 ? v / 16777216 : ((v % 1024) + 1024) * 2 ** ((v >> 10) - 25));
    return Array.from({ length: 5 }, (_, j) => Array.from({ length: 33 }, (_, i) => half(pixels[4 * (33 * j + i)])));
  } finally {
    post.quad.material = old;
    r.setRenderTarget(prev);
    m.dispose();
    target.dispose();
  }
}

await lightingWalk('Car paint', async ({ page, arrive, aim, position, select, shot, phone }) => {
  const estate = { x: 967.821, z: -151.85 },
    here = { x: 964.96, z: -153.96 };
  const front = { x: 970.70486, z: -153.515 };
  await arrive(front, estate);
  await select('Street lighting', 'day');
  await select('Weather', 'clear');
  await aim(estate, -0.216);
  await page.waitForTimeout(740);
  const start = await position();
  console.log('bonnet', start);
  assert.ok(Math.hypot(start.x - front.x, start.z - front.z) < 0.2);
  await shot('bonnet');
  await arrive(here, estate);
  for (const tier of ['high', 'mini']) {
    if (tier === 'mini') await phone(here, estate);
    await select('Resolution', tier);
    await select('Street lighting', 'day');
    await select('Weather', 'clear');
    await aim(estate, -0.23);
    await page.waitForTimeout(720);
    console.log(tier, await position());
    await shot(tier + '-day');
    const [sun, far, shade, lamp, sky] = await page.evaluate(sweep);
    const jump = (row) => Math.max(...row.slice(1).map((v, i) => Math.abs(v - row[i])));
    console.log(
      tier,
      JSON.stringify({
        peak: sun[0],
        change: jump(sun),
        distant: jump(far),
        shade: shade[0],
        lamp: lamp[0],
        sky: sky[0],
      }),
    );
    assert.ok(sun[0] > 0.4 && sun[0] > sun[5] * 3 && sun[5] > sun[14]);
    assert.ok(far[0] > 0 && jump(far) < 0.15 * jump(sun));
    assert.ok(shade.every((v) => v === 0));
    assert.ok(lamp[0] > 0.35 && lamp[0] > lamp[12] * 4);
    assert.ok(sky.every((v) => v > 0.08));
    await select('Street lighting', 'night');
    await page.waitForFunction(() => window.lb.U.uLamps.value > 0.97);
    if (await page.evaluate(() => window.lb.U.uTorch.value.w > 0)) await page.keyboard.press('t');
    await page.waitForTimeout(530);
    await shot(tier + '-night');
  }
});
