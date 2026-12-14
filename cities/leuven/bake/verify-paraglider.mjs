import { join } from 'node:path';
import assert from 'node:assert/strict';
import { playerViews } from './playerViews.mjs';
import { film } from './motionFilm.mjs';

// The observer stays on Ladeuzeplein. Film the canopy from the local scene
// and watch the same pilot's seat, hands and brakes on the second client.
await playerViews('paraglider', async ({ enter, out }) => {
  const [pilot, observer] = await Promise.all([enter('401,104,-2.46', true), enter('429,157,.1', true)]);
  await pilot.waitForFunction(() => Number(document.querySelector('.roam-presence')?.dataset.player) > 0);
  const id = await pilot.locator('.roam-presence').getAttribute('data-player');
  await pilot.keyboard.press('h');
  await pilot.locator('.explore').click();
  const pages = [pilot, observer];
  const films = await Promise.all(
    pages.map((page, i) =>
      film(page, i ? { distance: 3.58, height: 1.04 } : { distance: 17.2, height: 3.62, fov: 43, rise: 1.6 }),
    ),
  );
  await Promise.all(
    pages.map((page, i) =>
      page.evaluate(
        ({ i, id }) => {
          const t = window.trial;
          const glider = () => t.scene.getObjectByName(i ? 'Paraglider ' + id : 'Paraglider');
          const rider = () => (i ? t.scene.getObjectByName('Player ' + id) : t.player);
          t.rows = [];
          t.landed = false;
          t.active = () => glider()?.visible;
          window.film.subject = () => (t.normal ? null : t.active() ? glider() : t.rows.length ? rider() : null);
          t.sample = () => {
            const g = glider(),
              p = rider();
            if (!g?.visible) {
              if (t.rows.length && p?.visible && p.getObjectByName('bag')?.visible) t.landed = true;
              return;
            }
            const wing = g.getObjectByName('Canopy'),
              seat = g.getObjectByName('Suspension');
            const lines = g.getObjectByName('Risers and brakes');
            if (!lines || !p?.getObjectByName('ikhandL')) return;
            const matrix = lines.matrix.clone();
            const v = g.position.clone();
            const end = (line, y) => {
              lines.getMatrixAt(line, matrix);
              return v.clone().set(0, y, 0).applyMatrix4(matrix);
            };
            let link = 0,
              length = 0,
              grip = 0;
            const knots = wing.userData.junctions;
            for (let j = 0; j < 12; j++) {
              const upper = v
                .clone()
                .fromArray(knots, j * 3)
                .applyMatrix4(wing.matrix);
              const lower = v.clone().fromArray(seat.userData.riser);
              lower.x *= Math.sign(knots[j * 3]);
              const rest = lower.distanceTo(v.clone().fromArray(knots, j * 3));
              lower.applyMatrix4(seat.matrix);
              length = Math.max(length, Math.abs(upper.distanceTo(lower) - rest));
              link = Math.max(link, end(j, 0.5).distanceTo(upper), end(j, -0.5).distanceTo(lower));
            }
            const hands = ['L', 'R'].map((side, j) => {
              const h = g.worldToLocal(p.getObjectByName('ikhand' + side).getWorldPosition(v.clone()));
              grip = Math.max(grip, h.distanceTo(end(14 + j, 0)));
              return seat.worldToLocal(g.localToWorld(h)).y;
            });
            const foot = p.worldToLocal(p.getObjectByName('ikfootL').getWorldPosition(v.clone()));
            t.rows.push({
              time: window.lb.e.time,
              x: g.position.x,
              z: g.position.z,
              y: g.position.y,
              bank: wing.rotation.z,
              pitch: wing.rotation.x,
              swing: seat.rotation.z,
              foot: foot.y,
              link,
              length,
              grip,
              pull: hands[1] - hands[0],
            });
          };
        },
        { i, id },
      ),
    ),
  );
  await pilot.getByRole('button', { name: 'Paraglide', exact: true }).click();
  await pilot.keyboard.press('h');
  await pilot.waitForFunction(() => window.trial.rows.length > 3);
  const start = await pilot.evaluate(() => window.trial.rows[0].time);
  const until = (time) => pilot.waitForFunction((t) => window.lb.e.time >= t, start + time);
  const keys = pilot.keyboard;
  await keys.down('s');
  await until(0.66);
  await keys.down('a');
  await until(1.34);
  await keys.up('a');
  await keys.down('Space');
  await keys.down('d');
  await until(2.7);
  await keys.up('d');
  await keys.down('a');
  await until(3.38);
  await keys.up('a');
  await until(3.85);
  await keys.up('Space');
  await keys.down('Shift');
  await until(4.2);
  await pilot.evaluate(() => {
    window.trial.normal = true;
  });
  await pilot.waitForTimeout(140);
  await pilot.screenshot({ path: join(out, 'return-street.jpg'), quality: 92 });
  await pilot.evaluate(() => {
    window.trial.normal = false;
  });
  await pilot.waitForFunction(() => window.trial.landed, null, { timeout: 85000 });
  await keys.up('s');
  await keys.up('Shift');
  await observer.waitForFunction(() => window.trial.landed, null, { timeout: 12000 });
  await pilot.waitForTimeout(450);
  await Promise.all(films.map((save, i) => save(join(out, i ? 'pilot.webm' : 'wing.webm'))));
  for (const [i, page] of pages.entries()) {
    const rows = await page.evaluate(() => window.trial.rows);
    const top = (key) => Math.max(...rows.map((r) => r[key])),
      bottom = (key) => Math.min(...rows.map((r) => r[key]));
    const rise = top('y') - rows[0].y;
    console.log(i ? 'observer' : 'pilot', rows.length, 'frames', {
      rise,
      roll: [bottom('bank'), top('bank')],
      pitch: [bottom('pitch'), top('pitch')],
      swing: [bottom('swing'), top('swing')],
      pull: [bottom('pull'), top('pull')],
      grip: top('grip'),
      link: top('link'),
      length: top('length'),
      last: rows.at(-1),
    });
    assert.ok(rise > 9 && top('pitch') > 0.1 && bottom('pitch') < -0.055);
    assert.ok(bottom('bank') < -0.15 && top('bank') > 0.15 && top('swing') > 0.095 && bottom('swing') < -0.095);
    assert.ok(top('pull') > 0.165 && bottom('pull') < -0.165);
    assert.ok(top('link') < 0.0001 && top('grip') < 0.001 && top('length') < 0.06);
    assert.ok(top('foot') > 0.41 && rows.at(-1).foot < 0.145);
  }
});
