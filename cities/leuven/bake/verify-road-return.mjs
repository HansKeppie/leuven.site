import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';
import { campusCrossings, campusPoint } from '../../../shared/gasthuisberg.ts';

// Compare the same terrain and lamp twice. Suppress just the paint
// contribution in the reference image. Keep rain, sky and traffic fixed.
function checkSurface(campus) {
  const {
    scene,
    cam,
    lb: {
      e: { r, post },
      U,
    },
  } = window;
  const prior = r.getRenderTarget(),
    target = post.mips[0].clone();
  const width = 512,
    height = 384;
  target.depthBuffer = true;
  target.setSize(width, height);
  const materials = new Set();
  scene.traverseVisible((mesh) => {
    const m = mesh.material;
    if (campus ? mesh.name === 'Gasthuisberg crossing' : m?.fragmentShader?.includes('float paintReturn('))
      materials.add(m);
  });
  const clean = [];
  const oldLamp = U.uTorch.value.clone(),
    oldDir = U.uTorchDir.value.clone(),
    oldDipped = U.uDipped.value;
  function frame() {
    r.setRenderTarget(target);
    r.clear();
    r.render(scene, cam);
    const pixels = new Uint16Array(width * height * 4);
    r.readRenderTargetPixels(target, 0, 0, width, height, pixels);
    return pixels;
  }
  try {
    const ray = cam.getWorldDirection(cam.position.clone());
    ray.y = -0.083;
    ray.normalize();
    U.uTorchDir.value.copy(ray);
    U.uTorch.value.set(cam.position.x + ray.x * 0.66, cam.position.y - 0.6, cam.position.z + ray.z * 0.66, 132);
    U.uDipped.value = 1;
    const a = frame();
    for (const m of materials) {
      const compile = m.onBeforeCompile,
        key = m.customProgramCacheKey;
      clean.push(() => {
        m.customProgramCacheKey = key;
        m.onBeforeCompile = compile;
        m.needsUpdate = true;
      });
      m.customProgramCacheKey = () => key.call(m) + ' no paint return';
      m.onBeforeCompile = function (shader, renderer) {
        compile.call(this, shader, renderer);
        shader.fragmentShader = shader.fragmentShader.replace(/float paintReturn\([^)]*\)\s*\{/, '$& return 0.;');
      };
      m.needsUpdate = true;
    }
    const b = frame();
    let count = 0,
      peak = 0;
    const half = (v) => (v < 1024 ? v / 16777216 : ((v % 1024) + 1024) * 2 ** ((v >> 10) - 25));
    for (let i = 1; i < a.length; i += 4) {
      const gain = half(a[i]) - half(b[i]);
      if (gain > 0.006) count++;
      peak = Math.max(peak, gain);
    }
    return { count, peak, materials: materials.size };
  } finally {
    for (const restore of clean) restore();
    U.uTorch.value.copy(oldLamp);
    U.uTorchDir.value.copy(oldDir);
    U.uDipped.value = oldDipped;
    r.setRenderTarget(prior);
    target.dispose();
  }
}

function angles() {
  const {
    scene,
    lb: {
      e: { r, post },
      U,
    },
  } = window;
  const installed = {
    uniforms: {},
    vertexShader: '#include <project_vertex>',
    fragmentShader: 'void main() {\n#include <opaque_fragment>\n}',
  };
  scene.getObjectByName('Gasthuisberg crossing').material.onBeforeCompile(installed, r);
  const lamp = installed.fragmentShader.match(/uniform float uDipped;[\s\S]*?return illumination;\s*}/)[0];
  const response = installed.fragmentShader.match(/float paintReturn\([\s\S]*?\n}/)[0];
  const prior = r.getRenderTarget(),
    old = post.quad.material,
    target = post.mips[0].clone();
  target.setSize(6, 1);
  const probe = new post.mDown.constructor({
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
    void main(){
      float i=floor(gl_FragCoord.x);
      vec3 eye=vec3(i==1.?7.:0.,1.62,1.);
      vec3 p=vec3(i==3.?15.:0.,i==4.?1.:0.,-15.);
      vec3 n=vec3(0.,i==5.?-1.:1.,0.);
      gl_FragColor=vec4(vec3(paintReturn(p,n,eye,i==2.?1.:0.)),1.);
    }`,
    depthTest: false,
    depthWrite: false,
  });
  try {
    function run() {
      post.pass(probe, target);
      const data = new Uint16Array(24);
      r.readRenderTargetPixels(target, 0, 0, 6, 1, data);
      return Array.from({ length: 6 }, (_, i) => data[4 * i]);
    }
    const on = run();
    probe.uniforms.uTorch.value.w = 0;
    return { on, off: run() };
  } finally {
    post.quad.material = old;
    r.setRenderTarget(prior);
    probe.dispose();
    target.dispose();
  }
}

await lightingWalk('Reflective road paint', async ({ page, arrive, phone, select, shot, aim }) => {
  const crossing = campusCrossings[1];
  const start = campusPoint(crossing, 18, 0);
  const ring = { x: -1194.45, z: -363.1 },
    uphill = { x: ring.x - 22 * Math.sin(0.887), z: ring.z - 22 * Math.cos(0.887) };
  for (const small of [false, true]) {
    const label = small ? 'mini' : 'high';
    if (small) await phone(ring, uphill);
    else await arrive(ring, uphill);
    await select('Resolution', label);
    await select('Street lighting', 'night');
    await select('Weather', 'clear');
    await aim(uphill, -0.163);
    await page.waitForTimeout(720);
    const road = await page.evaluate(checkSurface, false);
    console.log(label, 'lines', road);
    assert.ok(road.count > 30 && road.peak > 0.02);
    await shot(label + '-ring');
    if (small) await phone(start, crossing);
    else await arrive(start, crossing);
    await select('Resolution', label);
    await select('Street lighting', 'night');
    await select('Weather', 'rain');
    await aim(crossing, -0.09);
    await page.waitForFunction(
      () => window.scene.getObjectByName('Gasthuisberg crossing') && window.lb.U.uWet.value > 0.88,
    );
    const bars = await page.evaluate(checkSurface, true);
    const { on, off } = await page.evaluate(angles);
    console.log(label, 'wet crossing', bars, on, off);
    assert.ok(bars.count > 45 && bars.peak > 0.01);
    assert.ok(on[0] > on[2] && on[2] > 0);
    assert.deepEqual([on[1], ...on.slice(3)], [0, 0, 0, 0]);
    assert.ok(off.every((n) => n === 0));
    await shot(label + '-crossing');
  }
});
