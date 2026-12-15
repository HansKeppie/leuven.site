import { join } from 'node:path';
import assert from 'node:assert/strict';
import { landing } from '../../../shared/vaartkom.ts';
import { basinZip } from '../../../web/src/game/zipMotion.ts';
import { playerViews } from './playerViews.mjs';

// Start away from the harbour so the first crossing includes asset streaming.
await playerViews('basin-zip', async ({ enter, out }) => {
  const pilot = await enter('401,104,-2.46');
  await pilot.setViewportSize({ width: 1160, height: 706 });
  await pilot.keyboard.press('h');
  const start = async () => {
    await pilot.locator('.explore').click();
    await pilot.getByRole('button', { name: 'Zipline over Vaartkom', exact: true }).click();
    await pilot.waitForFunction(() => window.trial.scene.getObjectByName('Kabeltoren')?.parent.visible);
  };
  const capture = (name) => pilot.screenshot({ path: join(out, name + '.jpg'), quality: 92 });
  await pilot.evaluate(() => {
    const t = window.trial;
    t.rows = [];
    t.sample = () => {
      const rig = t.scene.getObjectByName('Zipline');
      if (!rig?.visible) {
        if (t.rows.length && !t.scene.getObjectByName('Vaartkom zipline').visible)
          t.end ??= { t: window.lb.e.time, x: t.player.position.x, z: t.player.position.z };
        return;
      }
      const { x, y, z } = rig.position;
      t.rows.push({ t: window.lb.e.time, x, y, z });
    };
  });
  await start();
  await capture('deck');
  await pilot.waitForFunction(() => window.trial.rows.at(-1)?.x < 108);
  await capture('water');
  await pilot.waitForFunction(() => window.trial.rows.at(-1)?.x < 61);
  await capture('approach');
  await pilot.waitForFunction(() => window.trial.end);
  await capture('land');
  const { rows, end } = await pilot.evaluate(() => ({ rows: window.trial.rows, end: window.trial.end }));
  const elapsed = end.t - rows[0].t;
  const delta = Math.hypot(end.x - basinZip.finish.x, end.z - basinZip.finish.z);
  console.log({ elapsed, frames: rows.length, delta, start: rows[0], end });
  assert.ok(Math.abs(elapsed - basinZip.duration) < 0.12 && delta < 0.01);
  assert.ok(rows.every((r, i) => !i || (r.x <= rows[i - 1].x && r.y <= rows[i - 1].y + 0.001)));
  await pilot.keyboard.down('s');
  await pilot.waitForFunction(() => window.trial.player.position.x > window.trial.end.x + 3);
  await pilot.keyboard.up('s');
  await capture('walk');
  await start();
  await pilot.keyboard.press('v');
  await pilot.waitForFunction(() => window.trial.scene.getObjectByName('Zipline').position.x < 130);
  await capture('first-person');
  await pilot.getByRole('button', { name: /Back to quay/ }).click();
  await pilot.waitForFunction(() => !window.trial.scene.getObjectByName('Vaartkom zipline').visible);
  await pilot.waitForFunction(({ x, z }) => {
    const v = window.lb.U.uTorch.value;
    return Math.hypot(v.x - x, v.z - z) < 0.05;
  }, landing);
  await capture('pier');
  console.log('Walk, repeat, camera switch and early exit to the boarding pier passed');
});
