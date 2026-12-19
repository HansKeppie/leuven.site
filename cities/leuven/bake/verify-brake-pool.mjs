import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';
import { garageVisit, garages } from '../../../web/src/game/motorcycles.ts';
import { rennesPoint } from '../../../shared/rennes.ts';

// Compare three draws of the same stones. At the bridge, move only the
// source to the upper roadway and look for stray red pixels on the floor.
function compare(under) {
  const {
    scene,
    cam,
    lb: {
      e: { r, post },
      U,
    },
  } = window;
  const centre = U.uBikeStop.value,
    rear = U.uBikeRear.value;
  const saved = centre.clone(),
    direction = rear.clone();
  const camera = cam.clone(),
    point = cam.position.clone();
  const old = r.getRenderTarget(),
    target = post.mips[0].clone();
  const w = 336,
    h = 240;
  target.depthBuffer = true;
  target.setSize(w, h);
  function frame() {
    r.setRenderTarget(target);
    r.clear();
    r.render(scene, camera);
    const pixels = new Uint16Array(w * h * 4);
    r.readRenderTargetPixels(target, 0, 0, w, h, pixels);
    return pixels;
  }
  const half = (v) => (v < 1024 ? v / 16777216 : ((v % 1024) + 1024) * 2 ** ((v >> 10) - 25));
  try {
    if (under) {
      point.y -= 1.62;
      centre.set(point.x, point.y + 0.845, point.z, 1);
      rear.set(-0.83, -0.42, -0.39).normalize();
    } else {
      const lens = scene.getObjectByName('Motorcycle brake lamp');
      if (!lens?.visible || centre.w !== 1) throw Error('Missing stop lamp');
      const bulb = lens.getWorldPosition(point);
      if (Math.hypot(bulb.x - centre.x, bulb.y - centre.y, bulb.z - centre.z) > 0.002) throw Error('Detached lamp');
      point.y -= 0.845;
    }
    point.addScaledVector(rear, 1.1);
    point.y += 0.46;
    camera.position.copy(point);
    camera.position.y += 2.9;
    camera.up.set(0, 0, -1);
    camera.lookAt(point);
    camera.aspect = w / h;
    camera.fov = 52;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    centre.w = 0;
    const base = frame();
    centre.w = 1;
    const lit = frame();
    centre.y = under ? 54.785 : centre.y + 5;
    const high = frame();
    let red = 0,
      leak = 0,
      peak = 0;
    for (let i = 0; i < base.length; i += 4) {
      const diff = half(lit[i]) - half(base[i]);
      if (diff > 0.009) red++;
      peak = Math.max(peak, diff);
      if (Math.abs(half(high[i]) - half(base[i])) > 0.001) leak++;
    }
    return { red, leak, peak };
  } finally {
    centre.copy(saved);
    rear.copy(direction);
    r.setRenderTarget(old);
    target.dispose();
  }
}
await lightingWalk('Motorcycle brake lamps', async ({ page, arrive, walk, shot, phone, select }) => {
  const button = (name) => page.getByRole('button', { name, exact: true });
  const cdp = await page.context().newCDPSession(page);
  async function press(name) {
    const b = await button(name).boundingBox();
    assert.ok(b);
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 }],
    });
  }
  const release = () => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const on = (active) =>
    page.waitForFunction((value) => window.lb.U.uBikeStop.value.w === value, active ? 1 : 0, { timeout: 3500 });
  async function check(under = false) {
    const result = await page.evaluate(compare, under);
    console.log(under ? 'Brusselsepoort' : 'braking', result);
    assert.ok(result.red > 240);
    assert.equal(result.leak, 0);
  }
  for (const mini of [false, true]) {
    const i = mini ? 8 : 6;
    if (mini) await phone(garageVisit(i), garages[i]);
    else {
      await arrive(garageVisit(i), garages[i]);
      await page.keyboard.press('h');
    }
    await select('Street lighting', mini ? 'night' : 'dusk');
    await select('Weather', mini ? 'rain' : 'clear');
    if (mini) {
      await press('Ride MX (E)');
      await release();
    } else await page.keyboard.press('e');
    await button('Dismount').waitFor({ timeout: 11000 });
    if (await button('Third person').isVisible()) await button('Third person').click();
    await page.waitForTimeout(1400);
    if (mini) await page.waitForFunction(() => window.lb.U.uShower.value > 0.85);
    await on(false);
    if (mini) await press('Brake');
    else await page.keyboard.down('Space');
    try {
      await on(true);
      await page.waitForTimeout(850);
      await check();
      await shot(mini ? 'rain' : 'dry');
    } finally {
      if (mini) await release();
      else await page.keyboard.up('Space');
    }
    await on(false);
    await shot(mini ? 'rain-off' : 'dry-off');
    if (mini) {
      await press('Dismount');
      await release();
    } else await page.keyboard.press('c');
    await page.waitForFunction(() => !window.scene.getObjectByName('Motorcycle brake lamp'), null, { timeout: 8000 });
    await on(false);
    if (!mini) {
      const middle = rennesPoint(-0.28, 0);
      await arrive({ x: -1194.45, z: -363.1 }, middle);
      await walk(middle);
      assert.ok(await page.evaluate(() => window.cam.position.y < 50.5));
      await check(true);
    }
  }
});
