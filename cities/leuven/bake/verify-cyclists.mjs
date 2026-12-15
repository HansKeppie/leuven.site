import { join } from 'node:path';
import assert from 'node:assert/strict';
import { playerViews } from './playerViews.mjs';
import { film } from './motionFilm.mjs';

// Stand in the path of the eastbound bicycle on Bondgenotenlaan.
// Move aside and follow the same rider through the station junction.
await playerViews('cyclists', async ({ enter, out }) => {
  for (const ride of [false, true]) {
    const label = ride ? 'bike' : 'pavement';
    // Keep the shoulder camera away from the approaching cyclist.
    const page = await enter(ride ? '965,-139.428,-1.04' : '965,-139.428,-1.318');
    await page.waitForFunction(() => window.trial.scene.getObjectByName('cycling'));
    if (ride) await page.keyboard.press('c');
    const save = await film(page, { height: 0.92, distance: 3.64, rise: 0.45 });
    await page.evaluate(() => {
      const t = window.trial;
      const rider = t.scene.children.find(
        (c) =>
          c.name === 'cycling' &&
          c.userData.trafficId === 'cycling:3700:1' &&
          c.position.x > 915 &&
          c.position.x < 969 &&
          Math.abs(c.position.z + 135.18 + (c.position.x - 948.43) * 0.2545) < 0.55 &&
          Math.cos(c.rotation.y) > 0.9,
      );
      if (!rider)
        throw Error(
          'Missing eastbound rider ' +
            JSON.stringify(
              t.scene.children
                .filter((c) => c.name === 'cycling')
                .map((c) => [c.position.x, c.position.z, c.rotation.y]),
            ),
        );
      const part = (name) => rider.getObjectByName(name);
      if (!part('Palm 1') || !part('Palm -1')) throw Error('Missing Blender rider');
      t.rows = [];
      const post = window.lb.e.post,
        render = post.render;
      post.render = function (scene, cam, ...args) {
        t.view = cam.position;
        return render.call(this, scene, cam, ...args);
      };
      window.film.subject = () => (t.normal ? null : rider);
      const start = window.lb.e.time;
      t.sample = () => {
        const time = window.lb.e.time - start;
        const { x, z } = rider.position;
        const row = {
          time,
          x,
          z,
          visible: rider.visible,
          camera: Math.hypot(x - t.view.x, z - t.view.z),
          bus:
            !rider.visible &&
            t.scene.children.some((o) => {
              if (!o.name.startsWith('Bus ') || !o.visible) return false;
              const relative = o.worldToLocal(rider.position.clone());
              return Math.abs(relative.x) < 1.9 && Math.abs(relative.z) < 6.7;
            }),
          bank: rider.rotation.x,
          yaw: rider.rotation.y,
          front: part('Front wheel').rotation.z,
          rear: part('Rear wheel').rotation.z,
          steer: part('Fork').rotation.y,
          crank: part('Cranks').rotation.z,
          pedal: part('Pedal 1').position.toArray(),
          shoe: part('Shoe 1').position.toArray(),
          support: part('Shoe 1').rotation.z,
          player: t.player.position.toArray(),
          mounted: t.scene.getObjectByName('Leuven · city bike')?.visible,
        };
        t.rows.push(row);
        window.film.distance = time < 2.1 ? 14 : 3.64;
      };
    });
    const until = async (f) => page.waitForFunction(f, null, { timeout: 105000 });
    await until(() => window.trial.rows.at(-1)?.support < -0.9 || window.trial.rows.at(-1)?.time > 20);
    const stop = await page.evaluate(() => window.trial.rows.at(-1));
    console.log(label, 'pause', stop);
    if (ride) {
      await page.keyboard.down('w');
      await page.keyboard.down('d');
      // Clear the lane by a metre before straightening. Leaving less than
      // half a metre at the kerb makes the cyclist yield again.
      await until(() => window.trial.player.rotation.y < 0.96);
      await page.keyboard.up('d');
      await until(() => {
        const { x, z } = window.trial.player.position;
        return 0.247 * (x - 965) + 0.969 * (z + 139.428) > 0.88;
      });
      await page.keyboard.down('a');
      await until(() => window.trial.player.rotation.y > 1.82);
      await page.keyboard.up('a');
      await page.waitForFunction((start) => window.trial.rows.at(-1).time > start + 1.93, stop.time);
      await page.keyboard.up('w');
      await page.keyboard.down('s');
      await page.waitForFunction((start) => window.trial.rows.at(-1).time > start + 3.32, stop.time);
    } else {
      await page.keyboard.down('d');
      await page.waitForFunction((start) => window.trial.rows.at(-1).time > start + 0.91, stop.time);
      await page.keyboard.up('d');
      await page.keyboard.down('ArrowLeft');
      await page.waitForFunction((start) => window.trial.rows.at(-1).time > start + 1.29, stop.time);
      await page.keyboard.up('ArrowLeft');
    }
    await page.evaluate(() => {
      window.trial.normal = true;
    });
    await page.waitForTimeout(280);
    await page.screenshot({ path: join(out, label + '-street.jpg'), quality: 92 });
    await page.evaluate(() => {
      window.trial.normal = false;
    });
    await until(
      () =>
        window.trial.rows.at(-1).time > 45 ||
        (window.trial.rows.at(-1).x > 989 && Math.abs(window.trial.rows.at(-1).yaw - 0.25) > 1.21),
    );
    await save(join(out, label + '.webm'));
    const rows = await page.evaluate(() => window.trial.rows);
    const wrap = (v) => Math.atan2(Math.sin(v), Math.cos(v));
    let roll = 0,
      drive = 0,
      coasting = 0,
      pedalling = 0,
      link = 0,
      slip = 0;
    for (let i = 1; i < rows.length; i++) {
      const prev = rows[i - 1],
        r = rows[i];
      const d = Math.hypot(r.x - prev.x, r.z - prev.z);
      roll = Math.max(roll, Math.abs(wrap(r.rear - prev.rear + d / 0.343)), Math.abs(wrap(r.front - r.rear)));
      if (r.crank === prev.crank) coasting += d;
      else {
        pedalling += d;
        drive = Math.max(drive, Math.abs(wrap(r.crank - prev.crank + 1.39 * d)));
      }
      link = Math.max(
        link,
        Math.hypot(r.pedal[0] + 0.02 - 0.161 * Math.cos(r.crank), r.pedal[1] - 0.318 - 0.161 * Math.sin(r.crank)),
      );
      // A rolling ankle pivots about the pressure point above the pedal.
      // Ignore the planted leg until the toe is back on its block.
      if (Math.abs(r.shoe[2] - r.pedal[2]) < 0.0001) {
        const c = Math.cos(r.support), s = Math.sin(r.support);
        slip = Math.max(slip, Math.hypot(
          r.shoe[0] + 0.046 * c + 0.1 * s - r.pedal[0],
          r.shoe[1] + 0.046 * s - 0.1 * c - r.pedal[1],
        ));
      }
    }
    const speed = rows.slice(1).map((r, i) => Math.hypot(r.x - rows[i].x, r.z - rows[i].z) / (r.time - rows[i].time));
    const stopping = speed.slice(0, rows.indexOf(rows.find((r) => r.time >= stop.time)));
    const moving = stopping.filter((s) => s > 0.1);
    console.log('Approach speed and last moving frame', Math.max(...moving), moving.at(-1));
    assert.ok(Math.max(...moving) > 3 && moving.at(-1) < 1.4);
    const peak = (key) => Math.max(...rows.map((r) => Math.abs(r[key])));
    console.log(
      label,
      rows.length,
      'frames, wheel, crank, link, sole',
      roll,
      drive,
      link,
      slip,
      'peak steer and lean',
      peak('steer'),
      peak('bank'),
      'end',
      rows.at(-1),
    );
    assert.ok(stop.support < -0.9 && rows.at(-1).x > stop.x + 10 && stop.mounted === ride);
    const hidden = rows.filter((r) => !r.visible);
    console.log('Frames inside the camera or a passing bus', hidden.length, hidden[0]);
    assert.equal(hidden.length, 0);
    assert.ok(stop.visible && rows.at(-1).visible && peak('steer') > 0.13 && peak('bank') > 0.09);
    assert.ok(rows.some((r) => r.visible && Math.abs(r.steer) > 0.13 && Math.abs(r.bank) > 0.09));
    console.log('Pedalling and coasting distances', pedalling, coasting);
    assert.ok(pedalling > 5 && coasting > 0.5);
    assert.ok(roll < 1e-5 && drive < 1e-5 && link < 1e-5 && slip < 0.001);
    await page.close();
  }
});
