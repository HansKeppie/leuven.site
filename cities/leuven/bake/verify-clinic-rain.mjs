import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';
import { clinicRoof, platformPoint as at } from '../../../shared/gasthuisberg.ts';

// Use the installed paving shader, including its rotated coordinates.
// Each pixel is one step back from the screens towards the road.
function sample(origin) {
  const {
    e: { post, r },
    U,
  } = window.lb;
  let source;
  window.scene.traverseVisible((o) => {
    const f = o.material?.fragmentShader;
    if (f?.includes('float platformStrips(')) source = f;
  });
  const shader = source.slice(source.indexOf('uniform vec2 uRainSlope;'), source.indexOf('uniform vec3 uPavingDoor'));
  const prev = r.getRenderTarget(),
    old = post.quad.material,
    target = post.mips[0].clone();
  target.setSize(121, 1);
  const test = new post.mDown.constructor({
    uniforms: { uRainSlope: { value: U.uRainSlope.value.clone() } },
    vertexShader: post.mDown.vertexShader,
    fragmentShader: `
    ${shader}
    vec3 surface(float d){
      vec2 p=vec2(${origin.x},${origin.z})+transpose(platformFrame)*vec2(2.5,d);
      return vec3(p.x,51.81728-.045*2.5-.039*d,p.y);
    }
    void main(){
      vec3 p=surface(floor(gl_FragCoord.x)*.05-1.5);
      vec3 eye=surface(4.)+vec3(0.,1.64,0.);
      gl_FragColor=vec4(step(0.,platformEdge(p)),platformStrips(p,eye,.002,.5),0.,1.);
    }`,
    depthTest: false,
    depthWrite: false,
  });
  try {
    return [0, -0.35, 0.35].map((slope) => {
      test.uniforms.uRainSlope.value.set(slope * Math.sin(origin.yaw), slope * Math.cos(origin.yaw));
      post.pass(test, target);
      const data = new Uint16Array(121 * 4);
      r.readRenderTargetPixels(target, 0, 0, 121, 1, data);
      let edge = -1,
        peak = 0;
      for (let i = 0; i < 121; i++) {
        if (edge < 0 && data[i * 4]) edge = i;
        if (data[i * 4 + 1] > data[peak * 4 + 1]) peak = i;
      }
      return { slope, edge, peak, lit: data[peak * 4 + 1], road: data[110 * 4], rear: data[0] };
    });
  } finally {
    post.quad.material = old;
    r.setRenderTarget(prev);
    target.dispose();
    test.dispose();
  }
}

function compare() {
  return new Promise((resolve) => {
    const { e, U } = window.lb;
    const render = e.post.render;
    e.post.render = function (scene, camera, ...args) {
      this.render = render;
      const wind = U.uRainSlope.value,
        initial = wind.clone();
      const canvas = document.createElement('canvas'),
        w = (canvas.width = e.canvas.width),
        h = (canvas.height = e.canvas.height);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const draw = (s) => {
        wind.set(0, s);
        render.call(this, scene, camera, ...args);
        ctx.drawImage(e.canvas, 0, 0);
        return ctx.getImageData(0, 0, w, h).data;
      };
      try {
        const sheltered = draw(0.42),
          open = draw(-0.32);
        let brighter = 0,
          darker = 0;
        for (let i = 4 * w * Math.floor(h * 0.22); i < open.length; i += 4) {
          const delta = open[i] - sheltered[i];
          if (delta > 20) brighter++;
          if (delta < -5) darker++;
        }
        resolve({ brighter, darker, wet: U.uWet.value });
      } finally {
        wind.copy(initial);
        render.call(this, scene, camera, ...args);
      }
    };
  });
}
await lightingWalk('Clinic rain', async ({ page, arrive, aim, position, select, shot, phone, walk }) => {
  const start = at(2.5, 4),
    target = at(2.5, 0);
  await arrive(start, target);
  console.log(await position(), start);
  for (const tier of ['high', 'mini']) {
    if (tier === 'mini') {
      await phone(start, target);
      await walk(start);
    }
    await select('Resolution', tier);
    await select('Street lighting', 'night');
    await select('Travel motion', 'reduced');
    await select('Weather', 'rain');
    await aim(target, -0.61);
    await page.waitForFunction(() => window.lb.U.uWet.value > 0.75 && window.lb.U.uLamps.value > 0.97);
    await shot(tier + '-rain');
    const rows = await page.evaluate(sample, clinicRoof);
    console.log(rows);
    for (const row of rows) {
      assert.ok(row.road > 0 && row.rear === 0);
      assert.ok(row.lit > 12000 && row.peak > 70 && row.peak < 91);
    }
    assert.ok(Math.abs(rows[0].edge - 70) <= 1 && rows[1].edge < 51 && rows[2].edge > 90);
    const rain = await page.evaluate(compare);
    console.log(tier, rain);
    assert.ok(rain.brighter > 40 && rain.darker > 60);
    await select('Weather', 'clear');
    await page.waitForFunction(() => window.lb.U.uShower.value < 0.01);
    const clearing = await page.evaluate(compare);
    console.log('clearing', clearing);
    assert.ok(clearing.brighter > 40 && clearing.wet > 0.5);
    await shot(tier + '-clearing');
  }
});
