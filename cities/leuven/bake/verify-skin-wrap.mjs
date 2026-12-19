import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';
import { chipShop, pepas } from '../../../shared/pepas.ts';
import { emergencyRoom } from '../../../shared/spoed.ts';
import { brusselsestraat as gallery, storefrontPoint as at } from '../../../shared/streetDetails.ts';

// Draw a fixed pose with the actual light and shadow maps, then remove
// only the diffuse correction. Keep the angular texture size the same.
async function compare({ name, rounds }) {
  const {
    scene,
    cam,
    lb: {
      e: { r, post },
    },
  } = window;
  const root = scene.getObjectByName(name);
  const desk = name.includes('StaffHead');
  let head = desk ? root : null;
  if (!desk)
    root.traverse((o) => {
      if (o.visible && o.material?.defines?.LEUVEN_PORTRAIT) head = o;
    });
  if (!head) throw Error('Missing face on ' + name);
  const surface = head.material;
  const previous = r.getRenderTarget(),
    target = post.ldr.clone();
  const size = window.innerWidth < 500 ? 240 : 480;
  target.depthBuffer = true;
  target.setSize(size, size);
  const clear = r.getClearColor(surface.color.clone()),
    alpha = r.getClearAlpha();
  const camera = cam.clone();
  const group = scene.clone(false);
  group.background = null;
  group.matrixWorldAutoUpdate = false;
  const lights = [];
  scene.traverseVisible((o) => {
    if (o.isLight) lights.push(o);
  });
  // MeshStandardMaterial.clone resets custom defines. Retain the portrait
  // key so a copy cannot silently reuse the hands or clothing program.
  const zero = surface.clone();
  zero.defines = { ...surface.defines };
  zero.customProgramCacheKey = () => surface.customProgramCacheKey() + ' no diffuse wrap';
  zero.onBeforeCompile = (s, renderer) => {
    surface.onBeforeCompile.call(surface, s, renderer);
    const stage = desk ? 'vertexShader' : 'fragmentShader';
    s[stage] = s[stage].replace(
      /vec3 skinWrap\(float cosine\) \{[\s\S]+?\n  \}/,
      'vec3 skinWrap(float cosine){return vec3(0.);}',
    );
  };
  const flat = zero.clone();
  flat.defines = { ...surface.defines };
  flat.customProgramCacheKey = () => surface.customProgramCacheKey() + ' no counter spill or wrap';
  flat.onBeforeCompile = (s, renderer) => {
    zero.onBeforeCompile(s, renderer);
    s.fragmentShader = s.fragmentShader.replace('irradiance+=counterIrradiance(vStreetWorld,streetReceiver);', '');
  };
  const centre = desk
    ? head.localToWorld(cam.position.clone().set(0, 0.1, 0.01))
    : root.getObjectByName('neck').getWorldPosition(cam.position.clone());
  if (!desk) centre.y += 0.11;
  const forward = cam.position
    .clone()
    .set(0.32, 0.08, 0.92)
    .applyQuaternion(root.getWorldQuaternion(root.quaternion.clone()));
  function frame(scale) {
    camera.position.copy(centre).addScaledVector(forward, scale);
    camera.lookAt(centre);
    camera.clearViewOffset();
    camera.fov = 30;
    camera.aspect = 1;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  }
  const gl = r.getContext(),
    timer = rounds && gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const gpu = [],
    repeats = 7;
  function draw(material, timed = false, fullScene = false) {
    head.material = material;
    r.setClearColor(0, 0);
    const q = timed && gl.createQuery();
    if (q) gl.beginQuery(timer.TIME_ELAPSED_EXT, q);
    for (let i = 0; i < (timed ? repeats : 1); i++) {
      r.clear();
      r.render(fullScene ? scene : group, camera);
    }
    if (q) {
      gl.endQuery(timer.TIME_ELAPSED_EXT);
      gpu.push({ q, changed: material === surface });
      return;
    }
    const pixels = new Uint8Array(size * size * 4);
    r.readRenderTargetPixels(target, 0, 0, size, size, pixels);
    return pixels;
  }
  const diff = (a, b, mask) => {
    let count = 0,
      changed = 0,
      sum = 0,
      peak = 0,
      outside = 0,
      total = 0;
    for (let i = 0; i < a.length; i += 4) {
      if (a[i + 3] === 0) continue;
      count++;
      let pixel = 0;
      for (let j = i; j < i + 3; j++) {
        const d = a[j] - b[j];
        sum += d;
        total += Math.abs(d);
        pixel = Math.max(pixel, Math.abs(d));
      }
      if (pixel) {
        changed++;
        if (mask && !mask[i + 3]) outside++;
        peak = Math.max(peak, pixel);
      }
    }
    return { count, changed, peak, outside, mean: sum / count / 3, absolute: total / count / 3 };
  };
  const preview = [];
  if (!desk && surface.map.image.width === 1376) {
    for (const t of [surface.map, surface.normalMap]) {
      const image = await createImageBitmap(window.skinSources.get(t.image), {
        imageOrientation: 'from-image',
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none',
        resizeWidth: 344,
        resizeQuality: 'medium',
      });
      const small = t.clone();
      small.source = new t.source.constructor(image);
      small.needsUpdate = true;
      preview.push(small);
    }
  }
  const result = { lights: lights.length, material: surface.name, width: surface.map?.image.width };
  const visible = root.visible,
    culled = head.frustumCulled,
    oldShadow = r.shadowMap.autoUpdate;
  try {
    root.visible = true;
    head.frustumCulled = false;
    r.shadowMap.autoUpdate = false;
    r.setRenderTarget(target);
    r.setClearColor(0, 0);
    group.children = [...lights, head];
    frame(1);
    const mask = draw(surface);
    result.wrap = diff(mask, draw(zero));
    result.face = diff(mask, draw(flat));
    result.backdrop = diff(draw(surface, false, true), draw(flat, false, true), mask);
    group.children = [...lights, root];
    result.clothes = diff(draw(surface), draw(flat), mask);
    group.children = [...lights, head];
    if (preview.length) {
      frame(9.5);
      const old = draw(flat),
        now = draw(surface);
      const small = (base) => {
        const m = base.clone();
        m.defines = { ...base.defines };
        m.onBeforeCompile = base.onBeforeCompile;
        m.customProgramCacheKey = () => base.customProgramCacheKey();
        [m.map, m.normalMap] = preview;
        try {
          return draw(m);
        } finally {
          m.dispose();
        }
      };
      result.jump = [diff(old, small(flat)), diff(now, small(surface))];
    }
    if (timer) {
      frame(1);
      draw(flat);
      draw(surface);
      for (let i = 0; i < rounds; i++) {
        draw(i % 2 ? surface : flat, true);
        draw(i % 2 ? flat : surface, true);
      }
    }
  } finally {
    head.material = surface;
    root.visible = visible;
    head.frustumCulled = culled;
    r.shadowMap.autoUpdate = oldShadow;
    r.setRenderTarget(previous);
    r.setClearColor(clear, alpha);
    group.children = [];
    target.dispose();
    zero.dispose();
    flat.dispose();
    for (const t of preview) {
      t.image.close();
      t.dispose();
    }
  }
  try {
    if (gpu.length) {
      for (let i = 0; i < 180 && !gl.getQueryParameter(gpu.at(-1).q, gl.QUERY_RESULT_AVAILABLE); i++)
        await new Promise(requestAnimationFrame);
      if (!gl.getQueryParameter(gpu.at(-1).q, gl.QUERY_RESULT_AVAILABLE) || gl.getParameter(timer.GPU_DISJOINT_EXT))
        return result;
      const values = [[], []];
      for (const { q, changed } of gpu)
        values[+changed].push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6 / repeats);
      const median = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
      result.ms = values.map(median);
      result.cost = median(values[1].map((x, i) => x - values[0][i]));
    }
    return result;
  } finally {
    for (const { q } of gpu) gl.deleteQuery(q);
  }
}

