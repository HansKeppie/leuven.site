import { lightingWalk } from './lightingWalk.mjs';
import assert from 'node:assert/strict';
import { Vector3, Vector4 } from 'three';
import { lampCells } from './lampCells.ts';
import { clinicStop as stop, platformPoint as at } from '../../../shared/gasthuisberg.ts';

function stats() {
  const {
    lb: {
      e: { r, post },
      U,
    },
    cam,
  } = window;
  const prior = r.getRenderTarget(),
    old = post.quad.material,
    target = post.mips[0].clone();
  const width = 320,
    height = 188;
  target.setSize(width, height);
  const probe = new post.mDown.constructor({
    uniforms: {
      ...U,
      depth: { value: post.rt.depthTexture },
      eye: { value: cam.matrixWorld },
      invP: { value: cam.projectionMatrixInverse },
    },
    vertexShader: post.mDown.vertexShader,
    fragmentShader: `
    varying vec2 vUv;
    uniform mat4 eye,invP;
    uniform sampler2D depth;
    uniform int uStreetLampCount;
    uniform vec4 uStreetLampLights[10];
    void main() {
      float d=texture2D(depth,vUv).x;
      vec4 view=invP*vec4(vec3(vUv,d)*2.-1.,1.);
      vec3 world=(eye*vec4(view.xyz/view.w,1.)).xyz;
      vec3 n=normalize(cross(dFdx(world),dFdy(world)));
      float sources=0.,cones=0.;
      for(int i=0;i<10;i++){
        if(i>=uStreetLampCount)break;
        vec3 ray=uStreetLampLights[i].xyz-world;
        float d2=dot(ray,ray);
        if(d2>=117.||ray.y<.05*sqrt(max(.16,d2)))continue;
        sources+=1.;
        if(dot(n,ray)>0.)cones+=1.;
      }
      gl_FragColor=d>=1. ? vec4(0.):vec4(1.,sources,cones,abs(n.y)>.75?1.:0.);
    }`,
    depthWrite: false,
    depthTest: false,
  });
  const result = { wall: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], ground: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] };
  try {
    post.pass(probe, target);
    const pix = new Uint16Array(width * height * 4);
    r.readRenderTargetPixels(target, 0, 0, width, height, pix);
    const half = (v) => (v < 1024 ? v / 16777216 : ((v % 1024) + 1024) * 2 ** ((v >> 10) - 25));
    for (let i = 0; i < pix.length; i += 4) if (pix[i]) result[pix[i + 3] ? 'ground' : 'wall'][half(pix[i + 2])]++;
    return result;
  } finally {
    post.quad.material = old;
    r.setRenderTarget(prior);
    target.dispose();
    probe.dispose();
  }
}
// Keep the poses, sky and draw order identical. Both passes clone the
// same materials so that transparent surfaces keep their sorting order.
async function bench({ scale, rounds, segments, start, lights }) {
  const {
    lb: {
      e: { r, post },
      U,
    },
    cam,
    scene,
  } = window;
  const count = U.uStreetLampCount.value;
  for (let i = 0; i < count; i++) {
    const p = U.uStreetLampLights.value[i];
    if (!lights[i] || p.x !== lights[i][0] || p.y !== lights[i][1] || p.z !== lights[i][2])
      throw Error('Streetlights moved during the capture');
  }
  const axes = {
    uLampOrigin: { value: cam.position.clone().fromArray(start) },
    uLampSegments: { value: new Int32Array(segments) },
  };
  const prior = r.getRenderTarget(),
    target = post.mips[0].clone();
  const width = scale ? 768 : 320,
    height = scale ? 480 : 568;
  target.depthBuffer = true;
  target.setSize(width, height);
  const gl = r.getContext(),
    timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const next = () => new Promise(requestAnimationFrame);
  const patches = new Map(),
    meshes = [],
    jobs = [],
    pixels = [];
  let patched = 0;
  r.setRenderTarget(target);
  r.clear();
  r.render(scene, cam);
  scene.traverseVisible((mesh) => {
    const m = mesh.material;
    if (!m || Array.isArray(m) || !r.properties.get(m)?.uniforms?.uStreetLampLights) return;
    if (!patches.has(m)) {
      const mats = [];
      for (const linear of [true, false]) {
        const v = m.clone();
        if (m.uniforms) v.uniforms = { ...m.uniforms };
        v.customProgramCacheKey = () => m.customProgramCacheKey() + ' lamps ' + linear;
        v.onBeforeCompile = (shader, renderer) => {
          m.onBeforeCompile.call(m, shader, renderer);
          if (linear) return;
          const old = shader.fragmentShader;
          Object.assign(shader.uniforms, axes);
          shader.fragmentShader = old
            .replace(
              'uniform int uStreetLampCount;',
              'uniform highp ivec3 uLampSegments[16]; uniform vec3 uLampOrigin; $&',
            )
            .replace(
              /float light = 0\.;\s*for \(int i = 0; i < 10; i\+\+\) \{\s*if \(i >= uStreetLampCount\) break;/,
              `float light = 0.;
             ivec3 cell = clamp(ivec3(floor((world-uLampOrigin)*vec3(.125,.5,.125))),ivec3(0),ivec3(15));
             int bits=uLampSegments[cell.x].x & uLampSegments[cell.y].y & uLampSegments[cell.z].z;
             for(int i=0;i<10;i++){
               if(bits<(1<<i))break;
               if((bits & (1<<i))==0)continue;`,
            );
          if (shader.fragmentShader.includes('int bits=uLampSegments')) patched++;
        };
        mats.push(v);
      }
      patches.set(m, mats);
    }
    meshes.push([mesh, patches.get(m), m]);
  });
  const draw = (mode, sample) => {
    for (const [mesh, mats] of meshes) mesh.material = mats[mode];
    const q = sample && gl.createQuery();
    if (q) gl.beginQuery(timer.TIME_ELAPSED_EXT, q);
    for (let a = 0; a < (sample ? 2 : 1); a++) {
      r.setRenderTarget(target);
      r.clear();
      r.render(scene, cam);
    }
    if (q) {
      gl.endQuery(timer.TIME_ELAPSED_EXT);
      jobs.push({ q, mode });
    }
    if (!sample) {
      const p = new Uint16Array(width * height * 4);
      r.readRenderTargetPixels(target, 0, 0, width, height, p);
      pixels.push(p);
    }
  };
  try {
    draw(0, false);
    draw(1, false);
    if (timer)
      for (let i = 0; i < rounds; i++) {
        draw(i % 2, true);
        draw(1 - (i % 2), true);
      }
  } finally {
    for (const [mesh, mats, m] of meshes) mesh.material = m;
    for (const mats of patches.values()) for (const clone of mats) clone.dispose();
    r.setRenderTarget(prior);
    target.dispose();
  }
  const changed = pixels[1].reduce((n, x, i) => n + Number(x !== pixels[0][i]), 0);
  const result = { count, patched, changed };
  if (!jobs.length) return result;
  try {
    for (let n = 0; n < 180 && !gl.getQueryParameter(jobs.at(-1).q, gl.QUERY_RESULT_AVAILABLE); n++) await next();
    if (!gl.getQueryParameter(jobs.at(-1).q, gl.QUERY_RESULT_AVAILABLE) || gl.getParameter(timer.GPU_DISJOINT_EXT))
      return result;
    const times = [[], []];
    for (const { q, mode } of jobs) times[mode].push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 2e6);
    return { ...result, medianMs: times.map((a) => a.sort((x, y) => x - y)[Math.floor(rounds / 2)]) };
  } finally {
    for (const { q } of jobs) gl.deleteQuery(q);
  }
}
const gpu = process.argv.includes('--gpu') && new URL(process.argv[2]).protocol === 'http:';
await lightingWalk('Streetlight cells', async ({ page, phone, arrive, aim, select, shot }) => {
  const views = [
    ['stop', stop, at(-12, 0), -0.18],
    ['crossing', at(-6, 13), at(-5, 0), -0.22],
    ['underpass', { x: -1194.45, z: -363.1 }, { x: -1212, z: -377.36 }, -0.16],
    ['station', { x: 965, z: -152.113 }, { x: 975, z: -156 }, -0.18],
    ['station-west', { x: 968, z: -155 }, { x: 974, z: -150 }, -0.25],
    ['cycle-track', { x: 965, z: -139.428 }, { x: 945, z: -134.338 }, -0.22],
    ['estate', { x: 970.70486, z: -153.515 }, { x: 968, z: -151.8 }, -0.21],
  ];
  for (const scale of [false, true])
    for (const [id, p, q, tilt] of views) {
      if (!gpu && id !== 'stop' && id !== 'station') continue;
      if (scale) await arrive(p, q);
      else await phone(p, q);
      await select('Resolution', scale ? 'high' : 'mini');
      await select('Street lighting', 'night');
      await select('Weather', 'clear');
      await aim(q, tilt);
      await page.waitForTimeout(1200);
      await shot((scale ? 'high' : 'mini') + '-' + id);
      const histogram = await page.evaluate(stats);
      const { eye, lights } = await page.evaluate(() => {
        const { U } = window.lb;
        return {
          eye: window.cam.position.toArray(),
          lights: U.uStreetLampLights.value.slice(0, U.uStreetLampCount.value).map((v) => v.toArray()),
        };
      });
      const positions = lights.map((row) => new Vector4().fromArray(row));
      const planes = new Int32Array(48),
        origin = new Vector3();
      lampCells(planes, origin, new Vector3().fromArray(eye), positions, positions.length);
      const data = await page.evaluate(bench, {
        scale,
        rounds: gpu ? 24 : 0,
        segments: Array.from(planes),
        start: origin.toArray(),
        lights,
      });
      console.log(JSON.stringify({ id, scale, histogram, ...data }));
      assert.ok(data.patched > 0);
      assert.equal(data.changed, 0);
      if (id === 'stop') assert.ok(data.count >= 5 && histogram.ground.slice(2).some(Boolean));
      if (id === 'station') assert.equal(data.count, 10);
    }
});
