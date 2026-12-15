import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { crossing, measuredPaving } from './stationWalk.ts';
import { stationPoint as at, stationLocal } from '../../../shared/benedenplein.ts';
import { rideStreet, checkTyres } from './rideStreet.mjs';
await streetWalk('benedenplein', async (controls) => {
  const { page, arrive, look, walk, shot } = controls;
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () =>
    window.scene.getObjectByName('Onderdoorgang')?.count === 1 && window.scene.getObjectByName('Benedenplein');
  await arrive(at(20.59, -5.7), at(0, 0), ready);
  await look('portal', at(-40, 0), 0.074);
  await look('shop', at(5, 4), 0.065);
  const positions = await page.evaluate(() =>
    Array.from(window.scene.getObjectByName('Benedenplein').geometry.attributes.position.array),
  );
  const mesh = measuredPaving(positions);
  for (const east of [false, true]) {
    const points = east ? crossing : crossing.slice().reverse();
    const name = east ? 'kessel-lo' : 'leuven';
    const course = points.slice(1, -1);
    const surface = (x, z) => (mesh.elevation(x, z) !== undefined ? 'square' : 'outside');
    const wheels = await rideStreet(controls, course, 'ride-' + name, ready, surface, !east, 'square', mesh);
    checkTyres(mesh, wheels);
    await arrive(points[0], points[1], ready, !east);
    await page.evaluate(() => {
      const post = window.lb.e.post,
        draw = post.render;
      window.steps = [];
      post.render = function (scene, camera, ...args) {
        const { x, y, z } = window.lb.U.uTorch.value;
        window.steps.push([x, y, z]);
        return draw.call(this, scene, camera, ...args);
      };
    });
    for (const q of points.slice(1)) {
      await walk(q);
      if (east && q === crossing[3]) await look('tunnel', at(0, 0), 0.08);
      if (east && q === crossing[5]) await look('exit', at(2, -1), 0.064);
      if (!east && q === crossing[9]) await look('east', at(0, -1), 0.075);
      if (!east && q === crossing[11]) await look('bikes', at(55, -4), 0.021);
      if (!east && q === crossing[3]) await look('ramp', at(-116, -0.6), 0.084);
    }
    await shot('walk-' + name);
    const samples = await page.evaluate(() => window.steps);
    const foot = samples.filter(([x, , z]) => {
      const { u } = stationLocal(x, z);
      return u > -114.8 && u < 96.8;
    });
    const height = foot.map(([x, y, z]) => y - mesh.elevation(x, z));
    console.log(name, foot.length, 'views, torch above paving', Math.min(...height), Math.max(...height));
    assert.ok(foot.length > 100 && height.every((h) => Math.abs(h - 1.43) < 0.003));
  }
});
