import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { werf } from '../../../shared/fittedFronts.ts';
import { deWerf } from '../../../shared/werf.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

const at = deWerf.point;
const before = process.env.BASELINE === '1';
await verifyWalkIn({
  name: 'De Werf',
  site: werf,
  room: deWerf,
  mesh: 'Werf_Room',
  explore: 'knabbel',
  enter: 'Enter De Werf (E)',
  exit: 'Back to Hogeschoolplein (E)',
  old: { x: 98.79, z: 224.39, yaw: -0.6595 },
  lookAt: at(1.31, -6.27),
  async tour({ page, walk, aim, shot, inside }) {
    await page.evaluate((site) => {
      const { post } = window.lb.e,
        draw = post.render;
      const actor = window.scene.getObjectByName('Local player');
      const door = window.scene.getObjectByName('Werf_Door');
      const vertex = actor.position.clone();
      const depth = (p) => Math.sin(site.yaw) * (p.x - site.x) + Math.cos(site.yaw) * (p.z - site.z);
      function shoeGap() {
        const shoes = actor.getObjectByName('CanvasCourtShoes');
        if (!actor.visible || !shoes) return;
        const base = door.matrixWorld.elements[13];
        let gap = Infinity;
        for (let i = 0; i < shoes.geometry.attributes.position.count; i++) {
          shoes.getVertexPosition(i, vertex).applyMatrix4(shoes.matrixWorld);
          const d = depth(vertex);
          if (d > 0.11 && d < 1.106)
            gap = Math.min(gap, vertex.y - base - (d < 0.456 ? 0.53 : d < 0.781 ? 0.364 : 0.198));
        }
        if (isFinite(gap)) return gap;
      }
      post.render = function (scene, cam, ...args) {
        const result = draw.call(this, scene, cam, ...args);
        if (window.steps) {
          const { x, z } = window.lb.U.uTorch.value;
          window.steps.push({
            t: performance.now(),
            x,
            z,
            eye: cam.position.toArray(),
            body: actor.visible,
            shoe: depth({ x, z }) < 1.26 ? shoeGap() : undefined,
          });
        }
        return result;
      };
    }, werf);
    for (const mode of ['first', 'third']) {
      if (mode === 'third') await page.keyboard.press('v');
      await aim(werf, 0);
      await page.waitForTimeout(1200);
      await page.evaluate(() => (window.steps = []));
      await walk(at(0, 0.4));
      await page.waitForTimeout(700);
      await shot(mode + '-halt');
      await walk(at(0, -2.31));
      assert.ok(await inside());
      await page.waitForTimeout(660);
      await walk(deWerf.approach);
      assert.ok(!(await inside()));
      const rows = await page.evaluate(() => {
        const data = window.steps;
        window.steps = null;
        return data;
      });
      const samples = rows.map(({ t, x, z, eye, body, shoe }) => ({ t, d: deWerf.local({ x, z }).d, eye, body, shoe }));
      await writeFile((process.argv[3] ?? '/tmp') + '/' + mode + '.json', JSON.stringify(samples));
      const delta = samples.slice(1).map(({ eye }, i) => eye.map((v, k) => v - samples[i].eye[k]));
      const shift = Math.max(...delta.map((change) => Math.hypot(...change)));
      const height = Math.max(...delta.map(([, y]) => Math.abs(y)));
      const travel = samples.filter(({ d }) => d > 0.42 && d < 1.3);
      console.log(mode, 'max change in height and position', height, shift, 'frames on steps', travel.length);
      if (mode === 'third') {
        const steps = travel.filter((f) => f.shoe !== undefined);
        if (!before) {
          assert.ok(steps.some((f) => Math.abs(f.shoe) < 0.01));
          assert.ok(steps.every((f) => f.shoe > -0.003));
        }
        console.log(
          'Foot contact',
          steps.length,
          Math.min(...steps.map((f) => f.shoe)),
          steps.filter((f) => Math.abs(f.shoe) < 0.01).length,
        );
      }
      if (!before) {
        assert.ok(travel.length >= 20);
        assert.ok(shift < 0.7);
        assert.ok(height < 0.1);
      }
    }
    await page.keyboard.press('v');
  },
});
