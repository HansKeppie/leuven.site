import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';

// Compare a real commuter in the same pose with and without the reflective stitch.
// Only change the material tag on one leg at a time, keeping direct lighting.
function compare() {
  const {
    scene,
    cam,
    lb: {
      e: { r, post },
      U,
    },
  } = window;
  const rider = scene.children
    .filter((c) => c.name === 'cycling' && c.visible && c.isSkinnedMesh)
    .sort((a, b) => a.position.distanceTo(cam.position) - b.position.distanceTo(cam.position))
    .find((c) => {
      const { finishKind, skinIndex } = c.geometry.attributes;
      const shins = new Set();
      for (let i = 0; i < finishKind.count; i++) if (finishKind.getX(i) === 18) shins.add(skinIndex.getX(i));
      return shins.size === 2;
    });
  if (!rider) return null;
  const { finishKind, skinIndex } = rider.geometry.attributes;
  const tape = [[], []];
  for (let i = 0; i < finishKind.count; i++) {
    if (finishKind.getX(i) === 18) tape[Number(rider.skeleton.bones[skinIndex.getX(i)].name === 'Shin 1')].push(i);
  }
  const old = r.getRenderTarget(),
    target = post.mips[0].clone();
  const width = 512,
    height = 384;
  target.depthBuffer = true;
  target.setSize(width, height);
  const oldLamp = U.uTorch.value.clone(),
    oldDir = U.uTorchDir.value.clone(),
    oldDipped = U.uDipped.value;
  const camera = cam.clone();
  const at = (x, y, z) => rider.localToWorld(cam.position.clone().set(x, y, z));
  const point = at(0, 0.39, 0);
  camera.aspect = width / height;
  camera.fov = 17;
  camera.updateProjectionMatrix();
  function frame() {
    r.setRenderTarget(target);
    r.clear();
    r.render(rider, camera);
    const pixels = new Uint16Array(width * height * 4);
    r.readRenderTargetPixels(target, 0, 0, width, height, pixels);
    return pixels;
  }
  function view(eye, power) {
    camera.position.copy(eye);
    camera.lookAt(point);
    camera.updateMatrixWorld(true);
    U.uTorch.value.w = power;
    const a = frame();
    return tape.map((indices) => {
      for (const i of indices) finishKind.setX(i, 19);
      finishKind.needsUpdate = true;
      const b = frame();
      for (const i of indices) finishKind.setX(i, 18);
      finishKind.needsUpdate = true;
      let count = 0;
      for (let i = 1; i < a.length; i += 4) if (a[i] > b[i]) count++;
      return count;
    });
  }
  try {
    const lamp = at(-4.3, 0.73, -1.7);
    U.uTorch.value.set(lamp.x, lamp.y, lamp.z, 132);
    U.uTorchDir.value.copy(point).sub(lamp).normalize();
    U.uDipped.value = 1;
    const driver = at(-5, 1.22, -1.98);
    return {
      id: rider.userData.trafficId,
      driver: view(driver, 132),
      side: view(at(0, 1.6, -5), 132),
      off: view(driver, 0),
    };
  } finally {
    for (const i of tape.flat()) finishKind.setX(i, 18);
    finishKind.needsUpdate = true;
    U.uTorch.value.copy(oldLamp);
    U.uTorchDir.value.copy(oldDir);
    U.uDipped.value = oldDipped;
    r.setRenderTarget(old);
    target.dispose();
  }
}
await lightingWalk('Reflective ankle bands', async ({ page, arrive, phone, select, shot, aim }) => {
  const start = { x: 965, z: -139.428 },
    facing = { x: 945, z: -134.338 };
  for (const small of [false, true]) {
    const label = small ? 'mini' : 'high';
    if (small) await phone(start, facing);
    else await arrive(start, facing);
    await select('Resolution', label);
    await select('Street lighting', 'night');
    await select('Weather', 'clear');
    await select('Travel motion', 'full');
    await aim(facing, -0.217);
    if (await page.evaluate(() => !window.lb.U.uTorch.value.w)) await page.keyboard.press('t');
    await page.waitForFunction(
      () => window.scene.children.some((c) => c.name === 'cycling' && c.visible) && window.lb.U.uTorch.value.w > 0,
    );
    if (!small) {
      // The eastbound rider brakes at the crossing for the player.
      await page.waitForFunction(() =>
        window.scene.children.some(
          (c) => c.userData.trafficId === 'cycling:3700:1' && c.position.x > 958 && c.position.x < 964,
        ),
      );
    }
    await shot(label + '-street');
    const data = await page.evaluate(compare);
    console.log(label, data);
    assert.ok(data?.driver.every((n) => n > 4));
    assert.deepEqual([...data.side, ...data.off], [0, 0, 0, 0]);
  }
});
