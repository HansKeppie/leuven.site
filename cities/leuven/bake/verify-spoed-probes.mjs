import assert from 'node:assert/strict';
import { emergencyRoom as room, spoed } from '../../../shared/spoed.ts';
import { lightingWalk } from './lightingWalk.mjs';

// Compare the installed material on the same skin, sleeve and rim normals.
// Only this check draws the strip or reads any pixels back from the GPU.
function measure({ x, z, yaw }) {
  const {
    e: { post, r },
  } = window.lb;
  const rider = window.scene.getObjectByName('Spoed_Rider_Visitor');
  const shader = {
    uniforms: {},
    vertexShader: '#include <project_vertex>',
    fragmentShader: '#include <emissivemap_fragment>',
  };
  rider.material.onBeforeCompile(shader, r);
  const source = shader.vertexShader.match(/uniform vec3 visitorSky;[\s\S]*?return mix\(bay,lobby,inside\);\s*}/)[0];
  const camera = window.cam;
  const prev = r.getRenderTarget(),
    old = post.quad.material;
  const target = post.mips[0].clone();
  target.setSize(76, 3);
  const test = new post.mDown.constructor({
    uniforms: {
      visitorSky: { value: shader.uniforms.visitorSky.value.clone().set(0.5, 0.6, 0.75) },
      eye: { value: camera.matrixWorldInverse },
    },
    vertexShader: post.mDown.vertexShader,
    fragmentShader: `
    ${source}
    uniform mat4 eye;
    void main(){
      float i=floor(gl_FragCoord.x),part=floor(gl_FragCoord.y);
      // Cross the threshold in five-centimetre steps. Finish at the aisle,
      // orange seats and desk, then compare the old view-space fill.
      vec2 local=vec2(-.91,-10.59-.05*min(i,72.));
      if(i==73.)local=vec2(.1,-16.5);
      if(i==74.)local=vec2(-4.2,-16.5);
      mat2 rotate=mat2(${Math.cos(yaw)},${-Math.sin(yaw)},${Math.sin(yaw)},${Math.cos(yaw)});
      vec2 q=vec2(${x},${z})+rotate*local;
      vec3 n=part==0.?normalize(vec3(.25,.05,-1.)):part==1.?normalize(vec3(.74,.67,.0)):vec3(1.,0.,0.);
      n.xz=rotate*n.xz;
      vec3 viewNormal=mat3(eye)*n;
      vec3 worldNormal=normalize(viewNormal*mat3(eye));
      vec3 fill=visitorFill(vec3(q.x,60.,q.y),worldNormal);
      if(i==75.)fill=vec3(.46+.12*max(0.,viewNormal.z));
      gl_FragColor=vec4(fill,1.);
    }`,
    depthTest: false,
    depthWrite: false,
  });
  try {
    post.pass(test, target);
    const pixels = new Uint16Array(76 * 3 * 4);
    r.readRenderTargetPixels(target, 0, 0, 76, 3, pixels);
    const half = (v) => (v < 1024 ? v / 16777216 : ((v % 1024) + 1024) * 2 ** ((v >> 10) - 25));
    return Array.from({ length: 3 }, (_, j) =>
      Array.from({ length: 76 }, (_, i) => [0, 1, 2].map((k) => half(pixels[(j * 76 + i) * 4 + k]))),
    );
  } finally {
    post.quad.material = old;
    r.setRenderTarget(prev);
    target.dispose();
    test.dispose();
  }
}

await lightingWalk('Spoed room light', async ({ page, arrive, select, look, walk, phone }) => {
  const at = room.at;
  const ready = () => !!window.scene.getObjectByName('Spoed_Rider_Visitor');
  const label = 'Reception and waiting room';
  const position = at(2.26, -15.58);
  await arrive(position, at(-0.91, -12.1), ready, false, label);
  for (const tier of ['high', 'mini']) {
    await select('Resolution', tier);
    await select('Travel motion', 'reduced');
    await select('Weather', tier === 'high' ? 'clear' : 'rain');
    await select('Street lighting', tier === 'high' ? 'day' : 'dusk');
    await look(tier + '-door', at(-0.91, -11.2), -0.17);
    const fromDoor = await page.evaluate(measure, spoed);
    await look(tier + '-desk', at(-0.91, -18.54), -0.225);
    const fromDesk = await page.evaluate(measure, spoed);
    let turn = 0,
      prior = 0,
      step = 0;
    for (const [j, row] of fromDesk.entries()) {
      assert.ok(row[0][2] - row[0][0] > 0.09);
      assert.ok(row[72][0] - row[72][2] > 0.03);
      assert.ok(row[74][0] - row[73][0] > 0.029);
      for (const [i, sample] of row.entries())
        for (const [k, v] of sample.entries()) {
          const change = Math.abs(v - fromDoor[j][i][k]);
          if (i === 75) prior = Math.max(prior, change);
          else turn = Math.max(turn, change);
          if (i > 0 && i <= 72) step = Math.max(step, Math.abs(v - row[i - 1][k]));
        }
    }
    console.log(tier, { turn, prior, step });
    assert.ok(turn < 0.002 && prior > 0.05 && step < 0.009);
    await look(tier + '-seats', at(-4.193, -17.51), -0.12);
  }
  await walk(at(0, -14.35));
  await walk(at(0, -10.4));
  await look('bay', at(-0.91, -4.55), -0.18);
  await phone(at(0.83, -16.3), at(0.83, -19.35), label);
  await page.waitForFunction(ready);
});
