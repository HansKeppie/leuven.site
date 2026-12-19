import assert from 'node:assert/strict';
import { stationDriver } from './stationDriver.mjs';

function boxes() {
  const controls = [
    '.street-pad',
    '.street-minimap',
    '.drive-meter',
    '.roam-jump',
    '.roam-interact button:not([hidden])',
    '.street-parking',
    '.street-actions > button:last-of-type',
  ];
  const rects = controls.map((name) => {
    const { x, y, right, bottom } = document.querySelector(name).getBoundingClientRect();
    return [name, x, y, right, bottom];
  });
  const glass = window.scene.getObjectByName('Rear mirror');
  const corners = glass.geometry.getAttribute('position');
  const bounds = ['mirror', Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < corners.count; i++) {
    const p = glass.position
      .clone()
      .fromBufferAttribute(corners, i)
      .applyMatrix4(glass.matrixWorld)
      .project(window.cam);
    const x = ((p.x + 1) * innerWidth) / 2,
      y = ((1 - p.y) * innerHeight) / 2;
    bounds[1] = Math.min(bounds[1], x);
    bounds[2] = Math.min(bounds[2], y);
    bounds[3] = Math.max(bounds[3], x);
    bounds[4] = Math.max(bounds[4], y);
  }
  rects.push(bounds);
  return rects;
}
async function test({ page, shot, button, cdp }) {
  const issues = [];
  for (const left of [false, true]) {
    if (left) {
      const summary = page.locator('.roam-options > summary');
      await summary.click();
      await page.getByLabel('Left-handed controls').click();
      await summary.click();
    }
    for (const [width, height, top = 0, bottom = 0, edge = 0] of [
      [320, 568],
      [568, 320],
      [667, 375],
      [844, 390, 0, 21, 44],
      [390, 844, 44, 34],
    ]) {
      await page.setViewportSize({ width, height });
      await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top, bottom, left: edge, right: edge } });
      await page.waitForTimeout(500);
      const rects = await page.evaluate(boxes);
      const label = (left ? 'left-' : 'right-') + width;
      await shot(label);
      for (const [i, a] of rects.entries()) {
        if (a[1] < 0 || a[2] < 0 || a[3] > width || a[4] > height || a[1] >= a[3] || a[2] >= a[4])
          issues.push([label, 'clipped', a]);
        for (const b of rects.slice(i + 1)) {
          if (Math.min(a[3], b[3]) > Math.max(a[1], b[1]) && Math.min(a[4], b[4]) > Math.max(a[2], b[2]))
            issues.push([label, a, b]);
        }
      }
      assert.equal(rects[0][1] > width / 2, left);
    }
  }
  console.log('overlaps', JSON.stringify(issues));
  const pad = await page.locator('.street-pad').boundingBox(),
    brake = await button('Brake').boundingBox();
  const stick = { x: pad.x + pad.width / 2 - 12, y: pad.y + pad.height / 2 - 21, id: 6 };
  const other = { x: brake.x + brake.width / 2, y: brake.y + brake.height / 2, id: 7 };
  const press = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  await page.evaluate(() => {
    const car = window.scene.getObjectByName('Station estate');
    const lamp = car.getObjectByName('Brake lights'),
      tyre = car.getObjectByName('Front left');
    const brake = document.querySelector('.roam-jump');
    const log = (window.pedalTrace = { times: [], frames: [], events: [] });
    if (PerformanceObserver.supportedEntryTypes.includes('event')) {
      const observer = new PerformanceObserver((list) => {
        for (const e of list.getEntries()) if (e.name === 'pointerdown') log.events.push([e.startTime, e.duration]);
      });
      observer.observe({ type: 'event', durationThreshold: 16 });
    }
    brake.addEventListener('pointerdown', (e) => log.times.push([e.timeStamp, e.pointerId]));
    const { post } = window.lb.e,
      draw = post.render;
    post.render = function (...args) {
      draw.apply(this, args);
      log.frames.push([
        performance.now(),
        tyre.rotation.y,
        lamp.visible,
        Number(document.querySelector('.drive-readout b').textContent),
        brake.classList.contains('braking'),
      ]);
    };
  });
  await press('touchStart', stick);
  await page.waitForTimeout(345);
  await press('touchStart', stick, other);
  await page.waitForTimeout(190);
  await press('touchMove', { ...stick, x: stick.x + 24 }, { ...other, x: other.x + 58 });
  await page.waitForTimeout(480);
  await shot('held');
  await press('touchCancel');
  await page.waitForTimeout(460);
  const { times, frames, events } = await page.evaluate(() => window.pedalTrace);
  console.log('pointer events to next paint', events);
  const held = frames.filter((f) => f[4]);
  const first = held.find((f) => f[2]),
    end = frames.at(-1);
  console.log('contact', times, 'brake', first, 'held', held.at(-1), 'cancel', end);
  assert.ok(first && first[1] * held.at(-1)[1] < 0, 'steering must reverse under braking');
  assert.equal(held.at(-1)[3], 0);
  assert.ok(!end[2] && !end[4] && end[3] === 0 && Math.abs(end[1]) < 0.03);
  console.log('input to rendered brake lights, ms', first[0] - times[0][0]);
  for (const finger of [stick, other]) {
    await press('touchStart', finger);
    await page.waitForTimeout(120);
    await press('touchCancel');
    await page.waitForTimeout(750);
    const last = await page.evaluate(() => window.pedalTrace.frames.at(-1));
    assert.ok(!last[2] && !last[4] && last[3] === 0 && Math.abs(last[1]) < 0.03, JSON.stringify(last));
  }
  assert.deepEqual(issues, []);
}
await stationDriver('Brake and steer', test, [true]);
