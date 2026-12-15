import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

// Each visit starts with the local clock already at the stated hour.
// Track real route slots across ten seconds, including off-camera actors.
await streetWalk('market-access', async ({ page, arrive, shot }) => {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    const url = new URL(location.href);
    url.searchParams.set('light', 'live');
    history.replaceState(null, '', url.href);
  });
  const shopping = [3698, 3893, 3894, 4309, 4465, 5402, 6055];
  for (const [label, x, z, hour, required] of [
    ['west-morning', 225, -40, 10, ['cycling:3893', 'cycling:3698']],
    ['west-noon', 225, -40, 12, []],
    ['market', -72, 190, 12, ['cycling:3914']],
    ['bus', 95, 36, 12, ['cycling:3699']],
    ['central-noon', 440, -84.9, 12, []],
    ['east', 690, -190, 10, ['cycling:4309']],
    ['ring', 911, -305, 12, ['cycling:3270', 'driving:3757']],
    ['central-evening', 440, -84.9, 19, ['cycling:3894', 'cycling:4465']],
  ]) {
    await page.clock.setFixedTime(new Date(Date.UTC(2026, 6, 12, hour - 2)));
    await arrive({ x, z }, { x: x + 20, z: z - 8 }, () => window.scene.getObjectByName('walking'), true);
    const data = await page.evaluate(() => {
      const e = window.lb.e, render = e.post.render, now = performance.now();
      e.manual = true;
      e.post.render = () => {};
      const slots = new Set();
      let walkers = 0;
      for (let i = 0; i < 100; i++) {
        if (i === 99) e.post.render = render;
        e.frame(0.1, now + 100 * i);
        for (const a of window.scene.children) {
          if (a.name === 'walking' && a.visible) walkers++;
          if (a.userData.trafficId) slots.add(a.userData.trafficId.split(':').slice(0, 2).join(':'));
        }
      }
      return { hour: window.lb.U.uHour.value, walkers, slots: [...slots] };
    });
    await shot(label);
    console.log(label, 'hour', data.hour, data.walkers, 'walker frames,', data.slots.length, 'vehicle routes');
    assert.equal(data.hour, hour);
    assert.ok(data.walkers > 0);
    for (const id of required) assert.ok(data.slots.includes(id), 'Missing ' + id);
    for (const id of [3699, 3893, 3894, 3895, 3913, 3914, 3915])
      assert.ok(!data.slots.includes('driving:' + id), 'Unexpected car on ' + id);
    for (const id of [3757, 3758, 3895, ...(hour === 12 ? shopping : [])])
      assert.ok(!data.slots.includes('cycling:' + id), 'Unexpected bicycle on ' + id);
  }
});
