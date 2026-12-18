import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';

// A row of windows at known distances. Trace from a puddle 3 m in
// front of the camera, with the eye 1.6 m above the road.
function probe() {
  const { post, r } = window.lb.e,
    mat = post.mGrade;
  const shader = mat.fragmentShader;
  const start = shader.indexOf('vec3 wetReflection(');
  if (start < 0) throw Error('Missing wet reflection shader');
  const code = shader.slice(start, shader.indexOf('vec3 streetLight(', start));
  const lz = shader.slice(shader.indexOf('float lz('), shader.indexOf('vec3 agx('));
  const prev = r.getRenderTarget(),
    old = post.quad.material;
  const depth = post.rt.clone(),
    out = post.ao.clone();
  depth.samples = 0;
  depth.setSize(256, 256);
  out.setSize(128, 1);
  const clip = mat.uniforms.clipFromWorld.value.clone().identity();
  clip.elements[11] = 1;
  clip.elements[15] = 0;
  const uniforms = {
    near: { value: 0.1 },
    far: { value: 200 },
    mode: { value: 0 },
    d: { value: depth.depthTexture },
    clipFromWorld: { value: clip },
  };
  const make = (body, writes) =>
    new mat.constructor({
      uniforms,
      vertexShader: mat.vertexShader,
      fragmentShader: 'uniform float near,far,mode; varying vec2 vUv;\n' + body,
      depthTest: writes,
      depthWrite: writes,
    });
  const scene = make(
    `
    void main(){
      float z=3.25+26.*clamp((vUv.x-.25)*2.,0.,1.);
      if(mode==1.)z=vUv.y>=.5?4.8:far;
      if(mode==2.)z=9.;
      if(mode==3.)z=far;
      if(mode==4.){
        float x=vUv.x*2.-1.;
        float t=34.+16.*(x+.5);
        z=3.+t/length(vec3(x,1.6/3.,1.));
      }
      gl_FragDepth=far*(1.-near/z)/(far-near);
      gl_FragColor=vec4(0.);
    }`,
    true,
  );
  const test = make(
    `
    uniform highp sampler2D d;
    uniform mat4 clipFromWorld;
    ${lz}
    ${code}
    void main(){
      float x=mode==2.?(.8+.2*vUv.x):vUv.x-.5;
      vec3 hit=wetReflection(vec3(3.*x,-1.6,3.),normalize(vec3(x,1.6/3.,1.)));
      float z=3.25+26.*vUv.x;
      float expected=.5+.8*(1./3.-2./z);
      gl_FragColor=vec4(hit.z,abs(expected-hit.y)*16.,hit.y,1.);
    }`,
    false,
  );
  function row(mode) {
    uniforms.mode.value = mode;
    r.setRenderTarget(depth);
    r.clear();
    post.pass(scene, depth);
    post.pass(test, out);
    const pixels = new Uint8Array(128 * 4);
    r.readRenderTargetPixels(out, 0, 0, 128, 1, pixels);
    return Array.from({ length: 128 }, (_, i) => ({ weight: pixels[i * 4], error: pixels[i * 4 + 1] / 16 / 255 }));
  }
  try {
    const windows = row(0),
      foreground = row(1),
      edge = row(2),
      empty = row(3),
      distance = row(4);
    return {
      windows: windows.filter((v) => v.weight >= 240).length,
      maxError: Math.max(...windows.map((v) => v.error)),
      foreground: Math.max(...foreground.map((v) => v.weight)),
      distance: distance.map((v) => v.weight),
      edge: edge.map((v) => v.weight),
      empty: Math.max(...empty.map((v) => v.weight)),
    };
  } finally {
    post.quad.material = old;
    r.setRenderTarget(prev);
    for (const obj of [depth, out, scene, test]) obj.dispose();
  }
}

await lightingWalk('Station reflections', async ({ page, arrive, walk, shot, look, select, phone }) => {
  const here = { x: 1005, z: -132 },
    stops = { x: 999.63, z: -143.35 };
  await page.setViewportSize({ width: 1120, height: 710 });
  await arrive(here, stops);
  await select('Street lighting', 'dusk');
  await select('Travel motion', 'reduced');
  await select('Weather', 'clear');
  const result = await page.evaluate(probe);
  const { edge, distance, ...checks } = result;
  console.log({
    ...checks,
    edge: edge.filter((_, i) => i % 12 === 0),
    distance: distance.filter((_, i) => i % 12 === 0),
  });
  assert.equal(result.windows, 128);
  assert.ok(result.maxError < 0.002);
  assert.equal(result.foreground, 0);
  assert.equal(result.empty, 0);
  for (const fade of [edge, distance]) {
    assert.equal(fade[0], 255);
    assert.equal(fade.at(-1), 0);
    assert.ok(fade.every((v, i) => !i || (v <= fade[i - 1] && v >= fade[i - 1] - 5)));
  }
  await look('dry', stops, -0.24);
  await select('Weather', 'rain');
  await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
  await shot('wet');
  await select('Travel motion', 'full');
  for (let i = 0; i < 5; i++) {
    await look('turn-' + i, { x: 995 + i * 4, z: -145 }, -0.25);
  }
  await walk({ x: 1004.3, z: -133.5 });
  await look('crossing', stops, -0.22);
  await phone(here, stops);
  await select('Street lighting', 'dusk');
  await select('Weather', 'rain');
  await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
  await shot('phone-wet');
});
