import { join } from 'node:path';
import assert from 'node:assert/strict';
import { playerViews } from './playerViews.mjs';
import { film } from './motionFilm.mjs';
import { libraryArrival } from '../../../shared/bibliotheek.ts';

await playerViews('seated', async ({ enter, out }) => {
  const { x, z, yaw } = libraryArrival;
  const terrace = '-83.718,180.558,-0.32';
  for (const [label, name, drop, height] of [
    ['diner', 'Terrace guest', terrace, 0.466],
    ['bench', 'Bench visitor', '59.9,-11.4,1', 0.485],
    ['reader', 'Reader', [x, z, yaw].join(','), 0.495],
  ]) {
    const page = await enter(drop);
    if (label === 'reader') await page.keyboard.press('e');
    await page.waitForFunction((name) => window.trial.scene.getObjectByName(name)?.getObjectByName('neck'), name);
    await page.waitForTimeout(600);
    const save = await film(page, { height: 0.73, distance: 2.65, rise: 0.075 });
    await page.evaluate((name) => {
      const { scene, player } = window.trial;
      const people = scene
        .getObjectsByProperty('name', name)
        .filter((o) => o.visible && o.getObjectByName('neck'))
        .sort((a, b) => a.position.distanceTo(player.position) - b.position.distanceTo(player.position));
      const subject = people[0],
        start = window.lb.e.time;
      const summary = (window.trial.records = people.map(() => ({ drift: 0, turn: [], lift: [], hip: 0 })));
      const samples = people.map((o, i) => {
        const local = (bone) => o.worldToLocal(o.getObjectByName(bone).getWorldPosition(o.position.clone()));
        const feet = ['ikfootL', 'ikfootR'].map(local);
        const hip = local('legupL');
        const record = summary[i];
        record.hip = hip.y;
        return () => {
          record.drift = Math.max(
            record.drift,
            feet[0].distanceTo(local('ikfootL')),
            feet[1].distanceTo(local('ikfootR')),
            hip.distanceTo(local('legupL')),
          );
          record.lift.push(local('ikhandL').y);
          record.turn.push(o.getObjectByName('neck').quaternion.y);
        };
      });
      window.film.clearance = 0.67;
      window.film.subject = () => {
        window.trial.elapsed = window.lb.e.time - start;
        if (window.trial.elapsed > 7.5) window.film.distance = 16;
        samples.forEach((f) => f());
        return subject;
      };
    }, name);
    await page.waitForFunction(() => window.trial.elapsed > 9);
    await save(join(out, label + '.webm'));
    const data = await page.evaluate(() => window.trial.records);
    const range = (xs) => Math.max(...xs) - Math.min(...xs);
    console.log(
      label,
      data.length,
      'people, frames',
      data[0].turn.length,
      'peak drift',
      Math.max(...data.map((d) => d.drift)),
      'smallest gesture',
      Math.min(...data.map((d) => range(d.lift))),
    );
    for (const { hip, drift, lift, turn } of data) {
      assert.ok(hip > height + 0.058 && hip < height + 0.073);
      assert.ok(drift < 0.001 && range(lift) > 0.03 && range(turn) > 0.025);
    }
    await page.close();
  }
  const [a, b] = await Promise.all([enter(terrace, true), enter('-69,182,1.3', true)]);
  await a.waitForFunction(() => Number(document.querySelector('.roam-presence')?.dataset.player) > 0);
  const id = await a.locator('.roam-presence').getAttribute('data-player');
  await b.waitForFunction((id) => window.trial.scene.getObjectByName('Player ' + id)?.getObjectByName('neck'), id);
  const save = await film(b, { height: 0.85, distance: 3.1 });
  await b.evaluate((id) => {
    const player = window.trial.scene.getObjectByName('Player ' + id);
    window.film.subject = () => player;
    window.film.clearance = 0.7;
    window.trial.pose = () => {
      const hip = player.getObjectByName('legupL').getWorldPosition(player.position.clone());
      return [player.position.y, player.worldToLocal(hip).y, player.rotation.y];
    };
  }, id);
  const start = await b.evaluate(() => window.trial.pose());
  console.log('standing', start, await a.locator('.roam-action').first().textContent());
  await a.keyboard.press('e');
  await b.waitForFunction(() => window.trial.pose()[1] < 0.57);
  await b.waitForTimeout(500);
  const seat = await b.evaluate(() => window.trial.pose());
  await a.keyboard.down('ArrowLeft');
  await a.waitForTimeout(1400);
  await a.keyboard.up('ArrowLeft');
  await b.waitForTimeout(500);
  const turned = await b.evaluate(() => window.trial.pose());
  console.log('seated and looking round', seat, turned);
  assert.ok(Math.abs(start[0] - seat[0]) < 0.12 && Math.abs(seat[1] - 0.533) < 0.003);
  assert.ok(Math.abs(turned[2] - seat[2]) < 0.01);
  await a.keyboard.press('e');
  await b.waitForFunction(() => window.trial.pose()[1] > 0.75);
  await b.waitForTimeout(500);
  await save(join(out, 'peer.webm'));
});
