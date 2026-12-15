import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { pilot } from './boatControls.mjs';
import { quay } from '../../../shared/vaartkom.ts';
import { Marina, berths } from '../../../web/src/game/marina.ts';

const list = process.argv[4]?.split(',').map(Number) ?? [9, 7, 8, 17, 20, 19];
await streetWalk('marina', async ({ page, arrive, walk, shot, overhead }) => {
  const fleet = new Marina();
  for (const id of list) {
    const ship = fleet.fleet[id];
    const { name, step, berth, style } = ship;
    const small = berth.d > 10;
    const label = name.toLowerCase();
    const k = fleet.groups.findIndex((group) => group.includes(ship));
    const i = fleet.groups[k].indexOf(ship);
    const j = fleet.groups.flat().indexOf(ship);
    const aim = quay(berth.u, berth.d);
    const along = small ? -1 : 1;
    const start = { x: step.x, z: step.z - 1.6 * along };
    await arrive(start, aim, () => window.scene.getObjectByName('Stuurwielen'), small);
    await walk(step);
    await page.keyboard.press('v');
    await page.keyboard.press('h');
    await page.waitForSelector('button:text("Board ' + name + '")', { timeout: 3500 });
    await shot(label + '-shore');
    await page.evaluate(
      ({ k, i, j }) => {
        const hull = window.scene.getObjectByName('Jacht' + k),
          helms = window.scene.getObjectByName('Stuurwielen');
        const shore = window.scene.getObjectByName('Vaartkom');
        const player = window.scene.getObjectByName('Local player');
        const m = hull.matrix.clone(),
          v = hull.position.clone();
        window.readHull = () => {
          if (window.scene.getObjectByName('Jacht' + k) !== hull || !hull.visible) throw Error('Hull swap');
          hull.getMatrixAt(i, m);
          const u = m.elements[12],
            d = m.elements[14],
            heading = Math.atan2(-m.elements[10], -m.elements[8]);
          const seat = player
            .getWorldPosition(v)
            .applyMatrix4(m.clone().premultiply(shore.matrixWorld).invert())
            .toArray();
          helms.getMatrixAt(j, m);
          m.premultiply(shore.matrixWorld).invert();
          const grip = ['L', 'R'].flatMap((s) =>
            player
              .getObjectByName('ikhand' + s)
              .getWorldPosition(v)
              .applyMatrix4(m)
              .toArray(),
          );
          const wake = window.scene.getObjectByName('Hekgolf');
          return { u, d, heading, seat, grip, wake: wake.visible };
        };
      },
      { k, i, j },
    );
    const { tick, sail, press, finish } = await pilot(page, shot, () => window.readHull());
    await page.keyboard.press('e');
    await tick(64, label + '-ramp');
    await tick(55, label + '-steps');
    await tick(99, label + '-cast-off');
    const station = await tick(122, label + '-helm');
    console.log(name, station.u, station.d, station.seat);
    assert.ok(Math.abs(station.u - ship.approach.u) < 0.001);
    const seated = (p) => assert.ok(style.seat.toArray().every((n, idx) => Math.abs(n - p.seat[idx]) < 0.001));
    seated(station);
    await page.keyboard.press('v');
    await tick(2, label + '-wheel');
    await page.keyboard.press('v');
    await press('w');
    await tick(37);
    await press('wd');
    const turn = await tick(14, label + '-turn');
    await press();
    seated(turn);
    assert.ok(turn.wake);
    assert.ok(Math.sin(turn.heading - station.heading) > 0.11);
    assert.ok(station.grip.every((n, idx) => Math.abs(n - turn.grip[idx]) < 0.002));
    if (id === 9) {
      const spare = berths.at(-1);
      const dock = await sail(spare.approach.u, spare.approach.d, 1.9, true);
      console.log('Free berth', dock.u, dock.d);
      await tick(1, 'approach');
      await page.keyboard.press('e');
      await tick(230, 'return');
      const parked = await tick(225, 'moored');
      assert.ok(Math.hypot(parked.u - spare.berth.u, parked.d - spare.berth.d) < 0.001);
      await page.waitForSelector('button:text("Board ' + name + '")', { timeout: 1500 });
      await page.keyboard.press('e');
      const back = await tick(340, 'reboarded');
      assert.ok(Math.abs(back.d - spare.approach.d) < 0.01);
      seated(back);
    }
    await finish();
    if (id === list.at(-1)) {
      await page.keyboard.press('h');
      await overhead(aim, 58);
    }
  }
});
