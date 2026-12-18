import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';
import { platformPoint as at } from '../../../shared/gasthuisberg.ts';

// Replay two short moves with a crop from a portrait camera. Red shows
// filtered linear reflectance, green the real mesh alone. Compare only
// pixels that stay on the same bank in consecutive frames.
function sample(bank) {
  const { post, r } = window.lb.e;
  const object = window.scene.getObjectByName(bank ? 'K1_Metal' : 'Gasthuisberg platform');
  const source = {
    uniforms: {},
    vertexShader: '#include <begin_vertex>',
    fragmentShader: '//colour\n#include <color_fragment>',
  };
  object.material.onBeforeCompile(source, r);
  const fragment = source.fragmentShader;
  const functions = fragment.slice(fragment.indexOf('varying vec2 vSlat;'), fragment.indexOf('//colour'));
  const blend = fragment.slice(fragment.indexOf('float span=fwidth(vSlat.x)'), fragment.indexOf('diffuseColor.a=1.;'));
  const coordinate = source.vertexShader.match(/vSlat=vec2\(.*?;/)[0];
  const material = new post.mDown.constructor({
    vertexColors: true,
    side: object.material.side,
    depthTest: true,
    depthWrite: true,
    vertexShader: `
    varying vec2 vSlat; varying float albedo;
    ${bank ? '' : 'attribute float finishKind;'}
    void main(){
      ${coordinate}
      albedo=color.r;
      vec4 point=vec4(position,1.);
      #ifdef USE_INSTANCING
        point=instanceMatrix*point;
      #endif
      gl_Position=projectionMatrix*modelViewMatrix*point;
    }`,
    fragmentShader: `
    ${functions}
    varying float albedo;
    void main(){
      vec4 diffuseColor=vec4(vec3(albedo),1.);
      ${blend}
      if(vSlat.y<.25) discard;
      gl_FragColor=vec4(diffuseColor.r,albedo,1.,1.);
    }`,
  });
  const scene = new window.scene.constructor();
  const mesh = object.clone(false);
  mesh.material = material;
  mesh.matrix.copy(object.matrixWorld);
  mesh.matrixAutoUpdate = false;
  scene.add(mesh);
  const transform = mesh.matrix.clone();
  if (object.isInstancedMesh) {
    const stamp = transform.clone();
    object.getMatrixAt(0, stamp);
    transform.multiply(stamp);
  }
  const camera = window.cam.clone(false);
  const w = 80,
    h = 48;
  camera.fov = 65;
  camera.setViewOffset(320, 680, (320 - w) / 2, (680 - h) / 2, w, h);
  const point = (along, dist, rise) => {
    const p = camera.position.clone();
    if (bank) {
      const size = Math.hypot(4.801, 24.095),
        dx = -4.801 / size,
        dz = 24.095 / size;
      p.set(
        4.801 + dx * (17.5 + along) - dz * (dist + 0.257),
        2.02 + rise,
        -24.095 + dz * (17.5 + along) + dx * (dist + 0.257),
      );
    } else p.set(along, 3.122 + rise, 2.0225 + dist);
    return p.applyMatrix4(transform);
  };
  const old = r.getRenderTarget(),
    target = post.ldr.clone();
  target.depthBuffer = true;
  target.setSize(w, h);
  function sweep(distance, frames, pace) {
    let before = 0,
      after = 0,
      count = 0,
      changed = 0,
      low = 255,
      high = 0;
    let prev;
    camera.position.copy(point(0, distance, -0.66));
    camera.lookAt(point(0, 0, 0));
    for (let i = 0; i < frames; i++) {
      const along = (i - 0.5 * frames) * pace;
      camera.position.copy(point(along, distance - 0.17 * along, -0.66 - 0.045 * along));
      camera.updateMatrixWorld(true);
      const data = new Uint8Array(w * h * 4);
      r.setRenderTarget(target);
      r.clear();
      r.render(scene, camera);
      r.readRenderTargetPixels(target, 0, 0, w, h, data);
      for (let j = 0; j < data.length; j += 4) {
        if (!data[j + 2]) continue;
        if (data[j] !== data[j + 1]) changed++;
        low = Math.min(low, data[j]);
        high = Math.max(high, data[j]);
        if (!prev?.[j + 2]) continue;
        count++;
        before += (data[j + 1] - prev[j + 1]) ** 2;
        after += (data[j] - prev[j]) ** 2;
      }
      prev = data;
    }
    return { distance, changed, low, high, count, before, after };
  }
  try {
    return [sweep(3.5, 4, 0.02), sweep(16, 36, 0.15), sweep(37, 36, 0.036), sweep(63, 36, 0.19)];
  } finally {
    r.setRenderTarget(old);
    target.dispose();
    material.dispose();
    if (mesh.isInstancedMesh) mesh.dispose();
  }
}

await lightingWalk('Campus slats', async ({ page, arrive, aim, phone, select, shot }) => {
  const corner = { x: -1972.61316, z: 344.61557 },
    wing = { x: -1992.5, z: 348.6 };
  const here = at(0, 13),
    shelter = at(0, 0);
  for (const bank of [true, false]) {
    if (bank) await arrive(corner, wing, () => window.scene.getObjectByName('K1_Metal')?.visible);
    else await phone(here, shelter);
    await select('Street lighting', 'day');
    await select('Weather', 'clear');
    await aim(bank ? wing : shelter, bank ? 0.002 : 0.1);
    await shot(bank ? 'wing' : 'platform');
    const [near, passing, side, bus] = await page.evaluate(sample, bank);
    console.log(bank ? 'grille' : 'boards', JSON.stringify({ near, passing, side, bus }));
    assert.ok(near.count > 400 && near.high - near.low > 35 && near.changed === 0);
    for (const move of [passing, side, bus]) assert.ok(move.count > 300 && move.after < move.before * 0.7);
  }
});
