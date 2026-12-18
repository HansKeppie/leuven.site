import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';

function probe() {
  const { e, U } = window.lb,
    { post, r } = e;
  const mat = post.mBlur;
  let code;
  window.scene.traverse((obj) => {
    const shader = obj.material?.fragmentShader;
    if (!shader || !shader.includes('float streetSolarAt(')) return;
    const start = shader.indexOf('float streetSolarAt(');
    code = shader.slice(start, shader.indexOf('\n}', start) + 2);
  });
  if (!code) throw Error('Missing ground shader');
  // Use the shadow code installed in the running ground material, with
  // a known light-space depth texture. Each shadow texel spans 64 output samples.
  const prev = r.getRenderTarget(),
    old = post.quad.material;
  const map = e.sRT.clone(),
    strip = post.ao.clone();
  map.setSize(128, 128);
  strip.setSize(512, 1);
  const vars = {
    uSunDir: { value: U.uSunDir.value.clone() },
    uShadowMat: { value: U.uShadowMat.value.clone() },
    uShadowOn: { value: 1 },
    uShadowTexel: { value: 1 / 128 },
    uShadowWorld: { value: 0 },
  };
  const shared = 'uniform vec3 uSunDir; uniform mat4 uShadowMat; uniform float uShadowOn,uShadowWorld,uShadowTexel;';
  const make = (body, setup, depth = false) =>
    new mat.constructor({
      vertexShader: mat.vertexShader,
      fragmentShader: shared + body,
      uniforms: setup,
      depthTest: depth,
      depthWrite: depth,
    });
  const fixture = make(
    `
    void main(){
      // Left side of the light atlas is bare level paving. On the right
      // an upright one metre panel stands at z=0 with the sun behind it.
      float v=(gl_FragCoord.y-64.)*uShadowWorld;
      float z=v*uSunDir.z/uSunDir.y;
      if(gl_FragCoord.x>=64. && v>=0. && v<uSunDir.z) z=-v*uSunDir.y/uSunDir.z;
      gl_FragDepth=.5+z/360.;
      gl_FragColor=vec4(1.);
    }`,
    vars,
    true,
  );
  const read = make(
    'precision highp sampler2DShadow;uniform sampler2DShadow uShadowMap;\n' +
      code +
      `
    void main(){
      float z=(gl_FragCoord.x-256.)*uShadowWorld/(64.*uSunDir.y);
      float x=uShadowWorld*16.;
      vec3 n=vec3(0.,1.,0.);
      gl_FragColor=vec4(streetSolarAt(vec3(-x,0.,z),n),streetSolarAt(vec3(x,0.,z),n),0.,1.);
    }`,
    { ...vars, uShadowMap: { value: map.depthTexture } },
  );
  const pixels = new Uint8Array(4 * 512);
  const results = [];
  const eye = post.cam.position.clone();
  try {
    for (const size of [4096, 2048, 1024])
      for (const alt of [3.2, 12, 30, 60]) {
        const tx = 180 / size,
          s = Math.sin((alt * Math.PI) / 180),
          c = Math.cos((alt * Math.PI) / 180),
          k = 1 / (64 * tx);
        vars.uShadowWorld.value = tx;
        vars.uSunDir.value.set(0, s, c);
        vars.uShadowMat.value.set(k, 0, 0, 0, 0, c * k, -s * k, 0, 0, -s / 180, -c / 180, 0, 0, 0, 0, 1);
        r.setRenderTarget(map);
        r.clear();
        post.pass(fixture, map);
        post.pass(read, strip);
        r.readRenderTargetPixels(strip, 0, 0, 512, 1, pixels);
        const floor = [],
          wall = [];
        for (let i = 0; i < 512; i++) {
          floor.push(pixels[i * 4]);
          wall.push(pixels[i * 4 + 1]);
        }
        // Only count the contact edge. At noon the other end of the
        // panel shadow can also land within this eight-texel strip.
        const width = (values) => values.slice(192, 320).filter((v) => v > 26 && v < 229).length / 64;
        const span = width(wall);
        post.cam.position.x += 32;
        post.pass(read, strip);
        r.readRenderTargetPixels(strip, 0, 0, 512, 1, pixels);
        post.cam.position.copy(eye);
        const distant = width(pixels.filter((v, i) => i % 4 === 1));
        results.push({
          size,
          alt,
          lit: Math.min(...floor),
          dark: Math.min(...wall),
          span,
          distant,
          mid: wall[256],
          profile: [-2, -1, -0.5, 0, 0.5, 1, 2].map((n) => wall[256 + 64 * n]).join('/'),
        });
      }
    return results;
  } finally {
    post.cam.position.copy(eye);
    post.quad.material = old;
    r.setRenderTarget(prev);
    for (const obj of [map, strip, fixture, read]) obj.dispose();
  }
}

await lightingWalk('Low sun', async ({ page, arrive, walk, shot, look, select, phone }) => {
  const here = { x: 1005, z: -132 },
    stops = { x: 999.63, z: -143.35 };
  await page.setViewportSize({ width: 1120, height: 710 });
  await arrive(here, stops);
  await select('Street lighting', 'dusk');
  await select('Travel motion', 'reduced');
  const results = await page.evaluate(probe);
  console.table(results);
  for (const sample of results) {
    assert.ok(sample.lit >= 252, 'A level empty plane should be lit');
    assert.ok(sample.dark < 12, 'A metre-high blocker should cast shade');
    assert.ok(sample.distant > sample.span && sample.distant < 1, 'Distant edges should soften across one texel');
    assert.ok(sample.mid > 95 && sample.mid < 150, 'The panel base should meet its shadow');
    assert.ok(sample.span > 0 && sample.span < 1, 'The contact edge should be filtered within one texel');
  }
  await walk({ x: 1004.3, z: -133.5 });
  await look('ground', stops, -0.19);
  const bike = { x: 203.57685, z: 146.79485 },
    wheel = { x: 206.19, z: 145.33 };
  await arrive(bike, wheel);
  await select('Street lighting', 'morning');
  await page.waitForFunction(() => window.scene.getObjectByName('Leuven close-bike0')?.visible);
  await page.evaluate(() => {
    const e = window.lb.e,
      draw = e.r.render;
    e.r.render = function (scene, cam) {
      if (this.getRenderTarget() === e.sRT) {
        window.parkedCast = scene.children.some(
          (o) => o.name === 'Leuven close-bike0' && o.material.isMeshDepthMaterial,
        );
      }
      return draw.call(this, scene, cam);
    };
    e.sDirty = true;
  });
  await page.waitForFunction(() => window.parkedCast === true, undefined, { timeout: 5000 });
  await look('cycle', wheel, -0.78);
  await select('Street lighting', 'day');
  await page.waitForTimeout(500);
  await shot('noon');
  await page.keyboard.press('h');
  await page.keyboard.press('e');
  await page.locator('.street-head span:text("Cycling")').waitFor({ timeout: 5000 });
  await page.waitForFunction(() => window.parkedCast === false, undefined, { timeout: 5000 });
  await shot('mounted');
  const street = { x: -74.94749, z: -196.55664 },
    rail = { x: -83.16, z: -192.41 };
  await arrive(street, rail);
  await select('Street lighting', 'morning');
  await look('balcony', rail, 0.47);
  await select('Street lighting', 'day');
  await look('railings', rail, 0.35);
  await phone(here, stops);
  await select('Street lighting', 'dusk');
  await page.waitForFunction(() => window.lb.U.uLamps.value === 0.83);
  await shot('phone-dusk');
});
