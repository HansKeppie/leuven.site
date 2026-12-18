import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';

// Each cell is a subpixel step of the same small moving lamp. Use the
// installed HDR material so no display transfer or JPEG changes the numbers.
function lamps() {
  const { post, r } = window.lb.e,
    mat = post.mDown;
  const prev = r.getRenderTarget(),
    old = post.quad.material;
  const source = post.mips[0].clone(),
    target = source.clone();
  source.setSize(512, 128);
  target.setSize(256, 64);
  const scene = new mat.constructor({
    vertexShader: mat.vertexShader,
    fragmentShader: `
    void main(){
      vec2 cell=floor(gl_FragCoord.xy/32.);
      vec2 delta=mod(gl_FragCoord.xy,32.)-16.-vec2(2.,1.)*cell.x/15.;
      float sigma=cell.y==0.?.49:cell.y==1.?.75:1.;
      float light=cell.y==3.?.75:10.*exp(-dot(delta,delta)/(.00001+2.*sigma*sigma));
      gl_FragColor=vec4(vec3(light),1.);
    }`,
    depthTest: false,
    depthWrite: false,
  });
  const test = new mat.constructor({
    vertexShader: mat.vertexShader,
    fragmentShader: mat.fragmentShader,
    uniforms: {
      t: { value: source.texture },
      px: { value: mat.uniforms.px.value.clone().set(1 / 512, 1 / 128) },
      first: { value: 1 },
    },
    depthTest: false,
    depthWrite: false,
  });
  try {
    post.pass(scene, source);
    post.pass(test, target);
    const pixels = new Uint16Array(256 * 64 * 4);
    r.readRenderTargetPixels(target, 0, 0, 256, 64, pixels);
    const half = (v) => (v < 1024 ? v / 16777216 : ((v % 1024) + 1024) * 2 ** ((v >> 10) - 25));
    const stats = [];
    for (let j = 0; j < 4; j++) {
      const totals = [],
        peaks = [];
      for (let i = 0; i < 16; i++) {
        let sum = 0,
          peak = 0;
        for (let y = 0; y < 16; y++)
          for (let x = 0; x < 16; x++) {
            const value = half(pixels[4 * ((16 * j + y) * 256 + 16 * i + x)]);
            sum += value;
            peak = Math.max(peak, value);
          }
        totals.push(sum);
        peaks.push(peak);
      }
      const range = (v) => (Math.max(...v) - Math.min(...v)) / Math.max(...v);
      stats.push({ min: Math.min(...peaks), max: Math.max(...peaks), swing: range(totals), pulse: range(peaks) });
    }
    return stats;
  } finally {
    post.quad.material = old;
    r.setRenderTarget(prev);
    for (const obj of [source, target, scene, test]) obj.dispose();
  }
}

await lightingWalk('Station lights', async ({ page, arrive, walk, shot, look, select, phone }) => {
  const here = { x: 1005, z: -132 },
    stops = { x: 999.63, z: -143.35 };
  await page.setViewportSize({ width: 1120, height: 710 });
  await arrive(here, stops, () => window.scene.getObjectByName('cycling'));
  await select('Street lighting', 'day');
  await select('Weather', 'clear');
  await select('Travel motion', 'reduced');
  await look('stone', stops, -0.1);
  const stats = await page.evaluate(lamps);
  console.table(stats);
  for (const sample of stats) {
    assert.ok(sample.swing < 0.072 && sample.pulse < 0.24 && sample.min > 0.1);
  }
  assert.ok(Math.abs(stats[3].max - 0.75) < 0.002);
  await select('Street lighting', 'night');
  await select('Weather', 'rain');
  await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
  const findLight = () => {
    const { e, U } = window.lb;
    if (U.uLamps.value < 0.95) return false;
    for (const rider of window.scene.children) {
      if (rider.name !== 'cycling' || !rider.visible) continue;
      const front = rider.getObjectByName('Fork');
      const p = front.localToWorld(rider.position.clone().set(0.116, 0.77, 0));
      const distance = window.cam.position.distanceTo(p);
      if (distance > 15 || distance < 2) continue;
      p.project(window.cam);
      if (p.z <= -1 || p.z >= 1 || Math.abs(p.x) > 0.85 || Math.abs(p.y) > 0.8) continue;
      const material = e.r.properties.get(rider.material);
      if (!(material.uniforms?.uCycleLight?.value > 0.95)) continue;
      return { id: rider.id, x: p.x, y: p.y, distance };
    }
    return false;
  };
  const cyclist = await page.waitForFunction(findLight, undefined, { timeout: 16000 });
  console.log('cycle', await cyclist.jsonValue());
  for (let i = 0; i < 4; i++) {
    await shot('signs-' + i);
    await page.waitForTimeout(140);
  }
  await walk({ x: 1004.3, z: -133.5 });
  await look('rain', stops, -0.14);
  await phone(here, stops);
  await select('Street lighting', 'night');
  await select('Weather', 'rain');
  await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
  await shot('phone-night');
});
