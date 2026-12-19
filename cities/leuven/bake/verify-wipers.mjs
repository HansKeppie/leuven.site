import assert from 'node:assert/strict';
import { stationDriver } from './stationDriver.mjs';

// Compare the same camera and light without stepping the simulation.
// A blade at its upper reversal has just cleared a band on the glass.
function glassPixels() {
  const {
    scene,
    cam,
    lb: {
      e: { r, post },
    },
  } = window;
  const film = scene.getObjectByName('Windscreen water');
  const u = film.material.uniforms;
  const saved = [u.mode.value, u.clock.value, u.angle.value];
  const prior = r.getRenderTarget();
  const target = post.mips[0].clone();
  const width = 640,
    height = 410;
  target.setSize(width, height);
  const old = film.geometry.instanceCount;
  function draw(mode, time, n = old) {
    film.geometry.instanceCount = n;
    u.mode.value = mode;
    u.clock.value = time;
    u.angle.value = 1.658;
    r.clear();
    r.render(film, cam);
    const pixels = new Uint16Array(width * height * 4);
    r.readRenderTargetPixels(target, 0, 0, width, height, pixels);
    return pixels;
  }
  function delta(a, b) {
    let count = 0;
    for (let i = 1; i < a.length; i += 4) if (a[i] !== b[i]) count++;
    return count;
  }
  try {
    r.setRenderTarget(target);
    const empty = draw(0, 0, 0);
    const before = draw(0, 0);
    const still = draw(-1, 0);
    const moving = draw(1, 0.64);
    const ridge = draw(1, 0.64, 2);
    const sill = draw(1, 1.4, 2);
    return {
      drops: old,
      wet: delta(before, empty),
      edges: delta(still, empty),
      cleared: delta(before, still),
      during: delta(moving, before),
      ridge: delta(ridge, empty),
      sill: delta(sill, empty),
      mirror: scene.getObjectByName('Rear mirror').visible,
    };
  } finally {
    [u.mode.value, u.clock.value, u.angle.value] = saved;
    film.geometry.instanceCount = old;
    r.setRenderTarget(prior);
    target.dispose();
  }
}

await stationDriver('Windscreen wipers', async ({ page, select, shot, small }) => {
  const label = small ? 'mini' : 'high';
  const inspect = () =>
    page.evaluate(() => {
      const film = window.scene.getObjectByName('Windscreen water');
      return {
        wet: film.visible,
        angle: film.parent.getObjectByName('Wiper').rotation.z,
        mode: film.material.uniforms.mode.value,
      };
    });
  assert.equal((await inspect()).wet, false);
  await select('Street lighting', 'dusk');
  await select('Weather', 'rain');
  await page.waitForFunction(() => window.lb.U.uShower.value > 0.95);
  if (small) {
    const parked = await inspect();
    assert.equal(parked.mode, -1);
    await page.waitForTimeout(380);
    assert.deepEqual(await inspect(), parked);
    await shot('still');
    await select('Travel motion', 'full');
  }
  await page.waitForFunction(() => window.scene.getObjectByName('Wiper').rotation.z > 1.38);
  await shot(label + '-up');
  const check = await page.evaluate(glassPixels);
  console.log(label, check);
  assert.ok(check.mirror);
  assert.equal(check.drops, small ? 622 : 1242);
  assert.ok(check.edges > 30 && check.cleared > 80 && check.during > 80 && check.ridge > 15 && check.sill > 8);
  await page.waitForFunction(() => window.scene.getObjectByName('Wiper').rotation.z < 0.11);
  await shot(label + '-parked');
  await select('Weather', 'clear');
  await page.waitForFunction(
    () =>
      !window.scene.getObjectByName('Windscreen water').visible &&
      window.scene.getObjectByName('Wiper').rotation.z < 0.099,
  );
});
