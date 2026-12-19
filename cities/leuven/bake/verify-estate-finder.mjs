import assert from 'node:assert/strict';
import { stationDriver } from './stationDriver.mjs';
import { lightingWalk } from './lightingWalk.mjs';
import { campusPoint, clinicRoof } from '../../../shared/gasthuisberg.ts';

function listen() {
  localStorage.setItem('leuven.street.audio.v1', JSON.stringify({ effects: 0.6, muted: innerWidth < 400 }));
  const links = new WeakMap(),
    connect = AudioNode.prototype.connect;
  window.calls = [];
  AudioNode.prototype.connect = function (node, ...rest) {
    links.set(this, node);
    return connect.call(this, node, ...rest);
  };
  const start = OscillatorNode.prototype.start;
  OscillatorNode.prototype.start = function (...args) {
    const p = links.get(links.get(this));
    if (p instanceof PannerNode && p.refDistance === 5 && p.rolloffFactor === 1.1)
      window.calls.push([p.positionX.value, p.positionZ.value]);
    return start.apply(this, args);
  };
}

async function explore(page, query, label) {
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  await page.getByRole('searchbox').fill(query);
  const card = page.locator('.roam-guide[open]');
  const b = card.getByRole('button', { name: label });
  const text = await b.innerText({ timeout: 4000 });
  await b.click();
  await card.waitFor({ state: 'hidden' });
  return text;
}

function amberPixels() {
  const {
    scene,
    cam,
    lb: {
      e: { r, post },
    },
  } = window;
  const lamp = scene.getObjectByName('Estate indicators'),
    before = r.getRenderTarget();
  if (!lamp.visible || lamp.material.opacity < 0.78) return false;
  const target = post.ldr.clone();
  const w = 960,
    h = 600;
  target.depthBuffer = true;
  target.setSize(w, h);
  function frame(show) {
    lamp.visible = show;
    r.clear();
    r.render(scene, cam);
    const pixels = new Uint8Array(4 * w * h);
    r.readRenderTargetPixels(target, 0, 0, w, h, pixels);
    return pixels;
  }
  try {
    r.setRenderTarget(target);
    const a = frame(false),
      b = frame(true);
    let count = 0;
    for (let i = 0; i < a.length; i += 4) if (b[i] - a[i] > 32 && b[i] > b[i + 1] && b[i + 1] > b[i + 2]) count++;
    return count;
  } finally {
    lamp.visible = true;
    r.setRenderTarget(before);
    target.dispose();
  }
}

async function locate(page, shot, small) {
  const label = await explore(page, 'key', /^Find my car · \d+ m$/);
  if (!small) {
    // Count the pixels while the indicators are visibly bright. Screenshot
    // readback can outlast the remaining part of a single pulse.
    const pixels = await (await page.waitForFunction(amberPixels, null, { timeout: 3500 })).jsonValue();
    console.log('Amber pixels', pixels);
    assert.ok(pixels > 5);
    await shot('amber');
  } else await page.waitForTimeout(430);
  const result = await page.evaluate(() => {
    const car = window.scene.getObjectByName('Station estate');
    const lights = car.getObjectByName('Estate indicators');
    return { calls: window.calls, x: car.position.x, z: car.position.z, visible: lights.visible };
  });
  console.log(label, result);
  if (small) assert.equal(result.visible, false);
  assert.equal(result.calls.length, small ? 0 : 1);
  if (!small) {
    const [[x, z]] = result.calls;
    assert.ok(Math.hypot(result.x - x, result.z - z) < 0.1);
  }
  await page.waitForFunction(() => !window.scene.getObjectByName('Estate indicators').visible);
}

await stationDriver(
  'Park and find the estate',
  async ({ page, select, shot, small, button, tap }) => {
    await select('Street lighting', 'night');
    const exit = 'Park and exit (E)';
    await button(exit).waitFor();
    if (small) await tap(exit);
    else await page.keyboard.press('e');
    await page.waitForSelector('.street-head span:text("Free roam")', { timeout: 26000 });
    await page.keyboard.down('s');
    await page.waitForTimeout(1930);
    await page.keyboard.up('s');
    await locate(page, shot, small);
  },
  [false, true],
  { init: listen },
);

// Start the same local estate at Oost for a return through the ER.
// Only move the parked fixture. Enter and leave through the normal controls.
await lightingWalk('Walk back to the car from Spoed', async ({ page, arrive, shot }) => {
  const site = { ...campusPoint(clinicRoof, 1, 14.4), yaw: clinicRoof.yaw };
  const door = campusPoint(site, -0.54, -1.47);
  await arrive(door, site);
  await page.keyboard.press('h');
  await page.evaluate(({ x, z, yaw }) => {
    const car = window.scene.getObjectByName('Station estate');
    car.position.set(x, window.lb.e.city.height(x, z), z);
    car.rotation.y = yaw;
    car.updateMatrixWorld(true);
  }, site);
  const button = (name) => page.getByRole('button', { name, exact: true });
  await button('Drive car (E)').waitFor({ timeout: 6000 });
  await page.keyboard.press('e');
  await button('Park and exit (E)').waitFor({ timeout: 23000 });
  await page.keyboard.press('e');
  await page.waitForSelector('.street-head span:text("Free roam")', { timeout: 26000 });
  await explore(page, 'ER', 'Spoed UZ Leuven');
  await button('Enter Spoed (E)').waitFor();
  await page.keyboard.press('e');
  await button('Back to Herestraat (E)').waitFor();
  await page.keyboard.press('e');
  await button('Enter Spoed (E)').waitFor();
  const label = await explore(page, 'key', /^Find my car · \d+ m$/);
  const marker = page.locator('.roam-marker');
  await marker.filter({ hasText: 'on foot' }).waitFor({ timeout: 10000 });
  const text = await marker.innerText();
  console.log(label, text);
  assert.match(label, / · 4\d\d m$/);
  assert.match(text, /Green estate · [45]\d\d m on foot/);
  await shot('from-spoed');
  await button('Cancel walk').click();
  await marker.waitFor({ state: 'hidden' });
});
