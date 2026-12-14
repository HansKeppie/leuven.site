import { join } from 'node:path';
import assert from 'node:assert/strict';
import { forecourt } from '../../../shared/denDreef.ts';
import { playerViews } from './playerViews.mjs';
import { film } from './motionFilm.mjs';

// Shoot first down the middle, then to either side. Use the actual kick,
// match clock and goalkeeper. Only the filming camera changes position.
await playerViews('football', async ({ enter, out }) => {
  const page = await enter([forecourt.x, forecourt.z, forecourt.yaw].join(','));
  await page.waitForFunction(() => window.trial.scene.getObjectByName('Doelman')?.getObjectByName('ikfootR'));
  await page.keyboard.press('h');
  await page.getByRole('button', { name: 'Five penalties (Z)', exact: true }).click();
  await page.waitForTimeout(325);
  console.log('Entered match', await page.locator('.street-head').innerText());
  const status = async (name) =>
    page.waitForFunction(
      (name) =>
        Array.from(document.querySelectorAll('.street-head span')).some((label) =>
          label.textContent.toLowerCase().includes(name),
        ),
      name,
      { timeout: 13000 },
    );
  await status('penalty 1');
  await page.evaluate(() => {
    const t = window.trial,
      keeper = t.scene.getObjectByName('Doelman'),
      stand = keeper.parent;
    const ball = t.scene.getObjectByName('Voetbal'),
      pitch = stand.parent;
    const point = (subject, name) =>
      pitch.worldToLocal(subject.getObjectByName(name).getWorldPosition(ball.position.clone())).toArray();
    // Remain upright when the keeper dives and face the same direction.
    t.goalCamera = {
      visible: true,
      localToWorld(p) {
        const { x, y, z } = p;
        return pitch.localToWorld(p.set(stand.position.x - z, y, stand.position.z + x));
      },
    };
    t.sample = () => {
      if (!t.shot) return;
      t.rows.push({
        time: window.lb.e.time,
        ball: ball.position.toArray(),
        move: stand.position.z,
        lean: stand.rotation.z,
        left: point(t.player, 'ikfootL'),
        right: point(t.player, 'ikfootR'),
        hip: point(t.player, 'pelvis'),
        hands: ['ikhandL', 'ikhandR'].map((name) => point(keeper, name)),
        feet: ['ikfootL', 'ikfootR'].map((name) => point(keeper, name)),
      });
    };
  });
  const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
  for (const [i, dx] of [0, 47, -47].entries()) {
    const name = ['strike', 'right', 'left'][i];
    await status('penalty ' + (i + 1));
    if (dx) {
      await page.mouse.move(322, 334);
      await page.mouse.down();
      await page.mouse.move(322 + dx, 334, { steps: 5 });
      await page.mouse.up();
    }
    const save = await film(page, { distance: i ? 4.8 : 3.64, height: 0.84, rise: 0.4 });
    await page.evaluate((i) => {
      const t = window.trial;
      t.rows = [];
      t.shot = true;
      window.film.subject = () => (i ? t.goalCamera : t.player);
      window.film.clearance = 2;
    }, i);
    await page.waitForTimeout(248);
    await page.keyboard.press('e');
    await status('saved');
    await status('penalty ' + (i + 2));
    await save(join(out, name + '.webm'));
    const rows = await page.evaluate(() => {
      window.trial.shot = false;
      return window.trial.rows;
    });
    const base = rows[0],
      last = rows.at(-1);
    const flight = rows.findIndex((r) => r.ball[0] > 41.501);
    const plant = Math.max(...rows.map((r) => distance(r.left, base.left)));
    const recovery = distance(last.right, base.right);
    const sweep = Math.max(...rows.map((r) => r.right[0])) - Math.min(...rows.map((r) => r.right[0]));
    const move = Math.max(...rows.map((r) => Math.abs(r.move)));
    const tilt = Math.max(...rows.map((r) => Math.abs(r.lean)));
    const bend = Math.max(...rows.map((r) => Math.abs(r.hip[2] - base.hip[2])));
    const reach = rows.reduce((best, row) => Math.min(best, ...row.hands.map((h) => distance(h, row.ball))), Infinity);
    const settle = Math.max(...base.feet.map((p, i) => distance(p, last.feet[i])));
    console.log(name, rows.length, 'frames', { plant, recovery, sweep, bend, move, tilt, reach, settle });
    assert.ok(plant < 0.002 && recovery < 0.002 && sweep > 1.17 && bend > 0.035);
    assert.ok(flight > 0 && rows[flight - 1].right[0] < 41.22 && rows[flight].right[0] > 41.12);
    assert.ok(settle < 0.005 && reach < 0.42 && Math.abs(last.lean) < 0.001);
    if (dx) {
      assert.ok(move > 1 && tilt > 0.55 && rows.some((r) => r.move * dx > 40));
      const steps = rows.slice(rows.findLastIndex((r) => Math.abs(r.lean) > 0.0001) + 1);
      const plants = steps.map((r) => (r.feet[0][1] > 0.051 ? 1 : r.feet[1][1] > 0.051 ? -1 : 0)).filter(Boolean);
      const changes = plants.slice(1).filter((n, i) => n !== plants[i]).length;
      const slips = steps.slice(1).flatMap((r, i) =>
        r.feet.flatMap((f, j) => {
          const before = steps[i].feet[j];
          return Math.max(f[1], before[1]) < 0.0381 ? [distance(f, before)] : [];
        }),
      );
      console.log('Foot changes', changes, 'planted samples', slips.length, 'drift', Math.max(...slips));
      assert.ok(changes >= 4 && slips.length >= 10 && Math.max(...slips) < 0.002);
    }
  }
  await page.screenshot({ path: join(out, 'penalty-street.jpg'), quality: 92 });
});
