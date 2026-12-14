import { join } from 'node:path';
import assert from 'node:assert/strict';
import { playerViews } from './playerViews.mjs';
import { film } from './motionFilm.mjs';
import { boardingLawn } from '../../../shared/arenberg.ts';
import { basketFloor } from '../../../web/src/game/basketMotion.ts';

await playerViews('balloon-motion', async ({ enter, out }) => {
  const { x, z, yaw } = boardingLawn;
  const p = await enter([x, z, yaw].join(','));
  await p.waitForFunction(() => window.trial.scene.getObjectByName('Luchtballon')?.visible);
  const record = await film(p, { distance: 3.64, height: 1.04, rise: 1.17, fov: 36 });
  await p.evaluate((floor) => {
    const t = window.trial;
    const basket = t.scene.getObjectByName('Luchtballon');
    t.home = basket.position.clone();
    t.framesInBasket = [];
    window.film.subject = () => (t.player.visible && t.record ? t.player : null);
    t.sample = (player) => {
      if (!t.record || !player.visible) return;
      const point = (object) => basket.worldToLocal(object.getWorldPosition(player.position.clone()));
      if (point(player).length() > 2) return;
      let foot = 0,
        wrist = 0,
        clearance = Infinity;
      for (const [side, s] of [
        ['L', 1],
        ['R', -1],
      ]) {
        const shoe = point(player.getObjectByName('ikfoot' + side));
        const hand = point(player.getObjectByName('ikhand' + side));
        const elbow = point(player.getObjectByName('armlo' + side));
        foot = Math.max(foot, Math.abs(shoe.y - 0.038 - floor));
        wrist = Math.max(wrist, Math.abs(hand.y - 1.131 - floor), Math.abs(hand.z + 0.924));
        for (const a of [hand, elbow]) {
          const dx = 1.226 - 0.147 * (a.y - 0.114) - Math.abs(a.x),
            dz = 0.927 - 0.076 * (a.y - 0.114) - Math.abs(a.z);
          clearance = Math.min(clearance, Math.hypot(dx, dz) - 0.095);
        }
      }
      t.framesInBasket.push({
        height: basket.position.y - t.home.y,
        dist: Math.hypot(basket.position.x - t.home.x, basket.position.z - t.home.z),
        tilt: Math.hypot(basket.rotation.x, basket.rotation.z),
        hip: point(player.getObjectByName('pelvis')).y,
        foot,
        wrist,
        clearance,
        bag: t.pack.visible,
      });
    };
    t.record = true;
  }, basketFloor);
  await p.keyboard.press('e');
  const wait = async (test) => p.waitForFunction(test, undefined, { timeout: 65000 });
  await wait(() => window.trial.framesInBasket.at(-1)?.height > 12);
  await p.keyboard.down('Shift');
  await wait(() => window.trial.framesInBasket.at(-1)?.height < 0.0001);
  await p.keyboard.up('Shift');
  await p.waitForTimeout(740);
  const settled = await p.evaluate(() => window.trial.framesInBasket.at(-1));
  assert.ok(settled.height < 0.001 && settled.tilt < 0.001);
  await p.keyboard.press('f');
  await wait(() => window.trial.framesInBasket.at(-1)?.height > 30);
  await p.keyboard.down('ArrowLeft');
  await p.waitForTimeout(855);
  await p.keyboard.up('ArrowLeft');
  await wait(() => window.trial.framesInBasket.at(-1)?.dist > 17);
  await p.keyboard.press('f');
  await p.waitForTimeout(690);
  await record(join(out, 'flight.webm'));
  const rows = await p.evaluate(() => window.trial.framesInBasket);
  const max = (k) => Math.max(...rows.map((r) => r[k])),
    min = (k) => Math.min(...rows.map((r) => r[k]));
  const result = {
    frames: rows.length,
    foot: max('foot'),
    wrist: max('wrist'),
    rope: min('clearance'),
    tilt: max('tilt'),
    kneeTravel: max('hip') - min('hip'),
  };
  console.log(result);
  assert.ok(rows.every((r) => r.bag));
  assert.ok(result.frames > 140 && result.foot < 0.002 && result.wrist < 0.002 && result.rope > 0.25);
  assert.ok(result.tilt > 0.008 && result.tilt < 0.13 && result.kneeTravel > 0.036);
});
