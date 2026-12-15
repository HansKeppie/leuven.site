import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { engelsPoint as at, engelsLocal, viaductGrade } from '../../../shared/engelsPlein.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { tilesDir } from '../../../server/src/core/load.ts';

const floor = readStreetGround(tilesDir());
await streetWalk('engels-plein', async ({ page, arrive, walk, look, overhead, syncAim }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () => window.scene.getObjectByName('Viaduct');
  const watch = () =>
    page.evaluate(() => {
      const { e, U } = window.lb;
      const render = e.post.render;
      window.heights = [];
      window.vehicles = [];
      e.post.render = function (scene, cam, ...args) {
        const { x, y, z } = U.uTorch.value;
        window.heights.push({ x, y: y - 1.43, z, level: e.city.height(x, z), camera: cam.position.toArray() });
        for (const car of scene.children) {
          if (!car.visible || car.name !== 'driving') continue;
          const { x, y, z } = car.position;
          if (Math.hypot(x - 241, z + 977) > 100) continue;
          const wheels = car.children.slice(1).map((w) => w.position.y);
          window.vehicles.push([x, y, z, Math.max(...wheels) - Math.min(...wheels)]);
        }
        return render.call(this, scene, cam, ...args);
      };
    });
  let trafficBelow = 0,
    trafficAbove = 0;
  const compare = async () => {
    const cars = await page.evaluate(() => window.vehicles.splice(0));
    for (const [x, y, z, twist] of cars) {
      const { u, v } = engelsLocal(x, z);
      if (Math.abs(v) > 12 || Math.abs(u) > 65) continue;
      const roads = [floor(x, z), viaductGrade(u)];
      if (Math.abs(y - roads[0]) < 0.52) trafficBelow++;
      else if (Math.abs(y - roads[1]) < 0.12) trafficAbove++;
      else assert.fail('Vehicle between levels ' + JSON.stringify({ x, y, z, roads }));
      assert.ok(twist < 1.6, 'Wheel height spread ' + twist);
    }
    const samples = await page.evaluate(() => window.heights.splice(0));
    let min = Infinity,
      error = 0,
      below = 0;
    for (const {
      x,
      y,
      z,
      level,
      camera: [a, b, c],
    } of samples) {
      error = Math.max(error, Math.abs(y - level), Math.abs(y - floor(x, z)));
      const { u, v } = engelsLocal(a, c);
      if (Math.abs(v) > 12.2) continue;
      below++;
      min = Math.min(min, viaductGrade(u) - 4.1 - b);
    }
    console.log(samples.length, 'frames,', below, 'under deck, camera clearance', min, 'max height error', error);
    assert.ok(below > 12 && min > 2 && error < 0.002);
  };
  await arrive(at(22, 22), at(22, -21), ready);
  await watch();
  await look('entrance', at(22, -21), 0.2);
  await walk(at(22, 4));
  await look('portal', at(-25, 0), 0.21);
  await walk(at(22, -21));
  await compare();
  await page.keyboard.press('v');
  await page.waitForTimeout(500);
  await syncAim();
  await walk(at(22, -4));
  await look('return', at(22, 22), 0.05);
  await walk(at(22, 22));
  await compare();
  await arrive(at(-62, 4.7), at(83, 4.7), ready, true);
  await watch();
  await walk(at(-8, 4.7));
  await look('beams', at(33, 0), 0.36);
  await walk(at(83, 4.7));
  await compare();
  await look('towards-opek', at(50, 0), 0.16);
  console.log({ trafficBelow, trafficAbove });
  assert.ok(trafficBelow > 5 && trafficAbove > 5);
  await overhead(at(19, 0), 122, -0.5019);
});
