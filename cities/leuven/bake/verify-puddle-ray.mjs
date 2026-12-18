import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';
import { platformPoint } from '../../../shared/gasthuisberg.ts';

// Read back the installed water function under four simultaneous rotations
// of the viewer and the wave. The flat case should be a perfect mirror.
function probe() {
  const { post, r } = window.lb.e,
    mat = post.mGrade,
    source = mat.fragmentShader;
  const code = source.match(/vec3 puddleRay\([\s\S]*?\n    }/)[0];
  const prev = r.getRenderTarget(),
    old = post.quad.material,
    target = post.mips[0].clone();
  target.setSize(4, 4);
  const test = new mat.constructor({
    vertexShader: mat.vertexShader,
    fragmentShader: `
    ${code}
    void main(){
      vec3 ray=vec3(3.,-1.6,5.);
      float j=floor(gl_FragCoord.y);
      vec2 slope=j==0.?vec2(0.):j==1.?vec2(.04,0.):j==2.?vec2(0.,.04):vec2(.031,-.017);
      for(int i=0;i<3;i++){
        if(float(i)>=floor(gl_FragCoord.x))break;
        ray.xz=vec2(-ray.z,ray.x);
        slope=vec2(-slope.y,slope.x);
      }
      gl_FragColor=vec4(puddleRay(ray,slope),1.);
    }`,
    depthTest: false,
    depthWrite: false,
  });
  try {
    post.pass(test, target);
    const data = new Uint16Array(64);
    r.readRenderTargetPixels(target, 0, 0, 4, 4, data);
    function half(v) {
      const n = v & 32767;
      return (v >= 32768 ? -1 : 1) * (n < 1024 ? n / 16777216 : ((n % 1024) + 1024) * 2 ** ((n >> 10) - 25));
    }
    return Array.from({ length: 16 }, (_, i) => Array.from(data.subarray(i * 4, i * 4 + 3), half));
  } finally {
    post.quad.material = old;
    r.setRenderTarget(prev);
    test.dispose();
    target.dispose();
  }
}

// Reuse colour, depth, camera and the same instant in the shower. Suppress
// only the changing wave normals in the comparison draw.
function compare() {
  const { post, r } = window.lb.e,
    mat = post.mGrade;
  const prev = r.getRenderTarget(),
    old = post.quad.material,
    target = post.ldr.clone();
  const calm = new mat.constructor({
    uniforms: mat.uniforms,
    vertexShader: mat.vertexShader,
    fragmentShader: mat.fragmentShader.replace('rain*.039+vec2', 'vec2'),
    depthTest: false,
    depthWrite: false,
  });
  const read = (m) => {
    const data = new Uint8Array(target.width * target.height * 4);
    post.pass(m, target);
    r.readRenderTargetPixels(target, 0, 0, target.width, target.height, data);
    return data;
  };
  const wet = mat.uniforms.uShower,
    shower = wet.value;
  const foot = mat.uniforms.uFootfalls.value,
    save = foot.map((f) => f.clone());
  const difference = (before, after) => {
    let count = 0,
      max = 0;
    for (let i = 0; i < before.length; i += 4) {
      const d = Math.max(
        Math.abs(before[i] - after[i]),
        Math.abs(before[i + 1] - after[i + 1]),
        Math.abs(before[i + 2] - after[i + 2]),
      );
      if (d > 2) count++;
      max = Math.max(max, d);
    }
    return { count, max };
  };
  try {
    for (const f of foot) f.w = 0;
    const wave = read(mat),
      rain = difference(read(calm), wave);
    // Four successive contacts across the wet lane in front of the station.
    for (const [i, f] of foot.entries())
      f.set(1001.75 - 0.37 * i, -138.1 - 0.58 * i, mat.uniforms.streetClock.value - 0.14 - 0.15 * i, 1);
    const step = difference(read(calm), read(mat));
    wet.value = 0;
    const dry = difference(read(calm), read(mat));
    return { rain, step, dry, enabled: post.reflOn };
  } finally {
    wet.value = shower;
    for (const [i, f] of foot.entries()) f.copy(save[i]);
    post.quad.material = old;
    r.setRenderTarget(prev);
    calm.dispose();
    target.dispose();
  }
}

await lightingWalk('Rain rings', async ({ page, arrive, aim, phone, select, shot }) => {
  async function check() {
    const out = await page.evaluate(probe);
    const slopes = [
      [0, 0],
      [0.04, 0],
      [0, 0.04],
      [0.031, -0.017],
    ];
    let error = 0;
    for (const [j, [u, v]] of slopes.entries()) {
      const inRay = [3, -1.6, 5],
        normal = [u, 1, v],
        dot = (3 * u - 1.6 + 5 * v) / (1 + u * u + v * v);
      let expected = inRay.map((x, k) => (x - 2 * dot * normal[k]) / Math.hypot(...inRay));
      for (let i = 0; i < 4; i++) {
        error = Math.max(error, ...out[4 * j + i].map((x, k) => Math.abs(x - expected[k])));
        expected = [-expected[2], expected[1], expected[0]];
      }
    }
    console.log({ error });
    assert.ok(error < 0.001);
  }
  const station = { x: 1005, z: -132 },
    stops = { x: 999.63, z: -143.35 };
  for (const [name, here, facing, pitch] of [
    ['station', station, stops, -0.25],
    ['platform', platformPoint(2.5, 4), platformPoint(2.5, 0), -0.4],
    ['phone', station, stops, -0.25],
  ]) {
    if (name === 'phone') await phone(here, facing);
    else await arrive(here, facing);
    await select('Resolution', name === 'phone' ? 'mini' : 'high');
    await select('Street lighting', name === 'platform' ? 'night' : 'dusk');
    await select('Weather', 'rain');
    await aim(facing, pitch);
    await page.waitForFunction(() => window.lb.U.uShower.value > 0.97 && window.lb.U.uWet.value > 0.8);
    await shot(name);
    await check();
    const result = await page.evaluate(compare);
    console.log(name, result);
    assert.equal(result.dry.max, 0);
    if (!result.enabled) assert.equal(result.rain.count, 0);
    if (name === 'station') assert.ok(result.enabled);
    if (name !== 'platform' && result.enabled) {
      assert.ok(result.rain.count > 10);
      assert.ok(result.step.count > result.rain.count + 20);
    }
  }
});
