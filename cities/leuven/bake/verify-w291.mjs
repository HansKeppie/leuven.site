import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const pt = (u, d) => frontPoint({ x: -1225.04, z: 316.96, yaw: 1.9059 }, u, d);
const glass = pt(0.064, 0);
const turn = pt(-3.665, 0);
const doors = pt(-3.674, -0.842);
const sign = pt(-2.39, 1.199);
const side = pt(-4.597, -16.42);

await streetWalk('w291', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T08:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Herestraat · Waypoint')
    : () => window.scene?.getObjectByName('Waypoint_Entrance');
  const small = process.env.SMALL === '1';
  if (process.env.JAMB === '1') {
    // At arm’s length the panel edge and the window are visible together.
    await arrive(pt(-7.878, 10.687), glass, ready, small);
    await look('height', pt(0.121, -0.922), 0.483);
    await walk(pt(0.131, 7.982));
    await look('front', glass, 0.112);
    await walk(pt(3.836, 7.642));
    await walk(pt(2.789, 1.658));
    await look('helmet', pt(2.792, 0), 0.068);
    await walk(pt(2.863, 0.915));
    await look('reveal', pt(3.705, 0.117), -0.159);
    await walk(pt(-3.144, 1.212));
    await walk(pt(-5.472, 1.335));
    await walk(pt(-4.699, -0.856));
    await look('handle', pt(-3.673, -1.23), -0.12);
    return;
  }
  await arrive(pt(22.313, 8.737), glass, ready, small);
  await page.waitForTimeout(720);
  await look('north', pt(4.884, 0.123), 0.171);
  await walk(pt(15.82, 8.943));
  await look('row', pt(7.325, 0.12), 0.249);
  await walk(pt(9.076, 8.616));
  await look('flag', sign, 0.109);
  await look('upper', pt(3.097, 0.986), 0.578);
  await walk(pt(4.129, 8.084));
  await look('hall', pt(2.334, 0), 0.141);
  await walk(pt(0.131, 7.982));
  await look('front', glass, 0.112);
  await walk(pt(-5.747, 10.691));
  await look('corner', pt(-0.525, -0.288), 0.226);
  await look('tower', pt(-0.525, -0.288), 0.485);
  await walk(pt(-11.215, 7.489));
  await look('south', turn, 0.184);
  await walk(pt(-12.432, 2.104));
  await look('turn', doors, 0.165);
  await walk(pt(-12.176, -2.889));
  await look('doors', pt(-3.714, -2.419), 0.147);
  await walk(pt(-11.977, -8.714));
  await look('west', doors, 0.144);
  await look('terraces', pt(-4.712, -9.141), 0.547);
  await walk(pt(-12.467, -15.71));
  await look('wing', side, 0.264);
  await walk(pt(-12.492, -21.616));
  await look('approach', pt(-4.273, -8.67), 0.222);
  await walk(pt(-6.535, -17.514));
  await look('run', pt(-4.652, -18.96), 0.079);
  await walk(pt(-6.374, -11.171));
  await look('display', side, 0.013);
  await walk(pt(-6.242, -6.727));
  await look('side', pt(-3.719, -2.533), 0.085);
  await walk(pt(-6.863, -2.668));
  await look('entrance', doors, 0.039);
  await walk(pt(-5.519, 2.733));
  await look('jamb', turn, 0.111);
  await walk(pt(-2.629, 3.257));
  await look('runner', pt(-2.668, 0), 0.056);
  await look('name', sign, 0.681);
  await walk({ x: -1221.26, z: 315.64 });
  await look('pin', glass, 0.088);
  await walk(pt(2.259, 3.582));
  await look('bicycle', pt(2.693, 0), 0.038);
  await walk(pt(6.926, 3.49));
  await look('return', glass, 0.185);
  if (!baseline) {
    await walk(pt(5.522, 2.933));
    await walk(pt(3.514, 1.219));
    await walk(pt(-2.943, 1.253));
    await walk(pt(-5.469, 1.258));
    await walk(pt(-4.699, -0.856));
    await look('handle', pt(-3.673, -1.23), -0.12);
    await walk(pt(-5.213, -3.216));
    await walk(pt(-5.641, -5.381));
    await walk(pt(-5.998, -19.593));
    await walk(pt(-6.032, -24.242));
    await look('passage', pt(-4.932, -23.641), 0.013);
    await walk(pt(-6.16, -28.227));
    await look('walk', side, 0.102);
    // Return along the footway. The bus stops in the near lane.
    await walk(pt(-8.66, -27.717));
    await look('join', pt(-4.956, -25.695), 0.323);
    await walk(pt(-6.328, -26.112));
    await walk(pt(-6.322, -19.445));
    await look('shop', side, 0.208);
    await walk(pt(-5.71, -3.203));
    await walk(pt(-5.528, 2.638));
    await walk(pt(-7.878, 10.687));
    await look('height', pt(0.121, -0.922), 0.483);
    await walk(pt(3.836, 7.642));
    await walk(pt(2.789, 1.658));
    await look('helmet', pt(2.792, 0), 0.068);
  }
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    ['Herestraat · Waypoint', 'Waypoint_Entrance', 'Waypoint_Letters', 'Waypoint_Athletes'],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0] : [0, 1, 1, 1]);
  await overhead(pt(5.65, -8.986), 77.081, -1.9059);
});
