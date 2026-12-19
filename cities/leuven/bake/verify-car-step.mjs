import assert from 'node:assert/strict';
import { stationDriver } from './stationDriver.mjs';

// Step back with a shoe part way over the sill. The helper then enters
// again, checking that the car remains usable on keyboard and touch.
async function cancel({ page, shot, button, small, tap }) {
  await page.evaluate(() => {
    const car = window.scene.getObjectByName('Station estate');
    const player = window.scene.getObjectByName('Local player');
    const body = car.getObjectByName('Car 2');
    const door = car.getObjectByName('Driver door');
    const [left, right] = ['ikfootL', 'ikfootR'].map((name) => player.getObjectByName(name));
    const local = (node) => body.worldToLocal(node.getWorldPosition(car.position.clone())).toArray();
    const post = window.lb.e.post,
      render = post.render;
    window.steps = [];
    post.render = function (...args) {
      const row = { left: local(left), right: local(right), angle: door.rotation.y };
      window.steps.push(row);
      return render.apply(this, args);
    };
  });
  const use = (label) => (small ? tap(label) : page.keyboard.press('e'));
  await use('Drive car (E)');
  await button('Cancel (E)').waitFor({ timeout: 6000 });
  await page.waitForFunction(
    () => {
      const row = window.steps.at(-1);
      return row.angle < -1 && row.right[2] > -0.92;
    },
    null,
    { timeout: 8500 },
  );
  await use('Cancel (E)');
  await page.getByText('Stepping back', { exact: true }).waitFor({ timeout: 3000 });
  await shot(small ? 'mini' : 'back');
  await button('Drive car (E)').waitFor({ timeout: 10000 });
  const rows = await page.evaluate(() => window.steps);
  const planted = rows.filter(({ angle, right }) => angle < -1 && right[2] > -1.1);
  const drift = Math.max(...planted.map(({ left }) => Math.hypot(...left.map((n, i) => n - planted[0].left[i]))));
  console.log({ small, frames: rows.length, planted: planted.length, drift, closed: rows.at(-1).angle });
  assert.ok(planted.length >= 4 && drift < 0.005);
  assert.ok(Math.abs(rows.at(-1).angle) < 0.0001);
  await shot(small ? 'mini-return' : 'return');
}
await stationDriver(
  'Step over the sill',
  async ({ shot, small }) => shot(small ? 'mini-aboard' : 'aboard'),
  [false, true],
  { beforeBoard: cancel },
);
