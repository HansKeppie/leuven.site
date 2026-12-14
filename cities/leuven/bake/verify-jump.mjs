import { join } from 'node:path';
import assert from 'node:assert/strict';
import { playerViews } from './playerViews.mjs';
import { film } from './motionFilm.mjs';

// The two high steps at the De Nayer entrance and the slope on Ramberg
// exercise actual changes in walking height. No manual camera or rig poses.
await playerViews('jump', async ({ enter, out }) => {
  for (const [label, drop] of [
    ['standing'],
    ['sprint'],
    ['slope', '-146.06,443.23,-1.74533'],
    ['kerb', '-732.28381,1382.16667,-2.34973'],
    ['down', '-731.08110,1383.35394,0.79186'],
    ['board'],
  ]) {
    const page = await enter(drop);
    const riding = label === 'board';
    if (riding) {
      await page.keyboard.press('b');
      await page.waitForFunction(() => window.trial.board?.getObjectByName('Deck'));
    }
    const save = await film(page, { height: 0.67, distance: 4.15, rise: 0.4 });
    await page.evaluate(() => {
      const t = window.trial;
      const shadow = t.scene.getObjectByName('Actor contact shadows');
      const v = t.player.position.clone();
      window.film.subject = () => t.player;
      window.film.clearance = 1.36;
      t.rows = [];
      t.sample = (player, board) => {
        const local = (name) => player.worldToLocal(player.getObjectByName(name).getWorldPosition(v)).toArray();
        const { x, y, z } = player.position;
        const cast = shadow.instanceMatrix.array;
        if (!shadow.count || Math.hypot(cast[12] - x, cast[14] - z) > 0.08) return;
        t.rows.push({
          s: performance.now() / 1000,
          x,
          y,
          z,
          ground: cast[13] - 0.022,
          shade: shadow.geometry.getAttribute('contactStrength').getX(0),
          hip: local('legupL')[1],
          left: local('ikfootL'),
          right: local('ikfootR'),
          board: board.visible,
        });
      };
    });
    const until = (f, value) => page.waitForFunction(f, value, { timeout: 12000 });
    await until(() => window.trial.rows.length > 14);
    if (label === 'sprint') await page.keyboard.down('Shift');
    if (label !== 'standing' && label !== 'down') {
      await page.keyboard.down('w');
      await until(
        (distance) => {
          const a = window.trial.rows[0],
            b = window.trial.rows.at(-1);
          return Math.hypot(a.x - b.x, a.z - b.z) > distance;
        },
        label === 'kerb' ? 1.0 : 1.55,
      );
    }
    await page.keyboard.press('Space');
    if (label === 'down') await page.keyboard.down('w');
    await until(() => window.trial.rows.at(-1).shade < 0.63);
    await until(() => window.trial.rows.at(-1).shade > 1.15);
    if (label === 'kerb') await page.keyboard.up('w');
    const end = await page.evaluate(() => window.trial.rows.at(-1).s);
    await until((s) => window.trial.rows.at(-1).s > s + 0.46, end);
    await page.keyboard.up('w');
    await page.keyboard.up('Shift');
    await save(join(out, label + '.webm'));
    const { rows, detached } = await page.evaluate(() => ({
      rows: window.trial.rows,
      detached: window.trial.detached,
    }));
    await page.screenshot({ path: join(out, label + '-street.jpg'), quality: 90 });
    await page.close();
    const base = rows[0].shade;
    const start = rows.findIndex((r) => r.shade < 0.997 * base) - 1;
    const contact = rows.findIndex((r, i) => i > start + 1 && r.shade > 0.998 * base);
    const air = rows.slice(start, contact);
    const landing = rows.slice(contact).filter((r) => r.s < rows[contact].s + 0.23);
    const rise = Math.max(...air.map((r) => r.y)) - rows[start].y;
    const duration = rows[contact].s - rows[start].s;
    const step = rows[contact].ground - rows[start].ground;
    const load = Math.min(...landing.map((r) => r.hip));
    const flex = rows[contact].hip - load;
    const min = (name) => Math.min(...landing.map((r) => r[name][1]));
    const pull = (name) => Math.max(...air.map((r) => r[name][1]));
    console.log(label, {
      frames: rows.length,
      rise,
      duration,
      step,
      flex,
      load,
      shade: Math.min(...air.map((r) => r.shade)) / base,
      feet: ['left', 'right'].map((name) => [min(name), pull(name)]),
    });
    assert.equal(detached, 0);
    assert.ok(rows.every((r) => r.board === riding));
    assert.ok(Math.abs(rise - 0.85) < 0.05 && duration > 0.58 && duration < 0.88);
    assert.ok(Math.min(...air.map((r) => r.shade)) / base < 0.27);
    assert.ok(flex > 0.054 && rows.at(-1).hip > load + 0.045);
    if (label === 'kerb' || label === 'slope') assert.ok(step > 0.18 && duration < 0.754);
    if (label === 'down') assert.ok(step < -0.14 && duration > 0.75);
    if (riding)
      for (const foot of ['left', 'right']) {
        const point = rows[start][foot];
        for (const row of [...air, ...landing]) assert.ok(Math.hypot(...point.map((v, i) => v - row[foot][i])) < 0.001);
      }
    if (!riding)
      for (const name of ['left', 'right']) {
        assert.ok(pull(name) > 0.24);
        assert.ok(min(name) < 0.142);
      }
  }
});
