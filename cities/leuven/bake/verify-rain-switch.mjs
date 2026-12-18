import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';

// Compare the first turn and the first switch to rain in one fresh
// browser. Observe actual links without polling the GPU for extra status.
async function turn() {
  const { e, U } = window.lb;
  const { post, r } = e;
  const render = post.render,
    draw = r.renderBufferDirect;
  const weather = document.querySelector('[aria-label="Weather"]');
  const ready = r.properties.has(window.scene.getObjectByName('Street rain').material);
  const links = [],
    times = [],
    target = post.rt;
  const before = r.info.programs.length;
  const start = window.cam.quaternion.clone();
  r.renderBufferDirect = function (camera, scene, geometry, material, object) {
    const count = r.info.programs.length;
    const value = draw.apply(this, arguments);
    if (r.info.programs.length > count) links.push([times.length, object.name || material.name || material.type]);
    return value;
  };
  try {
    await new Promise((resolve) => {
      post.render = function (scene, camera, ...args) {
        const i = times.length;
        times.push(performance.now());
        if (i === 120) {
          weather.value = 'rain';
          weather.dispatchEvent(new Event('change', { bubbles: true }));
        }
        start.copy(camera.quaternion);
        camera.rotateY(0.65 * Math.sin((i * Math.PI) / 60));
        camera.updateMatrixWorld(true);
        try {
          render.call(this, scene, camera, ...args);
        } finally {
          camera.quaternion.copy(start);
          camera.updateMatrixWorld(true);
        }
        if (i === 240) resolve();
      };
    });
    function phase(offset) {
      const ms = times
        .slice(offset + 1, offset + 121)
        .map((v, i) => v - times[i + offset])
        .sort((a, b) => a - b);
      return { p95: +ms[113].toFixed(1), worst: +ms[119].toFixed(1), misses: ms.filter((x) => x > 25).length };
    }
    return {
      ready,
      sameTarget: target === post.rt,
      rain: U.uShower.value,
      before,
      after: r.info.programs.length,
      memory: { ...r.info.memory },
      links,
      dry: phase(0),
      wet: phase(120),
    };
  } finally {
    post.render = render;
    r.renderBufferDirect = draw;
  }
}

await lightingWalk('First rain', async ({ page, arrive, select, shot, phone, walk }) => {
  if (process.argv.includes('--no-parallel'))
    await page.addInitScript(() => {
      const gl = WebGL2RenderingContext.prototype,
        get = gl.getExtension;
      gl.getExtension = function (name) {
        return name === 'KHR_parallel_shader_compile' ? null : get.apply(this, arguments);
      };
    });
  const station = { x: 1005, z: -132 },
    crossing = { x: 999.63, z: -143.35 };
  await page.setViewportSize({ width: 1120, height: 710 });
  for (const [name, here, facing, light] of [
    ['station', station, crossing, 'dusk'],
    ['bike', { x: 203.57685, z: 146.79485 }, { x: 212.291, z: 141.897 }, 'day'],
  ]) {
    await arrive(here, facing);
    await select('Street lighting', light);
    await select('Weather', 'clear');
    await page.waitForTimeout(1300);
    await shot(name + '-dry');
    const result = await page.evaluate(turn);
    console.log(name, result);
    assert.ok(result.rain > 0.9);
    if (process.argv.includes('--prepared')) assert.ok(result.ready);
    if (result.ready && result.sameTarget) assert.ok(!result.links.some(([, n]) => n === 'Street rain'));
    await shot(name + '-rain');
  }
  await arrive(station, crossing);
  await select('Street lighting', 'dusk');
  await walk({ x: 1004.3, z: -133.5 });
  await phone(station, crossing);
  await select('Street lighting', 'dusk');
  await select('Weather', 'rain');
  await page.waitForFunction(() => window.lb.U.uShower.value > 0.91);
  await shot('phone-wet');
});
