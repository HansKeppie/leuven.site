import { serialShaders } from './serialShaders.mjs';
import { lightingWalk } from './lightingWalk.mjs';
import assert from 'node:assert/strict';
import { garageVisit } from '../../../web/src/game/motorcycles.ts';

// Regrade one real frame from the same colour, depth, time, exposure and
// camera. This removes moving shadows, pedestrians and grain from the diff.
function compare() {
  const {
    e: { r, post },
  } = window.lb;
  const pass = post.pass;
  window.checked = undefined;
  window.log = [];
  post.pass = function (m, target) {
    if (m !== post.mGrade) return pass.call(this, m, target);
    const k = m.uniforms.shutter.value;
    window.log.push([k, document.querySelector('.street-head span')?.innerText]);
    if (!window.checked && k > 0.12) {
      const { width: w, height: h } = target;
      function frame() {
        pass.call(post, m, target);
        const pixels = new Uint8Array(w * h * 4);
        r.readRenderTargetPixels(target, 0, 0, w, h, pixels);
        return pixels;
      }
      m.uniforms.shutter.value = 0;
      const base = frame();
      m.uniforms.shutter.value = k;
      const moving = frame();
      let centre = 0,
        rim = 0,
        sum = 0,
        peak = 0;
      for (let i = 0; i < base.length; i += 4) {
        const x = (((i / 4) % w) + 0.5) / w;
        const diff = Math.max(...[0, 1, 2].map((j) => Math.abs(base[i + j] - moving[i + j])));
        if (diff === 0) continue;
        if (Math.abs(x - 0.5) < 0.215) centre++;
        if (Math.abs(x - 0.5) > 0.26 && diff >= 2) rim++;
        sum += diff;
        peak = Math.max(peak, diff);
      }
      window.checked = { k, w, h, centre, rim, sum, peak };
      return;
    }
    return pass.call(this, m, target);
  };
}
await lightingWalk('Peripheral motion on a motorcycle', async ({ page, arrive, shot, select, phone }) => {
  const button = (name) => page.getByRole('button', { name, exact: true });
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  async function tap(name) {
    const b = await button(name).boundingBox();
    await touch('touchStart', { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 });
    await touch('touchEnd');
  }
  if (process.argv.includes('--serial')) await serialShaders(page);
  for (const small of [false, true]) {
    const start = garageVisit(6);
    const facing = { x: 94, z: 77.5 };
    if (small) await phone(start, facing);
    else {
      await arrive(start, facing);
      await page.keyboard.press('h');
    }
    const motion = page.getByLabel('Travel motion', { exact: true });
    assert.notEqual(await motion.inputValue(), 'motor');
    await page.evaluate(() => {
      const { r, post } = window.lb.e;
      const program = () => r.properties.get(post.mGrade).currentProgram?.program;
      const first = program();
      if (!first) throw Error('No linked grade');
      window.reusedGrade = () => program() === first;
    });
    await select('Travel motion', 'motor');
    if (small) await tap('Ride motorcycle (E)');
    else await page.keyboard.press('e');
    const stopped = page.getByText('Motorcycle · 0 km/h', { exact: true });
    await stopped.waitFor({ timeout: 11000 });
    if (await button('First person').isVisible()) await button('First person').click();
    await page.evaluate(compare);
    await page.waitForTimeout(330);
    assert.ok(await page.evaluate(() => window.log.length > 0 && window.log.every((e) => e[0] === 0)));
    if (small) {
      const b = await page.locator('.street-pad').boundingBox();
      const finger = { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 };
      await touch('touchStart', finger);
      await touch('touchMove', { ...finger, y: finger.y - 55 });
    } else await page.keyboard.down('w');
    try {
      await page.waitForFunction(() => window.checked, null, { timeout: 5000 });
      const result = await page.evaluate(() => window.checked);
      console.log(small, result);
      await shot(small ? 'mini' : 'road');
      assert.ok(await page.evaluate(() => window.reusedGrade()));
      assert.equal(result.centre, 0);
      assert.ok(result.rim > 60);
      await select('Travel motion', 'reduced');
      await page.waitForTimeout(170);
      const n = await page.evaluate(() => window.log.length);
      await page.waitForTimeout(220);
      const reduced = await page.evaluate((n) => window.log.slice(n), n);
      assert.ok(reduced.length > 0 && reduced.every((e) => e[0] === 0));
    } finally {
      if (small) await touch('touchEnd');
      else await page.keyboard.up('w');
      console.log(await page.evaluate(() => window.log.slice(-4)));
    }
    if (small) await tap('Brake');
    else await page.keyboard.down('s');
    try {
      await stopped.waitFor({ timeout: 6000 });
    } finally {
      if (!small) await page.keyboard.up('s');
    }
    await select('Travel motion', 'motor');
    if (small) await tap('Dismount');
    else await page.keyboard.press('c');
    const remount = 'Remount motorcycle (C)';
    await button(remount).waitFor({ timeout: 7000 });
    const after = await page.evaluate(() => window.log.length);
    if (small) await tap(remount);
    else await page.keyboard.press('c');
    await stopped.waitFor({ timeout: 10000 });
    await page.waitForTimeout(330);
    const idle = await page.evaluate((n) => window.log.slice(n), after);
    assert.ok(idle.length > 0 && idle.every(([k]) => k === 0));
    assert.ok(await page.evaluate(() => window.reusedGrade()));
    console.log('Same grade on remount', small, idle.length);
  }
});
