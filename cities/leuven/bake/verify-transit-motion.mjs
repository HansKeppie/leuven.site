import { join } from 'node:path';
import { writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { playerViews } from './playerViews.mjs';
import { stationDoor, heverleeDoor } from '../../../shared/spoorlijn.ts';

await playerViews('transit-motion', async ({ enter, out }) => {
  for (const [name, drop, dir] of [
    ['south', stationDoor, 1],
    ['north', heverleeDoor, -1],
    ['bus', null, 0],
  ]) {
    const page = await enter(drop ? [drop.x, drop.z, drop.yaw].join(',') : '49.34,-17.87,-2.61');
    const wait = (f) => page.waitForFunction(f, null, { timeout: 85000 });
    if (dir) {
      await wait(() => window.trial.scene.getObjectByName('Gewelf'));
      await page.keyboard.press('e');
      await wait(() => window.trial.scene.getObjectByName('Desiro')?.visible);
    } else {
      await wait(() =>
        window.trial.scene.children.find(
          (b) =>
            b.visible &&
            b.name.startsWith('Bus 4a · Wijgmaal') &&
            b.getObjectByName('DoorFront').position.z < -0.56 &&
            b.position.x < 60,
        ),
      );
    }
    await page.evaluate((dir) => {
      const t = window.trial,
        post = window.lb.e.post,
        draw = post.render;
      const vehicle = dir
        ? t.scene.getObjectByName('Coach 2')
        : t.scene.children.find(
            (b) =>
              b.visible &&
              b.name.startsWith('Bus 4a · Wijgmaal') &&
              b.getObjectByName('DoorFront').position.z < -0.56 &&
              b.position.x < 60,
          );
      const lead = dir ? t.scene.getObjectByName('Coach ' + (2 + dir)) : vehicle;
      const driver = lead.getObjectByName(dir ? 'Machinist' : 'Chauffeur');
      t.rows = [];
      t.shots = {};
      t.queue = [];
      const local = (o, v) => o.localToWorld(o.position.clone().fromArray(v));
      t.queue.push(
        dir
          ? ['platform', lead, [dir * 18, 2.4, dir * 2.85], [dir * 13.85, 2.33, 0], 47]
          : ['platform', lead, [-0.6, 1.67, -9.6], [-0.52, 1.47, -5], 36],
      );
      post.render = function (scene, cam, ...args) {
        let viewpoint = cam,
          shot;
        const riders = vehicle.getObjectsByProperty('name', dir ? 'Passenger' : 'Reiziger');
        if (driver?.getObjectByName('neck')) {
          const probe = (actor) => {
            const pos = (n) => actor.worldToLocal(actor.getObjectByName(n).getWorldPosition(cam.position.clone()));
            return {
              neck: pos('neck').z,
              hip: pos('pelvis').toArray(),
              feet: ['L', 'R'].flatMap((s) => pos('ikfoot' + s).toArray()),
              hands: ['L', 'R'].flatMap((s) => pos('ikhand' + s).toArray()),
            };
          };
          if (riders.length && riders.every((r) => r.getObjectByName('neck'))) {
            const people = [driver, ...riders].map(probe);
            const distance = vehicle.position.distanceTo((t.origin ??= vehicle.position.clone()));
            const row = { people, distance, stage: t.stage ?? 'rest', first: riders.length };
            t.rows.push(row);
            if (t.stage === 'start' && distance > 6 && !t.departing) {
              t.departing = true;
              const rider = riders[dir ? 1 : 2];
              t.queue.push(['leaving', rider, [-1.28, 1.01, 0.71], [0, 0.84, 0.13], 68]);
              if (dir)
                t.queue.push(
                  ['head-on', lead, [dir * 17.65, 2.92, 0.17], [dir * 13.25, 2.727, 0], 31],
                  ['desk', driver, [-0.68, 1.28, 0.528], [0, 0.829, 0.214], 65],
                );
              else t.queue.push(['wheel', driver, [-0.44, 1.356, 0.69], [0, 0.817, 0.31], 62]);
            }
            if (t.stage === 'brake' && !t.stopping) {
              t.stopping = true;
              const rider = riders[dir ? 1 : 2];
              t.queue.push(
                ['braking', rider, [-1.28, 1.01, 0.71], [0, 0.84, 0.13], 68],
                ['lap', rider, [-0.36, 1.18, 0.524], [0, 0.659, 0.182], 62],
              );
            }
            if (t.stage === 'settled' && !t.still) {
              t.still = true;
              t.queue.push(['stopped', riders[dir ? 1 : 2], [-1.28, 1.01, 0.71], [0, 0.84, 0.13], 68]);
            }
          }
          if (t.queue.length) {
            const [label, subject, at, to, fov] = t.queue.shift();
            viewpoint = cam.clone();
            viewpoint.position.copy(local(subject, at));
            viewpoint.lookAt(local(subject, to));
            viewpoint.fov = fov;
            viewpoint.updateProjectionMatrix();
            viewpoint.updateMatrixWorld(true);
            shot = label;
          }
        }
        const result = draw.call(this, scene, viewpoint, ...args);
        if (shot) t.shots[shot] = window.lb.e.canvas.toDataURL('image/jpeg', 0.95);
        return result;
      };
    }, dir);
    try {
      const stage = (stage) => page.evaluate((s) => (window.trial.stage = s), stage);
      await wait(() => window.trial.shots.platform);
      await page.keyboard.press('e');
      await wait(() => window.trial.rows.length > 5);
      await stage('start');
      await wait(() => window.trial.departing && window.trial.queue.length === 0);
      if (dir) await page.keyboard.press('z');
      else await wait(() => window.trial.rows.at(-1)?.distance > 180);
      await page.waitForTimeout(1200);
      await stage('brake');
      await wait(() => window.trial.shots.lap);
      if (dir) await page.waitForFunction(() => document.querySelector('.street-head').textContent.match(/arrived/i));
      else await wait(() => /at dirk boutslaan/i.test(document.querySelector('.street-head').textContent));
      await page.waitForTimeout(1000);
      await stage('settled');
      await wait(() => window.trial.shots.stopped);
      const rows = await page.evaluate(() => window.trial.rows);
      const last = rows.at(-1).people;
      assert.equal(last.length, dir ? 4 : 6);
      for (const [i, base] of last.entries()) {
        const delta = (r) => (r.people[i].neck - base.neck) * (dir && i ? (i === 2 ? dir : -dir) : 1);
        const start = Math.min(...rows.filter((r) => r.stage === 'start').map(delta));
        const brake = Math.max(...rows.filter((r) => r.stage === 'brake').map(delta));
        let drift = 0;
        for (const row of rows) {
          for (const k of !dir && !i ? ['hip', 'feet'] : ['hip', 'feet', 'hands']) {
            drift = Math.max(drift, ...row.people[i][k].map((x, j) => Math.abs(x - base[k][j])));
          }
        }
        console.log(name, i, rows.length, start.toFixed(4), brake.toFixed(4), drift.toFixed(5));
        assert.ok(start < -0.009 && brake > 0.009 && drift < 0.002);
      }
    } finally {
      const shots = await page.evaluate(() => window.trial.shots);
      for (const [label, url] of Object.entries(shots))
        await writeFile(join(out, name + '-' + label + '.jpg'), Buffer.from(url.split(',')[1], 'base64'));
      console.log(name, Object.keys(shots), await page.locator('.street-head').textContent());
      await page.close();
    }
  }
});
