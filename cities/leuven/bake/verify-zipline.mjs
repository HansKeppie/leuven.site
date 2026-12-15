import { join } from 'node:path';
import assert from 'node:assert/strict';
import { basinZip, libraryZip } from '../../../web/src/game/zipMotion.ts';
import { playerViews } from './playerViews.mjs';
import { film } from './motionFilm.mjs';

const basin = process.argv[4] === 'basin';
const { start: zipStart, finish: zipFinish } = basin ? basinZip : libraryZip;

// Inspect the ride on both clients. Use the actual cable mesh to check the
// roller contact, including the first and last few centimetres of travel.
await playerViews('zipline', async ({ enter, out }) => {
  const [pilot, observer] = await Promise.all([
    enter('401,104,-2.46', true),
    enter(basin ? '109.84,-838.59,.1' : '448,138,.1', true),
  ]);
  await pilot.waitForFunction(() => Number(document.querySelector('.roam-presence')?.dataset.player) > 0);
  const id = await pilot.locator('.roam-presence').getAttribute('data-player');
  await pilot.keyboard.press('h');
  await pilot.locator('.explore').click();
  const pages = [pilot, observer];
  const films = await Promise.all(pages.map((page) => film(page, { distance: 4.15, height: 1.28, rise: 0.02 })));
  await Promise.all(
    pages.map((page, i) =>
      page.evaluate(
        ({ i, id, basin }) => {
          const t = window.trial;
          window.film.clearance = 1.15;
          const rig = () => t.scene.getObjectByName(i ? 'Zipline ' + id : 'Zipline');
          const rider = () => (i ? t.scene.getObjectByName('Player ' + id) : t.player);
          const wire = () => t.scene.getObjectByName(basin ? 'Vaartkom cable' : 'Library cable');
          const shown = (wire) => wire?.visible && wire.parent.visible;
          t.rows = [];
          window.film.subject = () => (t.normal ? null : rig()?.visible ? rig() : t.rows.length ? rider() : null);
          t.sample = () => {
            const g = rig(),
              p = rider(),
              cable = wire();
            if (!g?.visible) {
              if (t.rows.length && !shown(cable) && p?.visible && p.getObjectByName('bag')?.visible) t.landed = true;
              return;
            }
            if (!p?.getObjectByName('ikhandL')) return;
            const v = g.position.clone();
            const at = (root, name) => root.getObjectByName(name).getWorldPosition(v.clone());
            const seat = g.getObjectByName('Zipline harness');
            const wheel = g.getObjectByName('Front sheave');
            if (!t.segments) {
              const position = cable.geometry.attributes.position;
              // The first 98 rods are the wire. Average opposite points on each end ring.
              const ring = (j) =>
                v
                  .clone()
                  .fromBufferAttribute(position, j)
                  .lerp(v.clone().fromBufferAttribute(position, j + 5), 0.5);
              t.segments = Array.from({ length: 98 }, (_, j) => [ring(j * 22), ring(j * 22 + 11)]);
            }
            let error = 0;
            for (const name of ['Front sheave', 'Rear sheave']) {
              const center = at(g, name);
              let distance = Infinity;
              for (const [a, b] of t.segments) {
                const axis = b.clone().sub(a);
                const u = Math.max(0, Math.min(1, axis.dot(center.clone().sub(a)) / axis.lengthSq()));
                distance = Math.min(distance, center.distanceTo(a.clone().lerp(b, u)));
              }
              error = Math.max(error, Math.abs(distance - 0.117));
            }
            const grip = Math.max(
              ...['L', 'R'].map((side, j) => at(p, 'ikhand' + side).distanceTo(at(g, 'Grip ' + (j ? -1 : 1)))),
            );
            const foot = p.worldToLocal(at(p, 'ikfootL'));
            t.rows.push({
              time: window.lb.e.time,
              x: g.position.x,
              z: g.position.z,
              y: g.position.y,
              grip,
              error,
              visible: shown(cable) && p.visible,
              swing: seat.rotation.x,
              roll: wheel.rotation.x,
              foot: foot.y,
            });
          };
        },
        { i, id, basin },
      ),
    ),
  );
  await pilot.getByRole('button', { name: basin ? 'Zipline over Vaartkom' : 'Zipline', exact: true }).click();
  await pilot.keyboard.press('h');
  await pilot.waitForFunction((x) => window.trial.rows.at(-1)?.x < x, basin ? 128 : 463);
  await pilot.evaluate(() => {
    window.trial.normal = true;
  });
  await pilot.waitForTimeout(100);
  await pilot.screenshot({ path: join(out, 'in-flight.jpg'), quality: 93 });
  await pilot.evaluate(() => {
    window.trial.normal = false;
  });
  await Promise.all(pages.map((page) => page.waitForFunction(() => window.trial.landed, null, { timeout: 24000 })));
  await pilot.waitForTimeout(400);
  await Promise.all(films.map((save, i) => save(join(out, i ? 'peer.webm' : 'rider.webm'))));
  for (const [i, page] of pages.entries()) {
    const rows = await page.evaluate(() => window.trial.rows);
    const top = (key) => Math.max(...rows.map((r) => r[key])),
      bottom = (key) => Math.min(...rows.map((r) => r[key]));
    console.log(i ? 'observer' : 'rider', rows.length, 'frames', {
      grip: top('grip'),
      error: top('error'),
      roll: top('roll'),
      swing: [bottom('swing'), top('swing')],
      foot: top('foot'),
      last: rows.at(-1),
    });
    assert.ok(rows.every((r) => r.visible));
    assert.ok(top('grip') < 0.001 && top('error') < 0.002);
    assert.ok(bottom('swing') < -0.18 && top('swing') > 0.16);
    assert.ok(top('foot') > 0.43 && rows.at(-1).foot < 0.145);
    const last = rows.at(-1);
    const span = Math.hypot(zipStart.x - zipFinish.x, zipStart.z - zipFinish.z);
    assert.ok(top('roll') * 0.081 > span);
    assert.ok(Math.hypot(last.x - zipFinish.x, last.z - zipFinish.z) < 0.32);
  }
});
