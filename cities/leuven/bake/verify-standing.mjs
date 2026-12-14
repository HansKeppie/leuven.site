import { join } from 'node:path';
import assert from 'node:assert/strict';
import { playerViews } from './playerViews.mjs';
import { film } from './motionFilm.mjs';
import { marketEntrance } from '../../../shared/beckerRemy.ts';

await playerViews('standing', async ({ enter, out }) => {
  const { x, z, yaw } = marketEntrance;
  const page = await enter([x, z, yaw].join(','));
  await page.waitForFunction(() => window.trial.scene.getObjectByName('Shopper')?.getObjectByName('neck'));
  await page.waitForTimeout(1000);
  const save = await film(page);
  await page.evaluate(() => {
    const trial = window.trial,
      clock = () => window.lb.e.time;
    const people = trial.scene
      .getObjectByName('De Becker Remyplein')
      .children.filter((o) => ['Shopper', 'Marktkramer'].includes(o.name) && o.visible && o.getObjectByName('neck'))
      .sort((a, b) => a.position.distanceTo(trial.player.position) - b.position.distanceTo(trial.player.position));
    const subject = people.find((p) => p.name === 'Shopper');
    window.film.subject = () => subject;
    window.film.clearance = 0.65;
    const first = clock();
    const watches = people.map((o) => {
      const joint = (name) => o.getObjectByName(name);
      const neck = joint('neck'),
        feet = ['ikfootL', 'ikfootR'].map(joint),
        hips = joint('pelvis'),
        torso = joint('torso');
      const world = (bone) => bone.getWorldPosition(o.position.clone());
      const base = feet.map(world);
      const data = { name: o.name, feet: 0, turn: [], weight: [], breath: [] };
      const sample = () => {
        data.feet = Math.max(data.feet, ...feet.map((f, i) => world(f).distanceTo(base[i])));
        data.turn.push(neck.quaternion.y);
        data.weight.push(o.worldToLocal(world(hips)).x);
        data.breath.push(o.worldToLocal(world(torso)).y);
      };
      return { data, sample };
    });
    let last = -1;
    trial.group = watches.map((w) => w.data);
    trial.sample = () => {
      trial.elapsed = clock() - first;
      if (trial.elapsed > 52) window.film.distance = 20;
      if (trial.elapsed - last < 0.15) return;
      last = trial.elapsed;
      watches.forEach((w) => w.sample());
    };
  });
  await page.waitForFunction(() => window.trial.elapsed >= 60, null, { timeout: 95000 });
  await save(join(out, 'market.webm'));
  const group = await page.evaluate(() => window.trial.group);
  const span = (xs) => Math.max(...xs) - Math.min(...xs);
  console.log(group.length, 'people, sample count', group[0]?.turn.length);
  assert.ok(group.length >= 8);
  const rms = (a, b) => Math.sqrt(a.reduce((sum, v, i) => sum + (v - b[i]) ** 2, 0) / a.length);
  const differences = [];
  for (const [i, p] of group.entries()) {
    if (i < 3)
      console.log(
        p.name,
        'foot drift',
        p.feet,
        'gaze, hips and chest ranges',
        span(p.turn),
        span(p.weight),
        span(p.breath),
      );
    assert.ok(p.feet < 0.001 && span(p.turn) > 0.1 && span(p.weight) > 0.018 && span(p.breath) > 0.006);
    for (const q of group.slice(0, i)) differences.push(rms(p.turn, q.turn));
    const first = p.turn.slice(0, 100);
    for (let offset = 60; offset < p.turn.length - 100; offset += 5)
      differences.push(rms(first, p.turn.slice(offset, offset + 100)));
  }
  console.log('Minimum difference between pairs and repeated 15-second windows', Math.min(...differences));
  assert.ok(Math.min(...differences) > 0.005);
});
