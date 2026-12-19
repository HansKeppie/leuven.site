import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';
import { bikeShelters, campusPoint, platformPoint } from '../../../shared/gasthuisberg.ts';

// The two colour channels measure incoming sky before and after the
// roof test. Use one draw so the weather and camera are exactly matched.
function sample({ name, yaw }) {
  const {
    e: { r, post },
  } = window.lb;
  const batch = window.scene.getObjectByName(name);
  const old = batch.material,
    probe = old.clone(),
    cam = window.cam.clone();
  const previous = r.getRenderTarget(),
    target = post.ldr.clone();
  const clear = r.getClearColor(old.color.clone()),
    alpha = r.getClearAlpha();
  const w = Math.min(post.ldr.width, 800),
    h = Math.round((w / post.ldr.width) * post.ldr.height);
  target.setSize(w, h);
  target.depthBuffer = true;
  const data = new Uint8Array(w * h * 4);
  probe.customProgramCacheKey = () => old.customProgramCacheKey() + ' sky fractions';
  probe.onBeforeCompile = (shader, renderer) => {
    old.onBeforeCompile.call(old, shader, renderer);
    shader.fragmentShader = shader.fragmentShader
      .replace('outgoingLight+=.29*env;', 'gl_FragColor=vec4(sky,sky*(1.-cover),1.,1.);return;')
      .replace('#include <opaque_fragment>', 'gl_FragColor=vec4(0.);return;');
  };
  const views = [];
  try {
    batch.material = probe;
    r.setClearColor(0, 0);
    r.setRenderTarget(target);
    for (let i = -4; i <= 4; i++) {
      cam.position.copy(window.cam.position);
      cam.position.x += 0.018 * i * Math.cos(yaw);
      cam.position.z -= 0.018 * i * Math.sin(yaw);
      cam.updateMatrixWorld(true);
      r.clear();
      r.render(batch, cam);
      r.readRenderTargetPixels(target, 0, 0, w, h, data);
      let metal = 0,
        open = 0,
        blocked = 0,
        partial = 0;
      for (let j = 0; j < data.length; j += 4) {
        if (!data[j + 2]) continue;
        metal++;
        const before = data[j],
          after = data[j + 1];
        if (before < 32) continue;
        if (after < 0.1 * before) blocked++;
        else if (after > 0.9 * before) open++;
        else partial++;
      }
      views.push({ metal, open, blocked, partial });
    }
  } finally {
    r.setClearColor(clear, alpha);
    r.setRenderTarget(previous);
    batch.material = old;
    target.dispose();
    probe.dispose();
  }
  return views;
}

// Sweep a shallow fan through both open edges of each real roof. This
// isolates the angular transition from subpixel detail on the tubes.
function across({ name, yaw, site }) {
  const {
    e: { post, r },
  } = window.lb;
  const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' };
  window.scene.getObjectByName(name).material.onBeforeCompile(shader, r);
  const fn = shader.fragmentShader.match(/float shelterCover\([\s\S]*?\n  }/)[0];
  const prev = r.getRenderTarget(),
    old = post.quad.material,
    target = post.ldr.clone();
  target.setSize(129, 2);
  const test = new post.mDown.constructor({
    vertexShader: post.mDown.vertexShader,
    fragmentShader:
      fn +
      `
     void main(){
       float d=gl_FragCoord.y>1.?1.:-1.;
       float side=d*(gl_FragCoord.x-.5)/64.;
       vec3 ray=normalize(vec3(side*${Math.sin(yaw).toFixed(7)},1.,side*${Math.cos(yaw).toFixed(7)}));
       float k=shelterCover(vec3(0.,.45,0.),ray,${site}.0,.01);
       gl_FragColor=vec4(k,k,k,1.);
     }`,
    depthWrite: false,
    depthTest: false,
  });
  try {
    post.pass(test, target);
    const pixels = new Uint8Array(129 * 2 * 4);
    r.readRenderTargetPixels(target, 0, 0, 129, 2, pixels);
    return [0, 1].map((y) => Array.from({ length: 129 }, (_, i) => pixels[4 * (y * 129 + i)]));
  } finally {
    post.quad.material = old;
    r.setRenderTarget(prev);
    target.dispose();
    test.dispose();
  }
}

await lightingWalk('Sheltered rail reflections', async ({ page, arrive, aim, select, shot, phone }) => {
  const sites = bikeShelters.map((site, index) => ({
    name: 'Fietsenparking ' + (index ? 'West' : 'Oost'),
    id: index ? 'west' : 'oost',
    yaw: site.yaw,
    start: campusPoint(site, 2.52, 2.53),
    face: campusPoint(site, 1.35, -0.32),
    pitch: -0.39,
  }));
  sites.push({
    name: 'Gasthuisberg platform',
    id: 'platform',
    start: platformPoint(-2.7, 0.45),
    face: platformPoint(-2.5, -1.69),
    yaw: 0.104,
    pitch: -0.16,
  });
  for (const small of [false, true])
    for (const site of sites) {
      const { name, id, start, face, pitch } = site;
      if (small) await phone(start, face);
      else await arrive(start, face);
      await page.waitForFunction((name) => window.scene.getObjectByName(name)?.visible, name, { timeout: 8500 });
      await aim(face, pitch);
      await select('Street lighting', 'day');
      await select('Weather', 'clear');
      const label = (small ? 'mini-' : '') + id;
      await shot(label);
      await select('Weather', 'rain');
      await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
      await shot(label + '-rain');
      const views = await page.evaluate(sample, site);
      const ramps = await page.evaluate(across, { ...site, site: sites.indexOf(site) + 1 });
      for (const ramp of ramps) {
        assert.equal(ramp[0], 255);
        assert.equal(ramp.at(-1), 0);
        assert.ok(ramp.slice(1).every((v, i) => v <= ramp[i] && ramp[i] - v < 64));
      }
      const ratio = (v) => v.blocked / Math.max(1, v.open + v.blocked + v.partial);
      const max = Math.max(...views.slice(1).map((v, i) => Math.abs(ratio(v) - ratio(views[i]))));
      console.log(label, views[4], max);
      assert.ok(views.every((v) => v.blocked > 0 && v.open > 0));
      assert.ok(max < 0.2);
      await select('Street lighting', 'night');
      await page.waitForFunction(() => window.lb.U.uLamps.value > 0.97);
      if (await page.evaluate(() => window.lb.U.uTorch.value.w > 0)) await page.keyboard.press('t');
      await page.waitForTimeout(500);
      await shot(label + '-night');
      await page.keyboard.press('t');
      await page.waitForFunction(() => window.lb.U.uTorch.value.w > 1);
      await shot(label + '-torch');
    }
});
