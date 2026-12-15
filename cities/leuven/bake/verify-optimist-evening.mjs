import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { marketSpot as at, cafeChairs } from '../../../shared/vismarkt.ts';

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const chairs = cafeChairs();
await streetWalk('optimist-evening', async ({ page, arrive, shot }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T10:00:00Z'));
  await arrive(at(-37.1, 10.43), at(-37.1, 2.4), () =>
    window.scene.children.filter((a) => a.name.startsWith('De Optimist · ') && a.children.length).length === 4, true);
  await page.evaluate(() => {
    const e = window.lb.e, post = e.post, render = post.render;
    e.manual = true;
    window.clock = performance.now();
    post.render = function (...args) {
      if (window.capture) return render.apply(this, args);
    };
  });

  // Observe the five occupied places and all four visitors from the same
  // camera. Track the loaded figure as well as its scene root through dusk.
  const gotSeat = new Map(), lighting = page.getByLabel('Street lighting');
  let previous, peak = 0;
  async function observe(phase, frames) {
    const data = await page.evaluate((frames) => {
      const samples = [];
      for (let i = 0; i < frames; i++) {
        window.capture = i === frames - 1;
        window.lb.e.frame(0.1, window.clock += 100);
        samples.push(window.scene.children.filter((a) =>
          a.name === 'Terrace guest' || a.name.startsWith('De Optimist · '))
          .map(({ id, name, children, position: { x, z }, visible }) => ({ id, name, figure: children[0]?.id, x, z, visible })));
      }
      return { samples, hour: window.lb.U.uHour.value, lamps: window.lb.U.uLamps.value };
    }, frames);
    await shot(phase);
    let walking = 0, seated = 0;
    for (const [i, sample] of data.samples.entries()) {
      const guests = sample.filter((a) => a.name !== 'Terrace guest' || chairs.some((q) => distance(a, q) < 0.02));
      assert.equal(guests.length, 9);
      seated = walking = 0;
      for (const a of guests) {
        const old = previous?.find((b) => b.id === a.id && b.figure === a.figure);
        assert.ok(a.visible && a.figure && (!previous || old), 'Lost a guest at ' + phase + ' frame ' + i);
        const step = old ? distance(a, old) : 0;
        peak = Math.max(peak, step);
        if (step > 0.01) walking++;
        if (chairs.some((q) => distance(q, a) < 0.01)) {
          seated++;
          if (a.name !== 'Terrace guest' && !gotSeat.has(a.id)) gotSeat.set(a.id, phase + ' frame ' + i);
        }
      }
      previous = guests;
    }
    const waiting = 9 - walking - seated;
    console.log(phase, data.hour, data.lamps, { seated, waiting, walking });
    return [seated, waiting, walking];
  }

  await lighting.selectOption('day', { force: true });
  assert.deepEqual(await observe('day', 200), [5, 2, 2]);
  await lighting.selectOption('dusk', { force: true });
  await observe('approach', 30);
  assert.equal(gotSeat.size, 1);
  assert.deepEqual(await observe('evening', 200), [8, 1, 0]);
  assert.equal(new Set(gotSeat.values()).size, 3);
  await lighting.selectOption('day', { force: true });
  assert.deepEqual(await observe('return', 200), [5, 2, 2]);
  assert.ok(peak < 0.131);
  console.log({ peak, gotSeat: [...gotSeat.values()] });
});
