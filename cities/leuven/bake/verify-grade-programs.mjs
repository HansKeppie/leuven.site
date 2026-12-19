import { serialShaders } from './serialShaders.mjs';
import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';
import { garageVisit } from '../../../web/src/game/motorcycles.ts';

// Compare the same grade with and without the motorcycle code. Keep
// active uniforms, camera, inputs, target type and material flags identical.
// No draw from the live game can interleave with a pair of queries.
async function compare(rounds) {
  const {
    e: { post, r },
  } = window.lb;
  const gl = r.getContext(),
    timer = rounds && gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const current = post.mGrade;
  const shader = current.fragmentShader;
  const plain = shader
    .replace(/uniform mat4 bikeFromClip;[\s\S]*?\n }\n/, '')
    .replace(/if\(shutter>0\.\)c=bikeEdges[^;]*;/, '');
  if (plain.includes('bikeEdges') || !shader.includes('bikeEdges') || current.uniforms.shutter.value !== 0)
    throw Error('Missing neutral grade');
  const other = new current.constructor({
    vertexShader: current.vertexShader,
    fragmentShader: plain,
    uniforms: current.uniforms,
    depthTest: current.depthTest,
    depthWrite: current.depthWrite,
    toneMapped: current.toneMapped,
  });
  const target = post.ldr.clone(),
    { width: w, height: h } = target;
  const next = () => new Promise(requestAnimationFrame);
  const queries = [],
    images = [];

  const started = performance.now();
  function warm() {
    const previous = r.getRenderTarget(),
      material = post.quad.material;
    try {
      r.setRenderTarget(target);
      post.quad.material = other;
      return r.compileAsync(post.scene, post.cam);
    } finally {
      r.setRenderTarget(previous);
      post.quad.material = material;
    }
  }
  const repeats = 4;
  const draw = (mode, sample) => {
    const q = sample && gl.createQuery();
    if (q) gl.beginQuery(timer.TIME_ELAPSED_EXT, q);
    for (let j = 0; j < (sample ? repeats : 1); j++) post.pass(mode ? other : current, target);
    if (q) {
      gl.endQuery(timer.TIME_ELAPSED_EXT);
      queries.push({ q, mode });
    } else {
      const bytes = new Uint8Array(w * h * 4);
      r.readRenderTargetPixels(target, 0, 0, w, h, bytes);
      images.push(bytes);
    }
  };
  try {
    const promise = warm();
    const requestMs = performance.now() - started;
    await promise;
    const readyMs = performance.now() - started;
    const first = r.properties.get(other).currentProgram?.program;
    await warm();
    const relinks = Number(!first || first !== r.properties.get(other).currentProgram?.program);
    const previous = r.getRenderTarget(),
      material = post.quad.material;
    try {
      draw(0, false);
      draw(1, false);
      if (timer)
        for (let i = 0; i < rounds; i++) {
          draw(i % 2, true);
          draw(1 - (i % 2), true);
        }
    } finally {
      post.quad.material = material;
      r.setRenderTarget(previous);
    }
    let changed = 0,
      peak = 0;
    for (let k = 0; k < images[0].length; k++) {
      const delta = Math.abs(images[0][k] - images[1][k]);
      if (delta) {
        changed++;
        peak = Math.max(peak, delta);
      }
    }
    const result = { w, h, changed, peak, relinks, requestMs, readyMs };
    if (!queries.length) return result;
    for (let i = 0; i < 300 && !gl.getQueryParameter(queries.at(-1).q, gl.QUERY_RESULT_AVAILABLE); i++) await next();
    if (!gl.getQueryParameter(queries.at(-1).q, gl.QUERY_RESULT_AVAILABLE) || gl.getParameter(timer.GPU_DISJOINT_EXT))
      return result;
    const times = [[], []];
    for (const { q, mode } of queries) times[mode].push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6 / repeats);
    const median = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
    return {
      ...result,
      ms: times.map(median),
      saving: median(times[0].map((v, i) => v - times[1][i])),
      faster: times[0].filter((v, i) => v > times[1][i]).length,
    };
  } finally {
    for (const { q } of queries) gl.deleteQuery(q);
    target.dispose();
    other.dispose();
  }
}
const gpu = process.argv.includes('--gpu') && new URL(process.argv[2]).protocol === 'http:';
await lightingWalk('Colour pass without motorcycle blur', async ({ page, arrive, select, phone, shot, aim }) => {
  if (process.argv.includes('--serial')) await serialShaders(page);
  const start = garageVisit(6),
    face = { x: 94, z: 77.5 };
  for (const small of [false, true]) {
    if (small) await phone(start, face);
    else await arrive(start, face);
    await select('Resolution', small ? 'mini' : 'high');
    await select('Travel motion', 'system');
    await aim(face, -0.17);
    for (const light of ['day', 'night']) {
      await select('Weather', light === 'night' ? 'rain' : 'clear');
      await select('Street lighting', light);
      await page.waitForFunction(
        (night) =>
          night
            ? window.lb.U.uLamps.value > 0.97 && window.lb.U.uShower.value > 0.97
            : window.lb.U.uLamps.value < 0.05 && window.lb.U.uShower.value < 0.05,
        light === 'night',
      );
      await page.waitForTimeout(600);
      await shot((small ? 'mini-' : 'high-') + light);
      for (let i = 0; i < (gpu ? 3 : 1); i++) {
        const row = await page.evaluate(compare, gpu ? 32 : 0);
        console.log(JSON.stringify({ small, light, i, ...row }));
        assert.equal(row.changed, 0);
        assert.equal(row.relinks, 0);
      }
    }
  }
});
