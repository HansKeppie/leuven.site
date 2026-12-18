import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { lightingWalk } from './lightingWalk.mjs';

// Exercise the game's shaders on a single foreground sample. Its
// neighbours are either far behind it or on the same flat surface.
function probe() {
  const { post, r } = window.lb.e;
  const mat = post.mBlur;
  const prev = r.getRenderTarget(),
    old = post.quad.material;
  const materials = [],
    targets = [];
  const target = (n) => {
    const t = post.ao.clone();
    t.setSize(n, n);
    targets.push(t);
    return t;
  };
  const draw = (body, t, uniforms = {}) => {
    const shader = new mat.constructor({
      vertexShader: mat.vertexShader,
      fragmentShader: body,
      uniforms,
      depthTest: false,
      depthWrite: false,
    });
    materials.push(shader);
    post.pass(shader, t);
  };
  const pixels = new Uint8Array(4);
  const read = (t, x = 2, y = 2) => {
    r.readRenderTargetPixels(t, x, y, 1, 1, pixels);
    return pixels[0];
  };
  try {
    const raw = target(5),
      depth = target(10),
      filtered = target(5);
    draw('void main(){ gl_FragColor=vec4(distance(gl_FragCoord.xy,vec2(2.5))<.2 ? .75 : .25); }', raw);
    const uniforms = {
      d: { value: depth.texture },
      t: { value: raw.texture },
      px: { value: mat.uniforms.px.value.clone().set(0.2, 0.2) },
      near: { value: 0.1 },
      far: { value: 90 },
    };
    function sample(n, isolated) {
      depth.setSize(n, n);
      draw(
        'void main(){ gl_FragColor=vec4(' +
          (isolated ? 'distance(gl_FragCoord.xy,vec2(5.5))<.2 ? .5 : .98' : '.5') +
          '); }',
        depth,
      );
      draw(mat.fragmentShader, filtered, uniforms);
      return read(filtered);
    }
    const result = { raw: read(raw), isolated: sample(10, true), odd: sample(11, true), level: sample(10, false) };
    const falloff = post.mAo.fragmentShader.split('void main()')[0];
    draw(falloff + 'void main(){gl_FragColor=vec4(aoFalloff(gl_FragCoord.x-.5,2.));}', filtered, {
      d: { value: depth.texture },
    });
    result.falloff = [0, 1, 2, 3].map((x) => read(filtered, x));
    return result;
  } finally {
    post.quad.material = old;
    r.setRenderTarget(prev);
    for (const obj of [...targets, ...materials]) obj.dispose();
  }
}

await lightingWalk('Contact shadows', async ({ page, arrive, walk, shot, look, select, phone }) => {
  const out = process.argv[3] ?? 'shots/contact-shadows';
  const station = { x: 1005, z: -132 },
    stops = { x: 999.63, z: -143.35 };
  await page.setViewportSize({ width: 1119, height: 711 });
  await arrive(station, stops);
  await select('Street lighting', 'day');
  await select('Travel motion', 'reduced');
  const test = await page.evaluate(probe);
  console.log('Isolated sample, flat surface and falloff', test);
  assert.equal(test.raw, test.isolated);
  assert.equal(test.raw, test.odd);
  assert.ok(Math.abs(test.level - 96) <= 1);
  assert.ok(test.falloff.every((v, i) => Math.abs(v - [255, 128, 0, 0][i]) <= 1));
  async function inspect(name) {
    const { raw, filtered, lost, contacts } = await page.evaluate(() => {
      const { post, r } = window.lb.e;
      const { width: w, height: h } = post.ao;
      const sample = (target) => {
        const rgba = new Uint8Array(4 * w * h);
        r.readRenderTargetPixels(target, 0, 0, w, h, rgba);
        return rgba;
      };
      const a = sample(post.ao),
        b = sample(post.ao2);
      let lost = 0,
        contacts = 0;
      for (let i = 0; i < a.length; i += 4) {
        if (a[i] > 100 && b[i] === 0) lost++;
        if (b[i] < 218) contacts++;
      }
      const image = (data) => {
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        for (let y = 0; y < h; y++)
          ctx.putImageData(new ImageData(new Uint8ClampedArray(data.buffer, y * w * 4, w * 4), w, 1), 0, h - 1 - y);
        return canvas.toDataURL().split(',')[1];
      };
      return { raw: image(a), filtered: image(b), lost, contacts };
    });
    console.log(name, { lost, contacts });
    for (const [suffix, base64] of Object.entries({ raw, filtered }))
      await writeFile(join(out, name + '-' + suffix + '.png'), Buffer.from(base64, 'base64'));
    assert.equal(lost, 0);
    assert.ok(contacts > 0);
  }
  await walk({ x: 1004.3, z: -133.5 });
  await look('ground', stops, -0.24);
  await inspect('ground');
  await page.evaluate(() => {
    const { post } = window.lb.e;
    post.aoOn = false;
    const run = post.render;
    post.render = function (scene, cam, o) {
      if (window.skipAO) o = { ...o, contactAO: false };
      return run.call(this, scene, cam, o);
    };
    window.skipAO = true;
  });
  await page.waitForFunction(() => window.lb.e.post.mGrade.uniforms.aoK.value === 0);
  await shot('off');
  await page.evaluate(() => {
    window.skipAO = false;
    window.lb.e.post.aoOn = true;
  });
  await page.waitForFunction(() => window.lb.e.post.mGrade.uniforms.aoK.value > 0);
  await select('Weather', 'rain');
  await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
  await look('wet', stops, 0.08);
  await inspect('wet');
  const street = { x: -74.94749, z: -196.55664 },
    rail = { x: -83.16, z: -192.41 };
  await arrive(street, rail);
  await select('Street lighting', 'day');
  await look('railings', rail, 0.68);
  await inspect('railings');
  await phone(station, stops);
  await inspect('phone');
});
