import { playerViews } from './playerViews.mjs';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';

await playerViews('cycle-portraits', async ({ enter, out }) => {
  // Use the ordinary station drop. Hold the simulation between angles
  // and clip foreground traffic only in these comparison photographs.
  const page = await enter('974,-141.75,-1.318');
  await page.waitForFunction(() => window.trial.scene.getObjectByName('cycling'));
  await page.keyboard.press('c');
  await page.waitForFunction(() => window.trial.scene.getObjectByName('Leuven · city bike')?.getObjectByName('Kruk'));
  await page.waitForTimeout(600);
  const bikes = await page.evaluate(() => {
    const { scene } = window.trial;
    const e = window.lb.e, post = e.post, render = post.render;
    e.manual = true;
    window.clock = performance.now();
    const riders = scene.children.filter((c) => c.name === 'cycling');
    const approach = riders.find((c) => c.userData.trafficId === 'cycling:3700:1');
    post.render = function (scene, camera, ...args) {
      if (!window.portrait) return;
      const { who, angle } = window.portrait;
      const player = who === 'player';
      const rider = player ? window.trial.player : scene.getObjectById(who);
      const side = player ? angle : angle + Math.PI / 2;
      const p = (x, y, z) => rider.localToWorld(camera.position.clone().set(x, y, z));
      const cam = camera.clone();
      cam.position.copy(p(Math.sin(side) * 3.2, 1.21, Math.cos(side) * 3.2));
      cam.lookAt(p(0, player ? 0.991 : 0.95, 0));
      cam.fov = 38;
      cam.near = 2.22;
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld(true);
      const result = render.call(this, scene, cam, ...args);
      window.portrait.shot = e.canvas.toDataURL('image/jpeg', 0.97);
      return result;
    };
    for (let i = 0; approach?.position.x < 961.7 && i < 720; i++) e.frame(1 / 60, window.clock += 1000 / 60);
    return { selected: approach?.id, riders: riders.map((c) =>
      [c.id, c.children[0].name, c.position.toArray()]) };
  });
  assert.ok(bikes.selected);
  const styles = new Map([...bikes.riders].reverse().map(([id, name]) => [name, id]));
  assert.equal(styles.size, 4);
  console.log(bikes.riders.find(([id]) => id === bikes.selected), 'station');
  for (const [label, who] of [['lane', bikes.selected], ['player', 'player'], ...styles]) {
    for (const [i, side] of ['front', 'left', 'back', 'right'].entries()) {
      const shot = await page.evaluate(({ who, angle }) => {
        window.portrait = { who, angle };
        window.lb.e.frame(0.001, window.clock += 1);
        return window.portrait.shot;
      }, { who, angle: i * Math.PI / 2 });
      await writeFile(join(out, label + '-' + side + '.jpg'), Buffer.from(shot.split(',')[1], 'base64'));
    }
  }
});
