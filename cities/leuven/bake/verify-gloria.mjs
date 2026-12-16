import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, gloria } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const at = (u, d) => frontPoint(gloria, u, d);
const entry = at(gloria.door, 0);

await streetWalk('gloria', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Arnould Nobelstraat · Gloria')
    : () => window.scene.getObjectByName('Gloria_Door');
  // Repeat the southwest sightlines from that end when a van screens 56.
  if (process.env.REVERSE === '1') {
    await arrive(at(9.699, 5.567), entry, ready, process.env.SMALL === '1');
    await look('reverse', at(-0.174, 0), 0.228);
    await walk(at(5.203, 5.516));
    await look('excelsis', at(5.115, 0), 0.101);
    return;
  }
  await arrive(at(-24.608, 5.436), entry, ready, process.env.SMALL === '1');
  const h = await page.evaluate(() => (window.scene.getObjectByName('Gloria') ??
    window.scene.getObjectByName('Arnould Nobelstraat · Gloria')).position.y);
  console.log('Ground level', h);
  await look('north', at(-16.893, 0), 0.165);
  await walk(at(-17.011, 5.589));
  await look('duvel', at(-16.04, 0), 0.13);
  await walk(at(-12.28, 5.403));
  await look('board', entry, 0.066);
  await walk(at(-9.42, 5.382));
  await look('approach', at(-1.28, 0), 0.261);
  await walk(at(-6.471, 5.532));
  await look('stars', at(-6.34, 0), 0.153);
  await walk(at(-3.917, 5.61));
  await look('column', at(-1.518, -0.5), 0.079);
  await walk(at(0.445, 5.497));
  await look('centre', at(0.39, 0), 0.314);
  await walk(at(5.203, 5.516));
  await look('excelsis', at(5.115, 0), 0.101);
  await walk(at(9.699, 5.567));
  await look('reverse', at(-0.174, 0), 0.228);
  await walk(at(14.368, 5.477));
  await look('omer', at(12.68, 0), 0.124);
  await walk(at(18.95, 5.458));
  await look('south', at(10.726, 0), 0.092);
  await walk(at(20.275, 2.025));
  await look('return', at(16.342, -2.265), 0.103);
  await walk(at(16.071, 1.971));
  await look('blade', at(15.815, -0.1), 0.342);
  await walk(at(11.004, 1.994));
  await look('mural', at(10.835, 0), -0.179);
  await walk(at(6.36, 1.924));
  await look('gold', at(6.389, 0), 0.109);
  await walk(at(3.58, 1.955));
  await look('hall', at(3.616, -0.475), -0.054);
  if (!baseline) {
    await walk(at(gloria.hall, -1.127));
    await look('hallstep', at(gloria.hall, -gloria.inset), -0.428);
    await walk(at(3.58, 1.955));
  }
  await walk(at(1.227, 1.915));
  await look('menu', at(0.036, -0.46), -0.316);
  await walk(at(-1.126, 1.977));
  await look('round', at(-2.87, 0.32), 0.405);
  await walk(at(-3.537, 1.985));
  await look('collage', at(-4.732, -0.4), -0.27);
  await walk(at(-6.536, 2.046));
  await look('stella', at(-7.738, -0.35), -0.051);
  await walk(at(-9.738, 2.001));
  await look('door', entry, -0.086);
  await walk(at(-12.117, 2.005));
  await look('gloria', at(-11.82, 0), 0.125);
  await walk(at(-16.744, 1.923));
  await look('frost', at(-16.91, -0.15), -0.19);
  await walk(at(-20.791, 1.958));
  await walk(at(-22.417, 1.87));
  await look('side', at(-19.819, -2.174), 0.112);
  await walk(at(-19.198, 1.929));
  await walk(at(-14.024, 2.134));
  await look('paving', at(-8.641, 0.35), -0.22);
  await walk(at(-11.771, 2.21));
  await look('upper', at(-9.669, 0.5), 0.98);
  await walk(at(-9.781, 2.087));
  if (!baseline) {
    await walk(at(gloria.door, 0.845));
    await look('threshold', at(gloria.door, -gloria.inset), -0.276);
    await walk(at(gloria.door, -1.163));
    const p = await position();
    const glass = at(gloria.door, -gloria.inset);
    assert.ok(Math.hypot(p.x - glass.x, p.z - glass.z) < 1.1, 'reach 50 behind the board');
    await look('number', glass, -0.326);
    const count = await page.evaluate(() => ['Arnould Nobelstraat · Gloria', 'Gloria', 'Gloria_Door',
      'Gloria_Hall', 'Gloria_Blade'].map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 1, 1, 1, 1]);
  }
  await overhead(at(-2.148, -5.91), h + 40, -gloria.yaw);
});
