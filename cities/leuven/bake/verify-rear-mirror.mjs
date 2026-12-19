import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';

// Use two already-posed street actors. Move them only for the offscreen
// pass, then restore their transforms before the next simulation step.
function crossing(atNight) {
  const {
    scene,
    lb: {
      e: { r },
    },
  } = window;
  const body = scene.getObjectByName('Station estate').getObjectByName('Car 2');
  const render = r.render;
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      r.render = render;
      reject(Error('No rear pass'));
    }, 5000);
    r.render = function (s, c) {
      if (c.name !== 'Rear view') return render.call(this, s, c);
      clearTimeout(timeout);
      r.render = render;
      const actor = scene.getObjectByName(atNight ? 'driving' : 'cycling');
      if (!actor) {
        reject(Error('Missing actor'));
        return render.call(this, s, c);
      }
      const target = r.getRenderTarget(),
        { width: w, height: h } = target;
      const pose = actor.matrix.clone(),
        visible = actor.visible,
        auto = actor.matrixAutoUpdate;
      const half = (v) => (v < 1024 ? v / 16777216 : ((v % 1024) + 1024) * 2 ** ((v >> 10) - 25));
      const read = () => {
        r.clear();
        render.call(r, s, c);
        const data = new Uint16Array(w * h * 4);
        r.readRenderTargetPixels(target, 0, 0, w, h, data);
        return data;
      };
      try {
        actor.visible = false;
        const prior = read();
        const sample = (side) => {
          actor.visible = true;
          actor.matrixAutoUpdate = false;
          const local = pose.clone().makeRotationY(atNight ? 0 : (Math.sign(side) * Math.PI) / 2);
          local.setPosition(atNight ? -11 : -4, 0, side);
          actor.matrix.copy(actor.parent.matrixWorld).invert().multiply(body.matrixWorld).multiply(local);
          actor.matrixWorldNeedsUpdate = true;
          const data = read();
          let sum = 0,
            count = 0,
            peak = 0;
          for (let i = 0; i < w * h; i++) {
            const light = half(data[4 * i]);
            const change = light - half(prior[4 * i]);
            if (atNight ? change < 0.5 : Math.abs(change) < 0.06) continue;
            count++;
            peak = Math.max(peak, light);
            sum += 1 - ((i % w) + 0.5) / w; // the glass reverses U
          }
          return { side, count, peak, x: sum / count };
        };
        const distance = atNight ? 1.18 : 0.63;
        resolve([sample(-distance), sample(distance)]);
      } catch (e) {
        reject(e);
      } finally {
        actor.visible = visible;
        actor.matrix.copy(pose);
        actor.matrixAutoUpdate = auto;
        actor.matrixWorldNeedsUpdate = true;
        r.clear();
        render.call(r, s, c);
      }
    };
  });
}

await lightingWalk('Rear view', async ({ page, arrive, phone, select, shot }) => {
  const origin = { x: 965.075, z: -152.113 },
    toward = { x: origin.x + Math.sin(1.151), z: origin.z - Math.cos(1.151) };
  const button = (name) => page.getByRole('button', { name, exact: true });
  for (const small of [false, true]) {
    if (small) await phone(origin, toward);
    else {
      await arrive(origin, toward);
      await page.keyboard.press('h');
    }
    const cdp = small && (await page.context().newCDPSession(page));
    const tap = async (name) => {
      const b = await button(name).boundingBox();
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2, id: 2 }],
      });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    await select('Resolution', small ? 'mini' : 'high');
    await select('Street lighting', 'day');
    await select('Weather', 'clear');
    await select('Travel motion', small ? 'reduced' : 'full');
    if (await button('Third person').isVisible()) await button('Third person').click();
    await page.waitForTimeout(950);
    await page.keyboard.down('w');
    try {
      await page.waitForFunction(
        () => {
          const car = window.scene.getObjectByName('Station estate');
          const player = window.scene.getObjectByName('Local player');
          return car && player && car.worldToLocal(player.position.clone()).x > -1.23;
        },
        null,
        { timeout: 4500 },
      );
    } finally {
      await page.keyboard.up('w');
    }
    await button('Drive car (E)').waitFor({ timeout: 8000 });
    if (small) await tap('Drive car (E)');
    else await page.keyboard.press('e');
    await page.locator('.street-head span:text("Driving")').waitFor({ timeout: 26000 });
    if (await button('First person').isVisible()) await button('First person').click();
    await page.waitForTimeout(500);
    await shot(small ? 'mini-seat' : 'seat');
    const sides = (pair) => {
      assert.ok(pair[0].x < 0.44 && pair[1].x > 0.56 && pair.every((s) => s.count > 12), JSON.stringify(pair));
    };
    const cyclists = await page.evaluate(crossing, false);
    sides(cyclists);
    console.log('cyclists', cyclists);
    const result = await page.evaluate(async () => {
      const glass = window.scene.getObjectByName('Rear mirror');
      const body = window.scene.getObjectByName('Station estate').getObjectByName('Car 2');
      const seat = body.worldToLocal(window.cam.position.clone());
      const { r } = window.lb.e,
        render = r.render;
      const rows = [],
        delta = [];
      let then = 0;
      try {
        r.render = function (s, c) {
          if (c.name !== 'Rear view') return render.call(this, s, c);
          const { triangles, calls } = this.info.render;
          const start = performance.now();
          render.call(this, s, c);
          rows.push([
            start,
            performance.now() - start,
            this.info.render.triangles - triangles,
            this.info.render.calls - calls,
          ]);
        };
        for (let i = 0; i < 130; i++) {
          const time = await new Promise((resolve) => requestAnimationFrame(resolve));
          if (then) delta.push(time - then);
          then = time;
        }
      } finally {
        r.render = render;
      }
      delta.sort((a, b) => a - b);
      return {
        eye: seat.toArray(),
        minGap: Math.min(...rows.slice(1).map((p, i) => p[0] - rows[i][0])),
        visible: glass?.visible,
        map: glass?.material.map?.image?.width,
        n: rows.length,
        cost: rows[6],
        median: delta[64],
        p95: delta[122],
        peak: delta[128],
      };
    });
    console.log(small, result);
    assert.ok(result.visible && result.map === (small ? 144 : 288) && result.n >= 5);
    assert.ok(result.p95 > 0 && result.cost[2] > 100);
    assert.ok(result.minGap > (small ? 36 : 8), JSON.stringify(result));

    await select('Street lighting', 'night');
    await select('Weather', 'rain');
    await page.waitForTimeout(2500);
    await shot(small ? 'mini-rain' : 'rain');
    const lamps = await page.evaluate(crossing, true);
    console.log('headlights', lamps);
    sides(lamps);
    assert.ok(lamps.every((a) => a.peak > 1));
    assert.ok(await page.evaluate(() => window.scene.getObjectByName('Street rain')?.visible));
    if (small) await tap('Third person');
    else await page.keyboard.press('v');
    await button('First person').waitFor();
    const off = await page.evaluate(async () => {
      const { r } = window.lb.e,
        draw = r.render;
      let count = 0;
      r.render = function (s, c) {
        if (c.name === 'Rear view') count++;
        return draw.call(this, s, c);
      };
      try {
        for (let i = 0; i < 20; i++) await new Promise((r) => requestAnimationFrame(r));
        return count === 0 && !window.scene.getObjectByName('Rear mirror').visible;
      } finally {
        r.render = draw;
      }
    });
    assert.ok(off, 'rear camera still running outside the cabin');
    await shot(small ? 'mini-chase' : 'chase');
  }
});
