import assert from 'node:assert/strict';
import { stationDriver } from './stationDriver.mjs';

function inspect() {
  const {
    scene,
    cam,
    lb: {
      e: { r, post },
    },
  } = window;
  const water = scene.getObjectByName('Rain on driver window');
  const glass = water.parent;
  const eye = cam.clone();
  const prior = r.getRenderTarget();
  const target = post.mips[0].clone();
  const width = 512,
    height = 384;
  target.depthBuffer = true;
  target.setSize(width, height);
  const half = (v) => (v < 1024 ? v / 16777216 : ((v % 1024) + 1024) * 2 ** ((v >> 10) - 25));
  function frame(show, objects = scene) {
    if (objects === scene) water.visible = show;
    else objects.visible = show;
    r.clear();
    r.render(objects, eye);
    const pixels = new Uint16Array(width * height * 4);
    r.readRenderTargetPixels(target, 0, 0, width, height, pixels);
    return pixels;
  }
  function change(objects) {
    const a = frame(false, objects),
      b = frame(true, objects);
    let n = 0;
    for (let i = 0; i < a.length; i += 4) if (Math.abs(half(a[i + 1]) - half(b[i + 1])) > 0.012) n++;
    return n;
  }
  const pos = glass.geometry.attributes.position;
  const centre = eye.position
    .clone()
    .fromBufferAttribute(pos, 0)
    .lerp(eye.position.clone().fromBufferAttribute(pos, 2), 0.5);
  function side(z) {
    eye.position.copy(glass.localToWorld(centre.clone().add(eye.position.clone().set(0, 0, z))));
    eye.lookAt(glass.localToWorld(centre.clone()));
    eye.aspect = width / height;
    eye.fov = 65;
    eye.updateProjectionMatrix();
    eye.updateMatrixWorld(true);
  }
  try {
    r.setRenderTarget(target);
    side(0.49);
    const inside = change();
    side(1.25);
    const across = change();
    side(-1.29);
    const outside = change();
    // Translate the same sheet of glass with the same eye to just
    // under the ring, without waiting for a traffic gap to park there.
    const delta = eye.position.clone().set(-1203.294, 50, -367.584).sub(glass.localToWorld(centre.clone()));
    const offset = water.clone();
    offset.matrixAutoUpdate = false;
    offset.matrix.copy(water.matrixWorld);
    offset.matrix.setPosition(water.getWorldPosition(centre.clone()).add(delta));
    offset.updateMatrixWorld(true);
    eye.position.add(delta);
    eye.updateMatrixWorld(true);
    // Rendering a standalone mesh after the main scene resets the
    // renderer's clear colour. Settle that change before comparing.
    frame(true, offset);
    const sheltered = change(offset);
    offset.matrix.elements[13] += 10;
    offset.updateMatrixWorld(true);
    eye.position.y += 10;
    eye.updateMatrixWorld(true);
    const above = change(offset);
    return {
      inside,
      across,
      outside,
      sheltered,
      above,
      count: water.geometry.instanceCount,
      parent: glass.parent.name,
    };
  } finally {
    r.setRenderTarget(prior);
    water.visible = true;
    target.dispose();
  }
}

await stationDriver('Rain on side glass', async ({ page, select, shot, small }) => {
  await select('Weather', 'rain');
  await page.waitForFunction(
    () => window.lb.U.uShower.value > 0.88 && window.scene.getObjectByName('Rain on driver window')?.visible,
  );
  const check = await page.evaluate(inspect);
  console.log(small, check);
  assert.equal(check.parent, 'Driver door');
  assert.equal(check.sheltered, 0);
  assert.ok(check.above > 75);
  assert.ok(check.across > 60);
  assert.ok(check.inside > 240 && check.outside > 75);
  const sample = () =>
    page.evaluate(() => {
      const water = window.scene.getObjectByName('Rain on driver window');
      return water.geometry.attributes.bead.version;
    });
  const a = await sample();
  await page.waitForTimeout(500);
  assert.equal((await sample()) === a, small);
  await shot(small ? 'mini' : 'driver');
  await select('Weather', 'clear');
  await page.waitForFunction(() => !window.scene.getObjectByName('Rain on driver window'));
});
