import assert from 'node:assert/strict';

// Only the clock and render cadence are controlled here. Use game inputs,
// read physical hull positions in canal axes and sample the real camera.
export async function pilot(page, shot, readPose) {
  await page.evaluate(() => {
    const { e } = window.lb;
    e.manual = true;
    const render = e.post.render;
    e.post.render = function (...args) {
      if (window.paintFrame) return render.apply(this, args);
    };
    window.now = performance.now();
  });
  const held = new Set();
  async function press(keys = '') {
    for (const key of held)
      if (!keys.includes(key)) {
        await page.keyboard.up(key);
        held.delete(key);
      }
    for (const key of keys)
      if (!held.has(key)) {
        await page.keyboard.down(key);
        held.add(key);
      }
  }
  async function tick(count = 1, name) {
    await page.evaluate(
      ([n, render]) => {
        const e = window.lb.e;
        for (let i = 0; i < n; i++) {
          window.paintFrame = render && i === n - 1;
          e.frame(1 / 30, (window.now += 1000 / 30));
        }
      },
      [count, !!name],
    );
    if (name) await shot(name);
    return page.evaluate(readPose);
  }
  async function sail(u, d, arrival = 1.5, mooring = false) {
    let pose = await tick(),
      last = pose;
    for (let i = 0; i < 320; i++) {
      const along = u - pose.u,
        cross = d - pose.d;
      const gap = Math.hypot(along, cross);
      const angle = Math.atan2(cross, along) - pose.heading;
      const error = Math.atan2(Math.sin(angle), Math.cos(angle));
      const speed = Math.hypot(last.u - pose.u, last.d - pose.d) * 7.5;
      if (gap < arrival && (!mooring || speed < 2.8)) {
        await press();
        return pose;
      }
      const slow = mooring && gap < 1 + speed * 1.14;
      const throttle = slow && speed > 2 ? 's' : Math.abs(error) < 0.45 && !slow ? 'w' : '';
      const turn = Math.abs(error) < 0.13 ? '' : error > 0 ? 'd' : 'a';
      await press(throttle + turn);
      last = pose;
      pose = await tick(4);
    }
    await tick(1, 'blocked');
    assert.fail(JSON.stringify({ u, d, pose }));
  }
  async function finish() {
    await press();
    await page.evaluate(() => {
      window.paintFrame = true;
      window.lb.e.manual = false;
    });
  }
  return { tick, sail, press, finish };
}
