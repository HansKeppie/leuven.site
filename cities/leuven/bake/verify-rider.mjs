import { join } from 'node:path';
import assert from 'node:assert/strict';
import { playerViews } from './playerViews.mjs';
import { film } from './motionFilm.mjs';
import { pedalFoot, ridingWrist } from '../../../web/src/game/cycleFit.ts';

await playerViews('rider', async ({ enter, out }) => {
  // Look back across the square to leave space behind the observer's shoulder.
  const [a, b] = await Promise.all([enter('419,122,1.82', true), enter('411,131,2.7', true)]);
  await a.waitForFunction(() => Number(document.querySelector('.roam-presence')?.dataset.player) > 0);
  const id = await a.locator('.roam-presence').getAttribute('data-player');
  await b.waitForFunction((id) => window.trial.scene.getObjectByName('Player ' + id)?.getObjectByName('bag'), id);
  const pages = [a, b];
  const films = await Promise.all(pages.map((page) => film(page, { distance: 3.58, height: 0.93, rise: 0.44 })));
  await Promise.all(
    pages.map((page, i) =>
      page.evaluate(
        ({ i, id }) => {
          const t = window.trial;
          const player = i ? t.scene.getObjectByName('Player ' + id) : t.player;
          const bike = t.scene.getObjectByName(i ? 'Bike ' + id : 'Leuven · city bike');
          const bag = player.getObjectByName('bag');
          const local = (name) =>
            bike.worldToLocal(player.getObjectByName(name).getWorldPosition(player.position.clone())).toArray();
          t.rows = [];
          t.phase = 'before';
          window.film.subject = () => player;
          t.sample = () => {
            const row = {
              time: window.lb.e.time,
              phase: t.phase,
              kit: !!player.getObjectByName('City cycling kit')?.visible,
              visible: bike.visible,
              gap: Math.hypot(player.position.x - bike.position.x, player.position.z - bike.position.z),
              bag: bag.visible && bag.parent.name === 'torso',
              pos: player.position.toArray(),
            };
            if (bike.visible && bike.getObjectByName('Kruk')) {
              row.crank = bike.getObjectByName('Kruk').parent.rotation.x;
              row.fork = bike.getObjectByName('Vork').parent.rotation.y;
              row.wheel = bike.getObjectByName('Wiel').parent.rotation.x;
              row.bank = bike.rotation.z;
              row.hip = local('legupL');
              row.feet = ['ikfootR', 'ikfootL'].map(local);
              row.hands = ['ikhandR', 'ikhandL'].map(local);
            }
            t.rows.push(row);
          };
        },
        { i, id },
      ),
    ),
  );
  const phase = async (label, seconds, distance = 3.58) => {
    await Promise.all(
      pages.map((p) =>
        p.evaluate(
          ({ label, distance }) => {
            window.trial.phase = label;
            window.film.distance = distance;
          },
          { label, distance },
        ),
      ),
    );
    await a.waitForFunction((s) => {
      const rows = window.trial.rows,
        first = rows.find((r) => r.phase === window.trial.phase);
      return first && rows.at(-1).time - first.time > s;
    }, seconds);
  };
  await phase('before', 0.4);
  await a.keyboard.press('c');
  await Promise.all(pages.map((p) => p.waitForFunction(() => window.trial.rows.at(-1)?.feet)));
  await phase('mount', 0.9);
  const keys = a.keyboard;
  await keys.down('w');
  await phase('pedal', 2.45);
  await keys.down('a');
  await phase('left', 0.84);
  await keys.up('a');
  await keys.up('w');
  await keys.down('d');
  await phase('right', 0.84);
  await keys.up('d');
  await phase('coast', 1.45);
  await keys.down('s');
  await phase('brake', 1.32);
  await keys.up('s');
  await phase('stopped', 0.64);
  await keys.down('w');
  await phase('restart', 1.7, 18);
  await keys.up('w');
  await keys.down('s');
  await phase('stop', 1.15);
  await keys.up('s');
  // A parked local bike is still visible on the very first walking frame.
  // Mark the transition before dispatching the key to both render loops.
  await Promise.all(pages.map((page) => page.evaluate(() => (window.trial.phase = 'dismount'))));
  await keys.press('c');
  await phase('dismount', 1.1);
  const coastAngles = [];
  for (const [i, page] of pages.entries()) {
    await films[i](join(out, i ? 'peer.webm' : 'local.webm'));
    const rows = await page.evaluate(() => window.trial.rows);
    const group = (name) => rows.filter((r) => r.phase === name);
    assert.ok(rows.every((r) => r.bag));
    assert.ok(!rows[0].visible);
    // After dismount the local bicycle stays in its parking spot. The
    // remote mode returns to walking and releases the temporary bike.
    const end = rows.at(-1);
    assert.ok(i ? !end.visible : end.visible && end.gap > 0.6);
    const samples = rows.filter((r) => r.feet && !['before', 'mount', 'dismount'].includes(r.phase));
    assert.ok(samples.every((r) => r.kit), 'Lost the riding kit during ' + samples.find((r) => !r.kit)?.phase);
    assert.ok(!rows.at(-1).kit, 'Kit still visible after dismount');
    let soles = 0,
      wrists = 0,
      hip = 0;
    for (const r of samples) {
      hip = Math.max(hip, Math.abs(r.hip[1] - 0.951));
      for (const [index, side] of [-1, 1].entries()) {
        soles = Math.max(
          soles,
          pedalFoot(side, r.crank).target.distanceTo({ x: r.feet[index][0], y: r.feet[index][1], z: r.feet[index][2] }),
        );
        wrists = Math.max(
          wrists,
          ridingWrist(side, r.fork).distanceTo({ x: r.hands[index][0], y: r.hands[index][1], z: r.hands[index][2] }),
        );
      }
    }
    const distance = (xs) => Math.hypot(...xs[0].pos.map((v, j) => v - xs.at(-1).pos[j]));
    const sweep = (xs, k) =>
      xs.slice(1).reduce((sum, r, i) => {
        const t = r[k] - xs[i][k];
        return sum + Math.atan2(Math.sin(t), Math.cos(t));
      }, 0);
    const coast = group('coast'),
      stop = group('stopped');
    const foot = sweep(coast, 'crank'),
      wheel = sweep(coast, 'wheel');
    const angle = stop.at(-1).crank;
    coastAngles.push(angle);
    const turns = samples.map((r) => r.fork),
      lean = samples.map((r) => r.bank);
    console.log(
      i ? 'peer' : 'local',
      samples.length,
      'ankle, wrist and hip errors',
      soles,
      wrists,
      hip,
      'fork and lean',
      Math.min(...turns),
      Math.max(...turns),
      Math.min(...lean),
      Math.max(...lean),
    );
    console.log(
      'pedal radians',
      sweep(group('pedal'), 'crank'),
      'coast metres, crank and wheel radians',
      distance(coast),
      foot,
      wheel,
      'brake distance',
      distance(group('brake')),
      'stationary',
      distance(stop),
      'restart',
      distance(group('restart')),
    );
    assert.ok(samples.length > 64 && hip < 0.003 && soles < 0.002 && wrists < 0.018);
    assert.ok(
      Math.max(...turns) > 0.08 && Math.min(...turns) < -0.08 && Math.max(...lean) > 0.1 && Math.min(...lean) < -0.1,
    );
    assert.ok(sweep(group('pedal'), 'crank') > 4 && distance(coast) > 3 && Math.abs(foot) < 0.01 && wheel > 7);
    assert.ok(distance(group('brake')) > 0.4 && distance(stop) < 0.05 && distance(group('restart')) > 1.3);
  }
  assert.ok(Math.abs(coastAngles[0] - coastAngles[1]) < 0.01);
});
