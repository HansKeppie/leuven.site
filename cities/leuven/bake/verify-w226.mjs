import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
// Start at Maria-Theresiastraat, look round the corner, then return
// to the same crossing along the narrow pavement beside the glass.
const pt = (u, d) => frontPoint({ x: 646.53, z: 381.56, yaw: -0.7067 }, u, d);
const glass = pt(-8.715, -0.191),
  door = pt(-6.531, -0.201),
  shop = pt(-8.144, 0),
  bakery = pt(-13.21, 0);

await streetWalk('w226', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:03:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Blijde-Inkomststraat · Medina Leuven')
    : () => window.scene?.getObjectByName('Medina_Name');
  await arrive(pt(-20.37, -7.411), bakery, ready, process.env.SMALL === '1');
  await look('lane', bakery, 0.119);
  await walk(pt(-19.1, 2.669));
  await look('corner', bakery, 0.146);
  await look('join', pt(-14.733, -0.969), 0.655);
  await walk(pt(-15.657, 3.376));
  await look('bakery', bakery, 0.066);
  await look('approach', glass, 0.059);
  await walk(pt(-13.88, 3.249));
  await look('west', shop, 0.072);
  await walk(pt(-11.428, 2.242));
  await look('pipe', pt(-11.244, 0), 0.381);
  await look('left', glass, 0.016);
  await walk(pt(-9.633, 3.387));
  await look('display', shop, -0.039);
  await look('upper', shop, 0.79);
  await walk(pt(-8.882, 1.357));
  await look('light', glass, -0.216);
  await look('tea', pt(-9.88, -0.239), -0.502);
  await walk(pt(-8.161, 2.839));
  await look('shop', shop, -0.016);
  await walk(pt(-7.627, 1.349));
  await look('plate', pt(-7.152, -0.17), -0.197);
  await walk(pt(-6.536, 2.037));
  await look('entry', door, -0.097);
  await look('step', door, -0.587);
  await walk(pt(-5.777, 1.479));
  await look('star', door, -0.586);
  await walk(pt(-4.812, 3.385));
  await look('right', shop, 0.025);
  await look('post', door, -0.066);
  await walk(pt(-3.166, 1.617));
  await look('frost', glass, 0.033);
  await walk(pt(0.316, 3.419));
  await look('east', door, 0.057);
  await walk(pt(7.583, 3.837));
  await look('row', glass, 0.099);
  await walk(pt(16.74, 4.355));
  await look('end', pt(22.632, 0), 0.122);
  await walk(pt(19.664, 5.57));
  await look('return', pt(-7.55, 0.02), 0.091);
  await walk(pt(11.013, 8.314));
  await look('run', pt(0.07, 0.01), 0.255);
  await walk(pt(1.957, 9.116));
  await look('panels', pt(-5.421, 0), 0.432);
  await walk(pt(-8.167, 9.528));
  await look('front', shop, 0.199);
  await look('roof', shop, 0.625);
  await walk(pt(-15.414, 8.714));
  await look('south', shop, 0.239);
  await walk(pt(-7.915, 5.997));
  await look('pair', shop, 0.233);
  await walk(pt(-2.772, 1.433));
  await look('pavement', door, -0.058);
  await walk(pt(-8.923, 1.258));
  await look('mosaic', door, 0.065);
  await walk(pt(-12.81, 1.295));
  await look('grates', glass, -0.113);
  await walk(pt(-17.413, 4.116));
  await look('turn', shop, 0.113);
  if (!baseline) {
    await walk(pt(-16.644, 0.964));
    await walk(pt(-16.586, -1.244));
    await look('bread', pt(-15.53, -2.175), -0.164);
    await walk(pt(-16.599, -6.097));
    await look('side', pt(-15.514, -1.238), 0.097);
    const count = await page.evaluate(
      ({ x, z }) => {
        const { uRooms, uRoomCount, uRoomSize } = window.lb.U;
        const masks = uRooms.value.slice(0, uRoomCount.value);
        return masks.filter((frame, i) => {
          const u = (x - frame.x) * frame.w - (z - frame.y) * frame.z;
          const d = (x - frame.x) * frame.z + (z - frame.y) * frame.w;
          const size = uRoomSize.value[i];
          return Math.abs(u) < size.x && d < 0.44 && d > -size.w && size.z > 59.625;
        }).length;
      },
      pt(-3.48, 0.01),
    );
    assert.equal(count, 1, 'Expected one opening through the old ridge above the corner');
  }
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    [
      'Blijde-Inkomststraat · Medina Leuven',
      'Medina_Name',
      'Medina_Tiles',
      'Medina_Entry',
      'Medina_Dining',
      'Medina_Upper',
    ],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0, 0, 0] : [0, 1, 1, 1, 1, 1]);
  await overhead(pt(-0.494, -3.123), 73, 0.7067);
});
