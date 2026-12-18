import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';
import { brusselsestraat as gallery, storefrontPoint as at } from '../../../shared/streetDetails.ts';

import { arcadeDatum } from '../../../shared/marketGallery.ts';

// Sample the actual material at ankle, face and upper-storey height.
// Keep the cloud term fixed on each row to compare identical positions.
function sample({ wall, angle, datum }) {
  const { e, U } = window.lb,
    { post, r } = e;
  let code;
  window.scene.traverseVisible((obj) => {
    const shader = obj.material?.fragmentShader;
    if (!shader?.includes('vec3 galleryFill(')) return;
    const i = shader.indexOf('vec3 galleryFill(');
    code = shader.slice(i, shader.indexOf('\n}', i) + 2);
  });
  if (!code) throw Error('Missing gallery lighting');
  const prev = r.getRenderTarget(),
    old = post.quad.material,
    mat = post.mBlur;
  const strip = post.ao.clone();
  strip.setSize(256, 5);
  const test = new mat.constructor({
    vertexShader: mat.vertexShader,
    uniforms: {
      sun: U.uSunCol,
      centre: { value: U.uSkyCol.value.clone().set(wall.x, datum, wall.z) },
      angle: { value: angle },
    },
    fragmentShader: `
    uniform vec3 sun,centre;
    uniform float angle;
    float cloudLight(vec3 world){return gl_FragCoord.y>4.?.38:1.;}
    ${code}
    void main(){
      vec3 opening=vec3(sin(angle),0.,-cos(angle));
      vec3 along=vec3(opening.z,0.,-opening.x);
      float y=floor(gl_FragCoord.y);
      float h=y==0.?.02:y==2.?7.2:1.55;
      float depth=y==0.?1.62:y==3.?5.:.33;
      vec3 world=centre+along*((gl_FragCoord.x-128.5)*.05)+opening*depth+vec3(0.,h,0.);
      gl_FragColor=vec4(.5*galleryFill(world,y==0.?vec3(0.,1.,0.):opening,sun),1.);
    }`,
    depthTest: false,
    depthWrite: false,
  });
  const result = new Uint8Array(256 * 5 * 4);
  try {
    post.pass(test, strip);
    r.readRenderTargetPixels(strip, 0, 0, 256, 5, result);
    const rgb = (row, col = 128) => Array.from(result.slice(4 * (row * 256 + col), 4 * (row * 256 + col) + 3));
    let step = 0;
    for (let i = 1; i < 256; i++)
      for (let c = 0; c < 3; c++) step = Math.max(step, Math.abs(rgb(1, i)[c] - rgb(1, i - 1)[c]));
    return {
      floor: rgb(0),
      wall: rgb(1),
      pier: rgb(1, 158),
      exit: rgb(1, 246),
      above: rgb(2),
      street: rgb(3),
      cloud: rgb(4),
      step,
    };
  } finally {
    post.quad.material = old;
    r.setRenderTarget(prev);
    strip.dispose();
    test.dispose();
  }
}

await lightingWalk('Warmth in the gallery', async ({ page, arrive, walk, shot, look, select, phone }) => {
  const east = at(gallery, -5.35, 1.62),
    west = at(gallery, 5.35, 1.62),
    centre = at(gallery, 0, 1.62);
  await page.setViewportSize({ width: 1120, height: 710 });
  await arrive(east, west, () => window.scene.getObjectByName('Brusselsestraat · gallery')?.visible);
  await select('Street lighting', 'day');
  await select('Weather', 'clear');
  await select('Travel motion', 'reduced');
  await look('entrance', west, 0.14);
  await page.keyboard.press('v');
  await walk(centre);
  for (const phase of ['day', 'dusk', 'night']) {
    await select('Street lighting', phase);
    await page.waitForTimeout(500);
    await shot('walker-' + phase);
    const probe = await page.evaluate(sample, {
      wall: gallery,
      angle: (gallery.bearing * Math.PI) / 180,
      datum: arcadeDatum,
    });
    console.log(phase, probe);
    for (const color of [probe.street, probe.above, probe.exit]) assert.ok(color.every((v) => Math.abs(v - 128) <= 1));
    assert.ok(probe.step < 6 && probe.floor[2] < 110);
    if (phase === 'night') {
      assert.equal(probe.wall[0], probe.wall[2]);
      assert.deepEqual(probe.cloud, probe.wall);
    } else {
      assert.ok(probe.wall[0] > probe.wall[2] + 30);
      assert.ok(probe.wall[0] > probe.pier[0] + 12);
      assert.ok(probe.wall[0] > probe.cloud[0] + 24);
    }
  }
  await page.keyboard.press('v');
  await select('Street lighting', 'day');
  await look('stone', at(gallery, 2.4, 0.15), 0.17);
  await walk(west);
  await look('reverse', east, 0.28);
  await phone(east, west);
});
