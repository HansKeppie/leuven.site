import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint } from '../../../shared/fittedFronts.ts';
import { marketSpot, officeSpot } from '../../../shared/vismarkt.ts';

const baseline = process.env.BASELINE === '1';
// Walk from the square along the odd side, across for the upper
// windows and back from the direction of the theatre.
const pt = (u, d) => frontPoint({ x: -93.39, z: -171.42, yaw: 2.569 }, u, d);
const night = pt(-6.19, -0.078),
  grocer = pt(0.07, 0),
  stairs = pt(2.072, 0),
  panel = pt(-0.054, 0),
  blade = pt(-9.864, 0.458);

await streetWalk('w229', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:03:00Z'));
  const ready = baseline
    ? () =>
        window.scene?.getObjectByName('Craenendonck · Euronight') && window.scene.getObjectByName('Craenendonck · Färm')
    : () => window.scene?.getObjectByName('Craenendonck_Night');
  async function checkCuts() {
    const cuts = [
      marketSpot(-5.96, 1.48, 0.054),
      officeSpot(7.7, 0),
      marketSpot(-56.025, 1.895, 0.315),
      marketSpot(5.44, -0.607, 0.162),
    ];
    const result = await page.evaluate(
      ({ cuts, faces }) => {
        const { uRooms, uRoomCount, uRoomSize } = window.lb.U;
        const masks = uRooms.value.slice(0, uRoomCount.value);
        const old = cuts.filter(({ x, z }) => !masks.some((a) => Math.hypot(a.x - x, a.y - z) < 0.001));
        const row = masks.filter((a, i) => {
          const b = uRoomSize.value[i];
          return faces.every(({ x, z }) => {
            const u = (x - a.x) * a.w - (z - a.y) * a.z,
              d = (x - a.x) * a.z + (z - a.y) * a.w;
            return Math.abs(u) < b.x && d < 0.44 && d > -b.w && b.y < 21 && b.z > 35.1;
          });
        });
        return { old, count: masks.length, capacity: uRooms.value.length, shared: row.length };
      },
      { cuts, faces: [pt(-13.12, -0.14), night, grocer, stairs, pt(7.9, 0.06)] },
    );
    console.log('Active wall openings', result.count, 'of', result.capacity);
    assert.deepEqual(result.old, []);
    assert.equal(result.shared, baseline ? 0 : 1);
    assert.ok(result.count < result.capacity);
  }
  if (process.env.CENTRE === '1') {
    // At this point near Mechelsestraat, number 5 loads alongside
    // three of the Layensplein fronts and the Vismarkt geometry.
    await arrive({ x: -62, z: -107 }, night, ready, process.env.SMALL === '1');
    await page.waitForFunction(() =>
      ['Moochie_Door', 'StyleTime', 'ImmoGve', 'Vismarkt'].every((name) => window.scene?.getObjectByName(name)),
    );
    await look('overlap', night, 0.088);
    await checkCuts();
    return;
  }
  await arrive(pt(-26.01, 8.099), night, ready, process.env.SMALL === '1');
  await page.waitForFunction(() => window.scene?.getObjectByName('Vismarkt'));
  await look('square', night, 0.084);
  await checkCuts();
  await walk(pt(-22.547, 4.637));
  await look('bend', night, 0.114);
  await walk(pt(-15.377, 3.985));
  await look('left', night, 0.154);
  await walk(pt(-11.791, 3.551));
  await look('letters', pt(-7.339, -0.01), 0.463);
  await look('twins', pt(-11.542, -0.08), 0.217);
  await walk(pt(-9.815, 2.139));
  await look('stock', pt(-8.448, -0.076), 0.084);
  await walk(pt(-7.969, 4.962));
  await look('night', pt(-7.273, -0.064), 0.119);
  await look('nightname', pt(-7.662, 0.017), 0.547);
  await walk(pt(-6.19, 2.39));
  await look('entry', night, 0.126);
  await look('sill', night, -0.418);
  await walk(pt(-4.123, 2.67));
  await look('join', pt(-3.351, 0.036), 0.111);
  await look('sign', grocer, 0.416);
  await walk(pt(-1.618, 2.702));
  await look('carts', pt(-2.307, -0.84), -0.014);
  if (!baseline) {
    await walk(pt(-1.616, -0.701));
    await look('ramp', pt(-1.681, -2.083), -0.241);
    await walk(pt(-1.616, 1.654));
    await look('cow', panel, -0.076);
  }
  await walk(pt(0.016, 3.486));
  await look('farm', grocer, 0.214);
  await look('farmname', grocer, 0.603);
  await walk(pt(2.069, 2.055));
  await look('market', stairs, 0.026);
  await look('steps', stairs, -0.454);
  await walk(pt(4.729, 2.891));
  await look('window', pt(5.03, 0.026), 0.216);
  await walk(pt(7.204, 2.821));
  await look('house', pt(6.985, 0.028), 0.02);
  await look('right', grocer, 0.196);
  await walk(pt(10.811, 3.162));
  await look('recede', pt(4.876, 0.31), 0.14);
  await walk(pt(12.981, 7.049));
  await look('west', pt(0.439, 0.049), 0.177);
  await walk(pt(5.254, 7.231));
  await look('pair', pt(1.63, 0), 0.223);
  await look('upper', pt(2.457, 0.028), 0.698);
  await walk(pt(-1.654, 7.366));
  await look('strip', pt(-2.413, 0.083), 0.171);
  await look('roof', pt(-2.413, 0.083), 0.757);
  await checkCuts();
  await walk(pt(-8.407, 8.02));
  await look('street', pt(-8.237, 0.023), 0.27);
  await look('x', pt(-8.195, 0.021), 0.694);
  await walk(pt(3.127, 6.771));
  await walk(pt(18.381, 6.761));
  await look('far', pt(0.241, 0.03), 0.109);
  await walk(pt(12.309, 2.606));
  await look('return', pt(3.773, 0.061), 0.113);
  await walk(pt(6.479, 1.692));
  await look('along', pt(-0.242, 0.39), 0.104);
  await walk(pt(0.816, 1.666));
  await look('edge', pt(-4.147, 0.247), 0.134);
  await walk(pt(-4.203, 1.643));
  await look('striped', night, 0.014);
  await walk(pt(-6.967, 3.771));
  await look('blade', blade, 0.567);
  await walk(pt(-12.512, 2.242));
  await look('back', pt(-6.844, 0.15), 0.19);
  await checkCuts();
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    [
      'Craenendonck · Euronight',
      'Craenendonck · Färm',
      'Craenendonck_Night',
      'Craenendonck_Farm',
      'Craenendonck_Tile',
      'Craenendonck_Arcade',
    ],
  );
  assert.deepEqual(counts, baseline ? [1, 1, 0, 0, 0, 0] : [0, 0, 1, 1, 1, 1]);
  await overhead(pt(-2.783, -2.129), 53, -2.569);
});
