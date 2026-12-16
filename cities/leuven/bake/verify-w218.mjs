import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
// Walk past number 74 to the junction, look into the recess,
// continue past the white shutter and return from number 68.
const pt = (u, d) => frontPoint({ x: 271.9125, z: 479.5495, yaw: 0.6287 }, u, d);
const glass = pt(0, 0),
  door = pt(-0.892, 0.006),
  menu = pt(-1.819, 0.908),
  shutter = pt(3.627, 1.732),
  neighbour = pt(-3.047, 1.374);
await streetWalk('w218', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:03:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Vlamingenstraat · Loempialand')
    : () => window.scene?.getObjectByName('Loempia_Name');
  await arrive(pt(-15.775, 3.717), glass, ready, process.env.SMALL === '1');
  await look('west', glass, 0.179);
  await walk(pt(-9.037, 4.319));
  await look('tree', neighbour, 0.158);
  await walk(pt(-6.144, 5.208));
  await look('row', glass, 0.151);
  await look('left', neighbour, 0.318);
  await walk(pt(-4.617, 3.768));
  await look('house', pt(-4.666, 1.242), 0.049);
  await look('plate', neighbour, 0.637);
  await walk(pt(-3.725, 5.568));
  await look('approach', glass, 0.221);
  await look('join', glass, 0.742);
  await walk(pt(-1.763, 4.41));
  await look('angle', glass, 0.088);
  await walk(pt(-0.271, 5.781));
  await look('front', glass, 0.131);
  await look('flats', glass, 0.732);
  await look('roof', glass, 1.061);
  await walk(pt(0.014, 3.325));
  await look('name', glass, 0.255);
  await look('lights', glass, 0.419);
  await walk(pt(-0.375, 2.218));
  await look('entry', door, -0.073);
  await look('menu', menu, -0.395);
  await walk(pt(-0.163, 1.503));
  await look('pull', door, -0.31);
  await look('sticker', glass, -0.112);
  await look('step', door, -0.838);
  await walk(pt(0.663, 1.676));
  await look('bolt', pt(1.472, 0.121), -0.162);
  await look('ramp', pt(0.964, 0.569), -0.914);
  await walk(pt(1.126, 3.396));
  await look('second', glass, 0.081);
  await look('side', pt(1.694, 1.041), 0.225);
  await walk(pt(2.791, 4.911));
  await look('east', glass, 0.084);
  await look('bar', pt(0.119, 0.041), 0.721);
  await walk(pt(4.127, 3.641));
  await look('blind', shutter, 0.113);
  await walk(pt(5.632, 5.816));
  await look('rise', pt(4.315, 0.096), 0.681);
  await walk(pt(7.701, 4.749));
  await look('red', pt(6.182, 1.496), 0.049);
  await walk(pt(12.775, 4.435));
  await look('return', glass, 0.166);
  await walk(pt(9.747, 6.115));
  await look('dormer', glass, 0.53);
  await walk(pt(5.384, 6.857));
  await look('post', pt(1.751, 1.914), 0.259);
  await walk(pt(1.364, 6.623));
  await look('pair', glass, 0.308);
  await walk(pt(-1.416, 5.631));
  await look('both', glass, 0.21);
  await walk(pt(-3.926, 6.873));
  await look('high', glass, 0.57);
  await walk(pt(-1.342, 3.252));
  await look('under', glass, 0.659);
  if (!baseline) {
    await walk(pt(-0.902, 0.775));
    await look('ring', pt(-0.512, 0.032), -0.447);
    await look('paper', pt(0.17, 0.089), -0.083);
    await walk(pt(0.534, 0.899));
    await look('inside', door, -0.077);
    await walk(pt(0.214, 3.036));
    const masks = await page.evaluate(
      (points) => {
        const { uRooms, uRoomCount, uRoomSize } = window.lb.U;
        const row = uRooms.value.slice(0, uRoomCount.value).filter((frame, i) =>
          points.every(({ x, z }) => {
            const u = (x - frame.x) * frame.w - (z - frame.y) * frame.z,
              d = (x - frame.x) * frame.z + (z - frame.y) * frame.w;
            const size = uRoomSize.value[i];
            return Math.abs(u) < size.x && d < 0.44 && d > -size.w && size.y < 38.72 && size.z > 51.25;
          }),
        );
        return { row: row.length, count: uRoomCount.value, capacity: uRooms.value.length };
      },
      [pt(-6.225, 1.183), pt(7.052, 1.907), pt(0.05, -0.601)],
    );
    console.log('Room masks', masks);
    assert.equal(masks.row, 1, 'One opening should span the recess and both flanks');
  }
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    [
      'Vlamingenstraat · Loempialand',
      'Loempia_Name',
      'Loempia_Entry',
      'Loempia_Menu',
      'Loempia_Balconies',
      'Loempia_Upper',
    ],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0, 0, 0] : [0, 1, 1, 1, 1, 1]);
  await overhead(pt(0.338, -1.993), 64, -0.6287);
});