await lightingWalk('Faces in mixed light', async ({ page, arrive, phone, select, shot }) => {
  await page.addInitScript(() => {
    window.skinSources = new WeakMap();
    const decode = window.createImageBitmap;
    window.createImageBitmap = async (...args) => {
      const result = await decode(...args);
      if (result.width === 1376 && result.height === 1472) window.skinSources.set(result, args[0]);
      return result;
    };
  });
  const rounds = process.argv.includes('--gpu') ? 24 : 0;
  const east = at(gallery, -5.35, 1.62),
    west = at(gallery, 5.35, 1.62),
    desk = emergencyRoom.at(-0.859, -20.01);
  for (const mini of [false, true]) {
    for (const [site, name, from, to, label] of [
      ['counter', 'Pepas customer', chipShop.approach, pepas],
      ['desk', 'Spoed_StaffHead_Visitor', emergencyRoom.at(-0.83, -16.3), desk, 'Reception and waiting room'],
      ['gallery', 'Local player', east, west],
    ]) {
      if (mini) await phone(from, to, label);
      else await arrive(from, to, undefined, false, label);
      if (site === 'counter') {
        if (!mini) await page.keyboard.press('h');
        await page.getByRole('button', { name: 'Enter Pepas (E)', exact: true }).waitFor();
        await page.keyboard.press('e');
      }
      if (site === 'gallery') await page.keyboard.press('v');
      await select('Weather', 'clear');
      await select('Travel motion', 'reduced');
      await page.waitForFunction(
        (name) =>
          window.scene.getObjectByName(name)?.getObjectByName('neck') ||
          window.scene.getObjectByName('Spoed_StaffHead_Visitor'),
        name,
      );
      for (const light of ['day', 'dusk']) {
        await select('Street lighting', light);
        await page.waitForTimeout(740);
        const tag = [site, mini ? 'mini' : 'desktop', light].join('-');
        await shot(tag);
        const v = await page.evaluate(compare, { name, rounds });
        console.log(tag, JSON.stringify(v));
        assert.ok(v.face.count > 1000 && v.face.changed > 0 && v.wrap.changed > 0);
        assert.ok(Math.abs(v.face.mean) < 3);
        if (site === 'counter') assert.ok(v.face.peak > v.wrap.peak);
        if (site === 'gallery') assert.equal(v.face.absolute, v.wrap.absolute);
        assert.equal(v.clothes.outside, 0);
        assert.equal(v.backdrop.outside, 0);
        if (site !== 'desk') {
          assert.equal(v.width, 1376);
          assert.ok(v.jump[1].absolute <= v.jump[0].absolute + 0.5);
        }
      }
    }
  }
});
