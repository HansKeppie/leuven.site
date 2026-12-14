import assert from 'node:assert/strict';
import { playerViews } from './playerViews.mjs';
import { funbox, parkPoint, skate } from '../../../shared/sportpleinpark.ts';

await playerViews('balance', async ({ enter, views }) => {
  async function mount(drop) {
    const page = await enter(drop);
    await page.keyboard.press('b');
    await page.waitForFunction(() => window.trial.board?.visible && window.trial.board.getObjectByName('Deck'));
    await page.waitForTimeout(475);
    await page.evaluate(() => {
      const t = window.trial;
      const deck = t.board.getObjectByName('Deck');
      const point = (name) =>
        deck.worldToLocal(t.player.getObjectByName(name).getWorldPosition(t.player.position.clone()));
      const shoes = ['ikfootL', 'ikfootR'].map(point);
      t.rows = [];
      t.sample = () => {
        if (!t.board.visible) return;
        t.rows.push({
          x: t.board.position.x,
          z: t.board.position.z,
          y: t.board.position.y,
          slope: t.board.rotation.x,
          bank: deck.parent.rotation.z,
          hips: point('pelvis').toArray(),
          head: point('neck').toArray(),
          hand: point('ikhandL').toArray(),
          drift: Math.max(point('ikfootL').distanceTo(shoes[0]), point('ikfootR').distanceTo(shoes[1])),
        });
      };
    });
    return page;
  }
  async function finish(page) {
    await page.keyboard.up('w');
    await page.waitForTimeout(950);
    const rows = await page.evaluate(() => {
      window.trial.sample = undefined;
      return window.trial.rows;
    });
    const drift = Math.max(...rows.map((r) => r.drift));
    console.log(rows.length, 'samples, peak shoe slip', drift);
    assert.ok(drift < 0.003);
    await page.keyboard.press('b');
    await page.waitForFunction(() => !window.trial.board.visible);
    await page.waitForTimeout(400);
    await views(page, 'off');
    assert.equal(await page.evaluate(() => window.trial.detached), 0);
    await page.close();
    return rows;
  }
  const rider = await mount();
  const keys = rider.keyboard;
  const travelled = async (d) =>
    rider.waitForFunction((d) => {
      const a = window.trial.rows[0],
        b = window.trial.rows.at(-1);
      return a && Math.hypot(a.x - b.x, a.z - b.z) > d;
    }, d);
  await views(rider, 'ready');
  await keys.down('w');
  await travelled(0.6);
  await views(rider, 'push');
  await travelled(8);
  await views(rider, 'coast');
  await keys.down('ArrowLeft');
  await rider.waitForFunction(() => window.trial.rows.at(-1).bank < -0.115);
  await views(rider, 'left');
  await keys.up('ArrowLeft');
  await keys.down('ArrowRight');
  await rider.waitForFunction(() => window.trial.rows.at(-1).bank > 0.115);
  await views(rider, 'right');
  await keys.up('ArrowRight');
  await rider.waitForTimeout(300);
  await keys.up('w');
  await rider.waitForFunction(() => window.trial.rows.at(-1).hips[2] < -0.04);
  await views(rider, 'brake');
  const data = await finish(rider);
  const reach = (coords) => Math.max(...coords) - Math.min(...coords);
  const movement = {
    shift: reach(data.map((r) => r.head[2])),
    lower: reach(data.map((r) => r.hips[1])),
    hands: reach(data.map((r) => r.hand[1])),
  };
  console.log(movement);
  assert.ok(movement.shift > 0.23 && movement.lower > 0.083 && movement.hands > 0.17);
  const start = parkPoint(11.15, funbox.v);
  const ramp = await mount([start.x, start.z, skate.yaw - Math.PI / 2].join(','));
  await ramp.keyboard.down('w');
  await ramp.waitForFunction(() => window.trial.rows.at(-1)?.slope < -0.145);
  await views(ramp, 'up');
  await ramp.waitForFunction(() => window.trial.rows.at(-1)?.slope > 0.145);
  await views(ramp, 'down');
  const cross = await finish(ramp);
  const rise = Math.max(...cross.map((r) => r.y)) - cross[0].y;
  const bend = reach(cross.map((r) => r.hips[1]));
  console.log('ramp rise', rise, 'crouch', bend);
  assert.ok(rise > 0.38 && rise < 0.58 && bend > 0.1);
});
