import assert from 'node:assert/strict';
import { stationDriver, parkingControls } from './stationDriver.mjs';

function watch() {
  const {
    scene,
    cam,
    lb: {
      e: { r, post },
    },
  } = window;
  const ring = scene.getObjectByName('Ignition key ring');
  const driver = scene.getObjectByName('Local player');
  const knees = ['legloL', 'legloR'].map((name) => driver.getObjectByName(name));
  const point = ring.position.clone();
  const prior = r.getRenderTarget();
  const target = post.mips[0].clone();
  const height = 600,
    width = Math.round(height * cam.aspect);
  target.setSize(width, height);
  target.depthBuffer = true;
  const frame = (show) => {
    ring.visible = show;
    r.clear();
    r.render(scene, cam);
    const pixels = new Uint16Array(width * height * 4);
    r.readRenderTargetPixels(target, 0, 0, width, height, pixels);
    return pixels;
  };
  let pixels = 0;
  try {
    r.setRenderTarget(target);
    const withKey = frame(true),
      bare = frame(false);
    for (let i = 0; i < bare.length; i += 4) if (withKey[i] !== bare[i] || withKey[i + 1] !== bare[i + 1]) pixels++;
  } finally {
    ring.visible = true;
    target.dispose();
    r.setRenderTarget(prior);
  }
  const tip = point.clone(),
    samples = [];
  let active = true;
  function sample() {
    if (!active) return;
    const local = tip.set(0, -0.087, 0).applyQuaternion(ring.quaternion);
    const x = local.x,
      z = local.z;
    ring.localToWorld(tip.set(0, -0.087, 0));
    const gap = Math.min(...knees.map((knee) => knee.getWorldPosition(point).distanceTo(tip)));
    samples.push({ x, z, gap });
    requestAnimationFrame(sample);
  }
  sample();
  window.finishSwing = () => {
    active = false;
    const offsets = samples.map((p) => p.x);
    return {
      pixels,
      back: Math.min(...offsets),
      front: Math.max(...offsets),
      knee: Math.min(...samples.map((p) => p.gap)),
      swing: Math.max(...samples.map((p) => Math.hypot(p.x, p.z))),
      end: offsets.at(-1),
    };
  };
}

await stationDriver('Key under the steering column', async (ctx) => {
  const { page, shot, small } = ctx;
  const drive = await parkingControls(ctx);
  await page.keyboard.down('2');
  try {
    await page.waitForTimeout(700);
    await shot(small ? 'mini' : 'dash');
    await page.evaluate(watch);
    await drive(1, () => page.waitForTimeout(910));
    await page.waitForTimeout(1600);
    const check = await page.evaluate(() => window.finishSwing());
    console.log(small, check);
    assert.ok(check.pixels > 20);
    assert.ok(check.knee > 0.1);
    if (small) assert.equal(check.swing, 0);
    else {
      assert.ok(check.front > 0.012 && check.back < -0.012);
      assert.ok(Math.abs(check.end) < 0.009);
    }
  } finally {
    await page.keyboard.up('2');
  }
});
