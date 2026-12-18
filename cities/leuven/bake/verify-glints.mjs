import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';

// Repeat the same low camera pass with the game's ground materials. Isolate
// the sharp solar highlight so changing traffic, raindrops and clouds do
// not register as flashes. The broad sky and other lighting remain in the
// unmodified street captures.
function highlights() {
  const { e, U } = window.lb,
    { post, r } = e;
  const prev = r.getRenderTarget(),
    oldPx = U.uPx.value,
    wet = U.uWet.value;
  const scene = window.scene,
    cam = window.cam.clone();
  const meshes = [],
    shaders = new Map();
  scene.traverseVisible((obj) => {
    const m = obj.material;
    if (!m?.fragmentShader?.includes('uPal[41]') || !m.fragmentShader.includes('vec3 reflection=reflect(-V,N)'))
      return;
    meshes.push(obj);
    if (shaders.has(m)) return;
    shaders.set(m, m.fragmentShader);
    m.fragmentShader = m.fragmentShader
      .replace('vec3 c=litSurface(alb,N,vW,surfaceAO,geometryNormal);', 'vec2 sunSample=vec2(0.);vec3 c=vec3(0.);')
      .replace(
        /c\+=uSunCol\*(.+?)\*discVisibility\(reflection\).*?;/,
        'sunSample=vec2($1,pow(max(dot(reflection,uSunDisc),0.),95.));',
      )
      .replace('gl_FragColor=vec4(fog(c,vW,cameraPosition),1.);', 'gl_FragColor=vec4(sunSample,setts?1.:0.,1.);');
    m.needsUpdate = true;
  });
  const street = new scene.constructor();
  street.matrixWorldAutoUpdate = false;
  street.children = meshes;
  const target = post.ao.clone();
  target.depthBuffer = true;
  const start = cam.position.clone();
  const sizes = [];
  const oldColor = r.getClearColor(U.uSkyCol.value.clone()),
    oldAlpha = r.getClearAlpha();
  try {
    U.uWet.value = 0.65;
    r.setClearColor(0, 0);
    for (const [w, h] of [
      [640, 400],
      [384, 240],
    ]) {
      const samples = [new Uint8Array(4 * w * h), new Uint8Array(4 * w * h), new Uint8Array(4 * w * h)];
      target.setSize(w, h);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      U.uPx.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / h;
      const filtered = { flashes: 0, energy: 0 },
        original = { flashes: 0, energy: 0 };
      let stone = 0;
      for (let f = 0; f < 32; f++) {
        cam.position.copy(start);
        cam.position.y -= 0.53;
        cam.position.z += f * 0.072;
        cam.updateMatrixWorld(true);
        r.setRenderTarget(target);
        r.clear();
        r.render(street, cam);
        const a = samples[f % 3],
          b = samples[(f + 2) % 3],
          c = samples[(f + 1) % 3];
        r.readRenderTargetPixels(target, 0, 0, w, h, a);
        if (f < 2) continue;
        // A flash must be brighter than the four adjacent pixels
        // and both neighbouring frames. Both red (filtered) and green
        // (plain power lobe) see exactly the same stones on this frame.
        const count = (i, stats) => {
          stats.energy += b[i];
          if (b[i] < 120) return;
          if (b[i] - Math.max(a[i], c[i], b[i - 4], b[i + 4], b[i - w * 4], b[i + w * 4]) > 65) stats.flashes++;
        };
        for (let y = 1; y < 0.68 * h; y++)
          for (let x = 1; x < w - 1; x++) {
            const i = 4 * (y * w + x);
            if (!b[i + 2]) continue;
            stone++;
            count(i, filtered);
            count(i + 1, original);
          }
      }
      sizes.push({ w, h, stone, filtered, original });
    }
    return { start, sun: U.uSunDisc.value.toArray(), meshes: meshes.length, sizes };
  } finally {
    for (const [m, source] of shaders) {
      m.fragmentShader = source;
      m.needsUpdate = true;
    }
    r.setRenderTarget(prev);
    r.setClearColor(oldColor, oldAlpha);
    U.uPx.value = oldPx;
    U.uWet.value = wet;
    target.dispose();
    street.children = [];
  }
}
await lightingWalk('Naamsestraat wet stone', async ({ page, arrive, look, select, shot, phone, position }) => {
  const here = { x: -0.53, z: 305 },
    to = { x: -1.6, z: 335.5 };
  await page.setViewportSize({ width: 1120, height: 710 });
  await arrive(here, to);
  await select('Street lighting', 'day');
  await select('Weather', 'clear');
  await select('Travel motion', 'reduced');
  await page.waitForFunction(() => window.lb.U.uStreetMaterials.value > 0.5);
  await look('road', to, -0.31);
  const data = await page.evaluate(highlights);
  console.table(
    data.sizes.map(({ w, h, stone, filtered, original }) => ({
      w,
      h,
      stone,
      before: original.flashes,
      after: filtered.flashes,
      energy: filtered.energy / original.energy,
    })),
  );
  for (const { stone, filtered, original } of data.sizes) {
    assert.ok(stone > 500000 && original.flashes > 500);
    assert.ok(filtered.flashes < original.flashes * 0.9);
    assert.ok(Math.abs(filtered.energy / original.energy - 1) < 0.1);
  }
  await page.keyboard.press('h');
  await page.keyboard.press('c');
  await page.locator('.street-head span:text("Cycling")').waitFor({ timeout: 5000 });
  await page.keyboard.press('h');
  await select('Weather', 'auto');
  await page.waitForFunction(() => window.lb.U.uShower.value > 0.24);
  await shot('drizzle');
  const start = await position();
  await page.keyboard.down('w');
  try {
    for (let i = 0; i < 6; i++) {
      await page.waitForTimeout(300);
      await shot('ride-' + i);
    }
  } finally {
    await page.keyboard.up('w');
  }
  const end = await position();
  console.log({ start, end });
  assert.ok(end.z - start.z > 1);
  await phone(here, to);
  await select('Weather', 'rain');
  await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
  await shot('phone-rain');
});
