import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';

await lightingWalk('Front suspension', async ({ page, arrive, phone, select, shot }) => {
  const road = [
    { x: 94.26742, z: 75.9834 },
    { x: 94, z: 77.5 },
  ];
  const mx = [
    { x: -64.5101, z: -172.8203 },
    { x: -65.5, z: -174 },
  ];
  const button = (name) => page.getByRole('button', { name, exact: true });
  for (const [name, site, reduced] of [
    ['road', road, false],
    ['mx', mx, false],
    ['mini', road, true],
  ]) {
    if (reduced) await phone(...site);
    else {
      await page.setViewportSize({ width: 1120, height: 710 });
      await arrive(...site);
      await page.keyboard.press('h');
      await select('Street lighting', 'day');
      await select('Weather', 'clear');
      await select('Travel motion', 'full');
    }
    const ride = button(site === mx ? 'Ride MX (E)' : 'Ride motorcycle (E)');
    await ride.waitFor();
    if (reduced) {
      const cdp = await page.context().newCDPSession(page);
      const b = await ride.boundingBox();
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 }],
      });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else await page.keyboard.press('e');
    const stopped = page.getByText((site === mx ? 'MX' : 'Motorcycle') + ' · 0 km/h', { exact: true });
    await stopped.waitFor();
    await page.keyboard.press('v');
    await page.evaluate(() => {
      const bike = window.scene.getObjectByName('Taken motorcycle');
      const frame = bike.getObjectByName('Frame'),
        axle = bike.getObjectByName('Front wheel'),
        slider = bike.getObjectByName('Fork slider');
      const start = bike.position.clone();
      window.travel = { peak: 0, drift: 0, distance: 0 };
      const post = window.lb.e.post,
        draw = post.render;
      post.render = function (...args) {
        const t = window.travel;
        t.dive = -Math.tan(frame.rotation.z) * 1.38;
        t.peak = Math.max(t.peak, t.dive);
        t.drift = Math.max(t.drift, slider.position.distanceTo(axle.position));
        t.distance = start.distanceTo(bike.position);
        return draw.apply(this, args);
      };
    });
    await page.waitForTimeout(500);
    await shot(name + '-idle');
    await page.keyboard.down('w');
    try {
      await page.waitForFunction(() => window.travel.distance > 2, null, { timeout: 5000 });
    } finally {
      await page.keyboard.up('w');
    }
    await page.keyboard.down('s');
    try {
      if (!reduced) await page.waitForFunction(() => window.travel.dive > 0.03, null, { timeout: 2500 });
      await shot(name + '-braking');
      await stopped.waitFor();
    } finally {
      await page.keyboard.up('s');
    }
    await page.waitForTimeout(700);
    const t = await page.evaluate(() => window.travel);
    console.log(name, t);
    assert.ok(t.drift < 0.001 && t.dive < 0.001);
    if (reduced) assert.equal(t.peak, 0);
    else assert.ok(t.peak > 0.038 && t.peak < 0.11);
    await page.keyboard.press('c');
    await button('Remount motorcycle (C)').waitFor();
    await shot(name + '-parked');
  }
});
