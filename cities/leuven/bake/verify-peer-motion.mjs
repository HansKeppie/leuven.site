import { join } from 'node:path';
import assert from 'node:assert/strict';
import { playerViews } from './playerViews.mjs';
import { film } from './motionFilm.mjs';

await playerViews('peer-motion', async ({ enter, out }) => {
  const [a, b] = await Promise.all([enter('419,122,1.82', true), enter('411,131,-.4', true)]);
  await a.waitForFunction(() => Number(document.querySelector('.roam-presence')?.dataset.player) > 0);
  const id = await a.locator('.roam-presence').getAttribute('data-player');
  await b.waitForFunction((id) => window.trial.scene.getObjectByName('Player ' + id)?.getObjectByName('bag'), id);
  const pages = [a, b];
  const films = await Promise.all(pages.map((page) => film(page)));
  await Promise.all(
    pages.map((page, i) =>
      page.evaluate(
        ({ i, id }) => {
          const t = window.trial;
          const player = i ? t.scene.getObjectByName('Player ' + id) : t.player;
          const board = i ? t.scene.getObjectByName('Board ' + id) : t.board;
          window.film.subject = () => player;
          t.rows = [];
          t.phase = 'idle';
          const world = (name) => player.getObjectByName(name).getWorldPosition(player.position.clone());
          const local = (name) => player.worldToLocal(world(name)).toArray();
          t.sample = () => {
            const bag = player.getObjectByName('bag');
            t.rows.push({
              phase: t.phase,
              time: window.lb.e.time,
              pos: player.position.toArray(),
              forward: player.getWorldDirection(player.position.clone()).toArray(),
              foot: local('ikfootL'),
              other: local('ikfootR'),
              hip: local('legupL')[1],
              anchor: world('ikfootL').toArray(),
              hand: local('ikhandL'),
              board: board.visible,
              pack: bag?.visible && bag.parent.name === 'torso',
              visible: player.visible,
            });
          };
        },
        { i, id },
      ),
    ),
  );
  const phase = async (name, ms, distance = 3.25) => {
    await Promise.all(
      pages.map((p) =>
        p.evaluate(
          ({ name, distance }) => {
            window.trial.phase = name;
            window.film.distance = distance;
          },
          { name, distance },
        ),
      ),
    );
    await a.waitForTimeout(ms);
  };
  const keys = a.keyboard;
  await phase('idle', 300);
  await keys.down('w');
  await phase('walk', 1800);
  await keys.down('Shift');
  await phase('sprint', 1250);
  await keys.up('Shift');
  await keys.press('Space');
  await phase('jump', 1120);
  await keys.down('ArrowLeft');
  await phase('turn', 420);
  await keys.up('ArrowLeft');
  await keys.up('w');
  await keys.down('s');
  await phase('reverse', 1100);
  await keys.up('s');
  await phase('stop', 630);
  await keys.press('b');
  await phase('mount', 710);
  await keys.down('w');
  await phase('ride', 1300);
  await keys.up('w');
  await phase('brake', 1400);
  await keys.press('b');
  await phase('dismount', 860);
  await keys.down('w');
  await phase('distance', 1250, 24);
  await keys.up('w');
  await phase('rest', 700, 24);
  await Promise.all(films.map((save, i) => save(join(out, (i ? 'observer' : 'player') + '.webm'))));
  const rows = await Promise.all(pages.map((p) => p.evaluate(() => window.trial.rows)));
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
  const span = (xs) => Math.max(...xs) - Math.min(...xs);
  const sample = (list, name, settle = 0.43) => {
    const part = list.filter((r) => r.phase === name);
    return part.filter((r) => r.time >= part[0].time + settle);
  };
  const speeds = (list) => list.slice(1).map((r, i) => distance(r.pos, list[i].pos) / (r.time - list[i].time));
  for (const [i, list] of rows.entries()) {
    console.log(i ? 'observer' : 'player', list.length, 'frames');
    assert.ok(list.every((r) => r.visible && r.pack));
    for (const [name, target] of [
      ['walk', 2.45],
      ['sprint', 6.8],
      ['reverse', 2.45],
      ['distance', 2.45],
    ]) {
      const section = sample(list, name);
      const measured = speeds(section);
      const mean = measured.reduce((a, b) => a + b, 0) / measured.length;
      const variance = measured.reduce((s, n) => s + (n - mean) ** 2, 0) / measured.length;
      const swing = span(section.map((r) => r.hand[2]));
      const slip = [];
      if (name === 'walk')
        for (const [n, r] of section.entries()) {
          if (n && [r, section[n - 1]].every((f) => f.foot[1] < 0.039 && Math.abs(f.foot[2]) < 0.16))
            slip.push(distance(r.anchor, section[n - 1].anchor));
        }
      console.log(
        name,
        'mean',
        mean.toFixed(2),
        'deviation',
        Math.sqrt(variance).toFixed(2),
        'arm swing',
        swing.toFixed(2),
        'flat stance samples',
        slip.length,
        'peak drift',
        Math.max(0, ...slip).toFixed(4),
      );
      assert.ok(Math.abs(mean - target) < 0.65 && swing > 0.26);
      if (name === 'walk') {
        assert.ok(slip.length > 0 && Math.max(...slip) < 0.012);
        assert.ok(Math.sqrt(variance) < 1);
      }
    }
    const jump = sample(list, 'jump', 0);
    const rise = span(jump.map((r) => r.pos[1]));
    // At the apex both shoes leave their usual tracks together.
    const tuck = jump.filter((r) => r.foot[1] > 0.25 && r.other[1] > 0.34);
    const recovery = jump.concat(sample(list, 'turn', 0));
    const crouch = Math.min(...recovery.map((r) => r.hip));
    console.log('tucked frames', tuck.length, 'lowest hip', crouch);
    assert.ok(tuck.length > 1 && crouch < 0.61 && recovery.at(-1).hip > crouch + 0.08);
    const change = span(
      sample(list, 'turn', 0)
        .concat(sample(list, 'reverse', 0))
        .map((r) => r.forward[2]),
    );
    const ride = sample(list, 'ride', 0.15);
    const braking = sample(list, 'brake', 0);
    console.log({ rise, change, topSpeed: Math.max(...speeds(ride)), finalSpeed: speeds(braking).at(-1) });
    assert.ok(rise > 0.67 && change > 0.3);
    assert.ok(
      ride.every((r) => r.board) &&
        braking.every((r) => r.board) &&
        Math.max(...speeds(ride)) > 6 &&
        speeds(braking).at(-1) < 0.01,
    );
    assert.ok(sample(list, 'dismount').every((r) => !r.board));
  }
  for (const phase of ['stop', 'dismount', 'rest']) {
    const [local, remote] = rows.map((list) => sample(list, phase).at(-1).pos);
    console.log(phase, 'difference', distance(local, remote));
    assert.ok(distance(local, remote) < 0.02);
  }
});
