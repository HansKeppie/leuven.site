import { lightingWalk } from './lightingWalk.mjs';
import assert from 'node:assert/strict';
import { garages, garageVisit } from '../../../web/src/game/motorcycles.ts';
import { chalkPoint } from '../../../web/src/game/chalkRun.ts';

// Watch the two diagonal paths that approach from opposite sides. Leave
// the game clock, route positions and motion capture running normally.
function observe({ start, end }) {
  const { scene } = window;
  const bike = scene.getObjectByName('Taken motorcycle');
  const dx = end.x - start.x,
    dz = end.z - start.z;
  const along = (p) => (p.x - start.x) * dx + (p.z - start.z) * dz;
  const side = (p) => (p.z - start.z) * dx - (p.x - start.x) * dz;
  const path = scene.children.filter((m) => m.name === 'walking' && m.visible);
  const pairs = [-1, 1].map((sign) => {
    const candidates = path.filter((m) => {
      const offset = side(m.position) * sign;
      const at = along(m.position);
      const inward = sign * (dz * Math.sin(m.rotation.y) - dx * Math.cos(m.rotation.y));
      return at > 1 && at < 15 && offset > 1.55 && offset < 5.3 && inward > 0.31;
    });
    candidates.sort((a, b) => Math.abs(side(a.position)) - Math.abs(side(b.position)));
    const root = candidates[0];
    if (!root) throw Error('Missing approach ' + sign);
    const neck = root.getObjectByName('neck');
    const ankles = ['ikfootL', 'ikfootR'].map((name) => root.getObjectByName(name));
    const hold = [];
    return { root, sign, neck, initial: neck.quaternion.clone(), ankles, hold, progress: [], turn: 0 };
  });
  const point = (b) => b.getWorldPosition(b.position.clone());
  let frame;
  function sample() {
    const at = along(bike.position);
    for (const row of pairs) {
      const offset = side(row.root.position) * row.sign;
      row.progress.push([at, offset, along(row.root.position)]);
      if (offset > 1.55 && offset < 1.85) {
        row.turn = Math.max(row.turn, row.initial.angleTo(row.neck.quaternion));
        // Only compare planted feet. A lifting shoe can already be in
        // its next stride while still within 1 cm of the waiting line.
        const last = row.progress.at(-2);
        if (last && Math.abs(last[1] - offset) < 0.00001 && Math.abs(last[2] - along(row.root.position)) < 0.00001) {
          row.planted ??= performance.now();
          if (performance.now() - row.planted > 175) row.hold.push(row.ankles.map(point));
        } else row.planted = undefined;
      }
    }
    frame = requestAnimationFrame(sample);
  }
  sample();
  window.crossing = {
    launch: () => pairs.every((m) => side(m.root.position) * m.sign < 2.66),
    approach: () => along(bike.position) > 2.35,
    near: () => along(bike.position) > 4.4,
    passed: () => along(bike.position) > 12.5,
    done: () => pairs.every((m) => side(m.root.position) * m.sign < -1.51),
    result: () => {
      cancelAnimationFrame(frame);
      return pairs.map(({ turn, progress, hold }) => {
        const still = hold;
        const drift = Math.max(0, ...still.flatMap((pair) => pair.map((foot, j) => foot.distanceTo(still[0][j]))));
        return {
          turn,
          hold: hold.length,
          drift,
          start: progress[0],
          end: progress.at(-1),
          first: progress.find((p) => p[1] < 1.49),
          longest: Math.max(
            ...progress.slice(1).map((p, i) => Math.hypot(p[1] - progress[i][1], p[2] - progress[i][2])),
          ),
        };
      });
    },
  };
}
await lightingWalk('Yield at Grote Markt', async ({ page, arrive, shot, phone, select }) => {
  const i = garages.findIndex((b) => b.square === 'Grote Markt');
  const button = (name) => page.getByRole('button', { name, exact: true });
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  async function centre(el, id) {
    const b = await el.boundingBox();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2, id };
  }
  for (const stop of [false, true]) {
    if (stop) await phone(garageVisit(i), garages[i]);
    else {
      await arrive(garageVisit(i), garages[i]);
      await page.keyboard.press('h');
    }
    await select('Street lighting', 'day');
    await select('Weather', 'clear');
    await button('Ride motorcycle (E)').click();
    await button('Chalk run (G)').click({ timeout: 26000 });
    await button('End chalk run (G)').waitFor();
    await page.evaluate(observe, { start: chalkPoint(0, 0, 1), end: chalkPoint(1, 0, 1) });
    const wait = (method) => page.waitForFunction((name) => window.crossing[name](), method, { timeout: 15500 });
    await wait('launch');
    if (stop) {
      const stick = await centre(page.locator('.street-pad'), 1);
      const brake = await centre(button('Brake'), 2);
      await touch('touchStart', stick);
      try {
        await touch('touchMove', { ...stick, y: stick.y - 30 });
        await wait('approach');
        await touch('touchStart', { ...stick, y: stick.y - 30 }, brake);
        await page.waitForTimeout(650);
        await shot('braked');
        await wait('done');
      } finally {
        await touch('touchEnd');
      }
    } else {
      await page.keyboard.down('w');
      try {
        await wait('near');
        await shot('waiting');
        await wait('passed');
      } finally {
        await page.keyboard.up('w');
        await page.keyboard.press('Space');
      }
      await wait('done');
    }
    const data = await page.evaluate(() => window.crossing.result());
    console.log(stop ? 'Stopped' : 'Riding', JSON.stringify(data));
    await shot(stop ? 'crossing' : 'clear');
    for (const p of data) {
      assert.ok(p.longest < 0.2);
      if (stop) {
        assert.ok(p.first[0] < 4);
        assert.ok(Math.abs(p.end[0] - p.first[0]) < 0.02);
      } else {
        assert.ok(p.hold > 6);
        assert.ok(p.drift < 0.04);
        assert.ok(p.turn > 0.24);
        assert.ok(p.first[0] > p.first[2] + 0.5);
      }
    }
  }
});
