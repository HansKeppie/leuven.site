import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';
import { jazzRoom as room, kater } from '../../../shared/kater.ts';

// Compare exactly the same shadow atlas, camera and street depth. Red
// and green store their errors relative to a 72-tap reference. Blue
// measures coverage and alpha tests for light crossing a hard edge.
function shafts() {
  const { post, r } = window.lb.e,
    mat = post.mGrade,
    u = mat.uniforms;
  const shader = mat.fragmentShader;
  const start = shader.indexOf('float sunMist(');
  const end = shader.indexOf('float softenMist(', start);
  const code = shader.slice(start, end);
  const filter = shader.slice(end, shader.indexOf('vec2 ripple(', end));
  const previous = code
    .replace('sunMist(', 'oldMist(')
    .replace(
      /float jitter=.*?;/,
      'float jitter=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));',
    );
  const reference = code
    .replace('sunMist(', 'fineMist(')
    .replace(/float jitter=.*?;/, 'float jitter=.5;')
    .replace('i<9', 'i<72')
    .replace('/9.;', '/72.;')
    .replace('light*mistGain/45.', 'light*mistGain/360.');
  const test = new mat.constructor({
    uniforms: u,
    vertexShader: mat.vertexShader,
    fragmentShader: `
    varying vec2 vUv;
    uniform highp sampler2DShadow uShadowMap;
    uniform highp sampler2D d;
    uniform float uShower,mistGain,uShadowOn;
    uniform mat4 uShadowMat,worldFromClip;
    uniform vec3 eye,uSunDisc,uSunCol;
    ${filter}
    ${code}
    ${previous}
    ${reference}
    void main(){
      vec4 w=worldFromClip*vec4(vUv*2.-1.,texture2D(d,vUv).r*2.-1.,1.);
      vec3 ray=w.xyz/w.w-eye;
      vec3 dir=normalize(ray);
      float z=length(ray);
      float ref=fineMist(dir,z);
      float filtered=softenMist(sunMist(dir,z),z);
      float edge=step(.5, fract((floor(gl_FragCoord.x)+floor(gl_FragCoord.y))*.5));
      float leaks=abs(edge-softenMist(edge,mix(4.,50.,edge)));
      vec2 error=uSunCol.r*(vec2(oldMist(dir,z),filtered)-ref);
      gl_FragColor=vec4(128./255.+error*14.,ref*3.*uSunCol.r,leaks);
    }`,
    depthTest: false,
    depthWrite: false,
  });
  const prev = r.getRenderTarget(),
    old = post.quad.material;
  const out = post.ldr.clone(),
    { width: w, height: h } = out;
  const pixels = () => {
    post.pass(test, out);
    const a = new Uint8Array(w * h * 4);
    r.readRenderTargetPixels(out, 0, 0, w, h, a);
    return a;
  };
  try {
    const a = pixels(),
      b = pixels();
    const stable = a.every((v, i) => v === b[i]);
    let leaks = 0,
      area = 0,
      signal = 0,
      before = 0,
      after = 0;
    for (let i = 0; i < a.length; i += 4) {
      if (a[i + 2] > 0) area++;
      leaks += a[i + 3];
      signal += Math.abs(a[i + 1] - 128);
    }
    const weights = [1, 4, 6, 4, 1];
    for (let y = 2; y < h - 2; y += 2)
      for (let x = 2; x < w - 2; x += 2) {
        let d0 = 0,
          d1 = 0;
        for (let j = 0; j < 5; j++)
          for (let k = 0; k < 5; k++) {
            const i = ((y + j - 2) * w + x + k - 2) * 4;
            const weight = (weights[j] * weights[k]) / 256;
            d0 += weight * (a[i] - 128);
            d1 += weight * (a[i + 1] - 128);
          }
        before += d0 * d0;
        after += d1 * d1;
      }
    return {
      leaks,
      gain: u.mistGain.value,
      stable,
      area,
      signal,
      before: Math.round(before),
      after: Math.round(after),
    };
  } finally {
    post.quad.material = old;
    r.setRenderTarget(prev);
    test.dispose();
    out.dispose();
  }
}

await lightingWalk('Sun mist', async ({ page, arrive, aim, walk, shot, phone, select }) => {
  const park = { x: 176.66, z: 520.48 },
    east = { x: 206, z: 514 };
  await page.setViewportSize({ width: 960, height: 620 });
  await arrive(park, east);
  await select('Street lighting', 'morning');
  await select('Weather', 'clear');
  await select('Travel motion', 'reduced');
  let error = 0,
    previous = 0;
  const sun = await page.evaluate(() => window.lb.U.uSunDisc.value.toArray());
  console.log('morning sun', sun);
  for (const [name, yaw, pitch] of [
    ['pond', 1.377, 0.08],
    ['trees', -1.42, 0.25],
    ['canopy', -1.06, 0.53],
    ['willow', 0.9, 0.35],
    ['low', -1.92, 0.08],
    ['bark', -1.27, 0.16],
    ['bench', 2.67, -0.12],
  ]) {
    await aim({ x: park.x - 55 * Math.sin(yaw), z: park.z - 55 * Math.cos(yaw) }, pitch);
    await page.waitForTimeout(450);
    await shot(name);
    const result = await page.evaluate(shafts);
    console.log(name, result);
    error += result.after;
    previous += result.before;
    assert.equal(result.leaks, 0);
    assert.ok(result.stable && result.gain === 1 && result.area > 200);
  }
  console.log('Smoothed squared error ratio', error / previous);
  assert.ok(error < previous);
  await arrive(room.approach, kater);
  await select('Street lighting', 'morning');
  await walk(room.at(0, -3.756));
  await shot('inside');
  const inside = await page.evaluate(shafts);
  console.log('interior', inside);
  assert.equal(inside.gain, 0);
  assert.equal(inside.signal, 0);
  await walk(room.approach);
  await phone(park, east);
  await select('Street lighting', 'morning');
  await page.waitForTimeout(500);
  await shot('portrait');
  const small = await page.evaluate(shafts);
  console.log('portrait', small);
  assert.equal(small.leaks, 0);
  assert.ok(small.stable && small.gain === 1 && small.area > 200);
});
