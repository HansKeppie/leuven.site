import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
// Walk down from Muntstraat along the terrace and back from the
// direction of Hogeschoolplein. Enter through the open folding doors.
const pt = (u, d) => frontPoint({ x: 142.43, z: 195.93, yaw: -1.933 }, u, d);
const gastropub = pt(-0.02, 0.041),
  masala = pt(5.051, 0),
  blade = pt(5.06, 0.522),
  door = pt(6.671, -0.13);

await streetWalk('w222', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:03:00Z'));
  const ready = baseline
    ? () =>
        window.scene?.getObjectByName("'s Meiersstraat · Ongefilterd") &&
        window.scene.getObjectByName("'s Meiersstraat · Masalatop")
    : () => window.scene?.getObjectByName('Meiers_Name');
  await arrive(pt(-9.958, 3.737), gastropub, ready, process.env.SMALL === '1');
  await look('lane', gastropub, 0.146);
  await walk(pt(-6.486, 2.788));
  await look('corner', gastropub, 0.081);
  await walk(pt(-4.416, 3.918));
  await look('north', gastropub, 0.115);
  await look('sign', blade, 0.402);
  await walk(pt(-2.519, 2.039));
  await look('first', gastropub, 0.111);
  await walk(pt(-1.377, 3.936));
  await look('seating', pt(-1.066, -1), -0.123);
  await walk(pt(0.048, 3.92));
  await look('front', gastropub, 0.112);
  await look('upper', gastropub, 0.851);
  await walk(pt(0.429, 1.725));
  await look('welcome', pt(0.38, -1.103), -0.049);
  await look('fold', pt(1.726, -0.222), -0.222);
  await walk(pt(1.963, 2.241));
  await look('post', pt(2.4, 0.077), 0.313);
  await look('box', pt(2.94, 1.001), -0.548);
  await walk(pt(2.592, 3.963));
  await look('join', pt(2.381, 0.009), 0.658);
  await look('terrace', masala, 0.037);
  await walk(pt(3.876, 2.433));
  await look('glass', pt(3.932, -0.068), 0.028);
  await look('tables', pt(4.858, 0.971), -0.576);
  await walk(pt(5.03, 3.934));
  await look('masala', masala, 0.111);
  await look('rail', masala, 0.772);
  await walk(pt(5.681, 2.259));
  await look('menu', pt(5.53, 0.127), -0.087);
  await walk(pt(6.83, 1.662));
  await look('door', door, -0.098);
  await look('step', door, -0.643);
  await walk(pt(8.271, 3.768));
  await look('last', pt(7.514, 0.02), 0.354);
  await look('pair', pt(3.068, 0.021), 0.139);
  await walk(pt(11.781, 2.824));
  await look('square', pt(16.841, 1.101), 0.113);
  await walk(pt(16.544, 2.671));
  await look('south', masala, 0.134);
  await walk(pt(12.535, 3.436));
  await look('return', masala, 0.114);
  await look('blade', blade, 0.373);
  await walk(pt(9.444, 2.256));
  await look('end', door, 0.034);
  await walk(pt(6.31, 2.132));
  await look('edge', pt(-2.279, 0.207), 0.054);
  await walk(pt(4.667, 3.464));
  await look('second', gastropub, 0.137);
  await walk(pt(2.731, 2.017));
  await look('stool', pt(1.916, 0.643), -0.358);
  await walk(pt(0.522, 2.046));
  await look('bar', pt(1.069, -2.131), 0.029);
  if (!baseline) {
    await walk(pt(0.504, -0.688));
    await look('bench', pt(-1.558, -2.771), -0.183);
    await walk(pt(0.409, -2.978));
    await look('counter', pt(1.801, -4.755), -0.024);
    await look('reverse', pt(-0.326, 0.748), -0.081);
    await walk(pt(0.503, 2.074));
    const masks = await page.evaluate(
      (faces) => {
        const { uRooms, uRoomCount, uRoomSize } = window.lb.U;
        const rows = uRooms.value.slice(0, uRoomCount.value).filter((frame, i) =>
          faces.every(({ x, z }) => {
            const u = (x - frame.x) * frame.w - (z - frame.y) * frame.z,
              d = (x - frame.x) * frame.z + (z - frame.y) * frame.w;
            const size = uRoomSize.value[i];
            return Math.abs(u) < size.x && d < 0.44 && d > -size.w && size.y < 31.4 && size.z > 43.6;
          }),
        );
        return { row: rows.length, count: uRoomCount.value, capacity: uRooms.value.length };
      },
      [pt(-2.36, 0), pt(7.613, -0.06)],
    );
    console.log('Room masks', masks);
    assert.equal(masks.row, 1, 'One mask should cover both houses');
  }
  await walk(pt(-2.949, 2.056));
  await look('back', pt(-5.177, 0.431), 0.038);
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    [
      "'s Meiersstraat · Ongefilterd",
      "'s Meiersstraat · Masalatop",
      'Meiers_Name',
      'Meiers_Blade',
      'Meiers_Entry',
      'Meiers_Dining',
      'Meiers_Upper',
    ],
  );
  assert.deepEqual(counts, baseline ? [1, 1, 0, 0, 0, 0, 0] : [0, 0, 1, 1, 1, 1, 1]);
  await overhead(pt(2.32, -2.241), 55, 1.933);
});
