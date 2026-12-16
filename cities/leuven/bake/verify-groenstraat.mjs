import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, excelsior, ecoWash } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const press = (u, d) => frontPoint(excelsior, u, d);
const laundry = (u, d) => frontPoint(ecoWash, u, d);

await streetWalk('groenstraat', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Groenstraat · drukkerij uitgeverij excelsior n.v.')
    : () => window.scene.getObjectByName('Excelsior_Doors');
  async function threshold(door, name) {
    const p = await position();
    assert.ok(Math.hypot(p.x - door.x, p.z - door.z) < 1.16, 'reach ' + name);
    await look(name, door, -0.318);
  }
  await arrive(press(-14.265, 4.511), press(-4.913, 0), ready, process.env.SMALL === '1');
  console.log('Printer height', await page.evaluate(() => (window.scene.getObjectByName('Excelsior') ??
    window.scene.getObjectByName('Groenstraat · drukkerij uitgeverij excelsior n.v.')).position.y));
  await look('north', press(-4.913, 0), 0.182);
  await walk(press(-10.138, 4.318));
  await look('workshop', press(-4.911, 0), 0.174);
  await walk(press(-7.074, 3.271));
  await look('office', press(-6.924, 0), 0.156);
  await walk(press(-5.892, 4.628));
  await look('blade', press(-4.871, 0), 0.347);
  await walk(press(-3.171, 4.813));
  await look('doors', press(-2.275, 0), 0.111);
  await walk(press(-0.177, 5.165));
  await look('upper', press(-1.771, 0), 0.478);
  await walk(press(2.655, 4.984));
  await look('shutter', press(3.142, 0), 0.185);
  await walk(press(5.762, 4.776));
  await look('posts', press(-0.985, 0), 0.135);
  await walk(press(8.871, 4.463));
  await look('reverse', press(-2.835, 0), 0.164);
  await walk(press(6.021, 1.66));
  await look('garage', press(3.29, 0), 0.109);
  await walk(press(3.441, 1.492));
  await look('steel', press(-3.811, 0), 0.214);
  await walk(press(0.685, 1.345));
  await look('second', press(0.816, -1.552), 0.069);
  await walk(press(-1.965, 1.746));
  await look('panel', press(-1.693, 0), 0.883);
  await walk(press(-4.107, 1.738));
  await look('access', press(-4.182, -1.552), 0.042);
  if (!baseline) {
    await walk(press(excelsior.door, -0.75));
    await threshold(press(excelsior.door, -excelsior.inset), 'printer');
    await walk(press(excelsior.second, -0.75));
    await threshold(press(excelsior.second, -excelsior.inset), 'other');
    await walk(press(excelsior.door, -0.75));
    await walk(press(excelsior.door, 1.738));
  }
  await walk(press(-6.824, 1.526));
  await look('paper', press(-4.948, 0.476), 0.688);
  await walk(press(-8.772, 1.644));
  await look('along', press(-0.935, 0), 0.154);
  await walk(press(-4.086, 1.743));
  await walk(press(0.728, 1.472));
  await walk(press(4.938, 1.575));
  await walk(press(9.412, 1.792));
  await walk(press(15.623, 2.528));
  await walk(press(24.093, 3.241));
  await walk(press(35.326, 4.035));
  await walk(press(46.061, 4.876));
  if (!baseline) {
    // Both models stream here. The printer leaves the 92 m
    // retention radius as we approach the end of the walk.
    await page.waitForFunction(() => window.scene.getObjectByName('EcoWash_Door'));
    const count = await page.evaluate(() => ['Groenstraat · drukkerij uitgeverij excelsior n.v.',
      'Groenstraat · Mr Ecowash', 'Excelsior', 'Excelsior_Doors', 'Excelsior_Blade', 'EcoWash',
      'EcoWash_Door', 'EcoWash_Brasa'].map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 0, 1, 1, 1, 1, 1, 1]);
  }
  await walk(laundry(-34.071, 4.543));
  await walk(laundry(-22.171, 4.515));
  await walk(laundry(-13.462, 4.425));
  await look('approach', laundry(-2.323, 0), 0.146);
  await page.waitForFunction(() => window.scene.getObjectByName('EcoWash_Door') ??
    window.scene.getObjectByName('Groenstraat · Mr Ecowash'));
  await walk(laundry(-8.992, 4.756));
  await look('yellow', laundry(-2.414, 0), 0.219);
  await walk(laundry(-6.396, 4.421));
  await look('join', laundry(-3.512, 0), 0.195);
  await walk(laundry(-3.871, 4.784));
  await look('wash', laundry(-2.296, 0), 0.167);
  await walk(laundry(-2.149, 5.096));
  await look('laundry', laundry(0.33, 0), 0.231);
  await walk(laundry(0.047, 5.751));
  await look('signs', laundry(0.214, 0), 0.274);
  await walk(laundry(2.477, 6.228));
  await look('academy', laundry(3.217, 0), 0.204);
  await walk(laundry(4.763, 7.526));
  await look('roof', laundry(1.597, 0), 0.443);
  await walk(laundry(8.246, 7.861));
  await look('south', laundry(-0.067, 0), 0.237);
  await walk(laundry(11.183, 6.644));
  await look('corner', laundry(2.557, 0), 0.181);
  await walk(laundry(9.876, 3.179));
  await look('edge', laundry(5.441, 0), 0.14);
  await walk(laundry(6.836, 2.056));
  await look('mail', laundry(6.183, 0), 0.098);
  await walk(laundry(3.837, 1.964));
  await look('brasa', laundry(3.383, 0), 0.344);
  await walk(laundry(0.791, 1.883));
  await look('board', laundry(-2.296, 0), 0.351);
  await walk(laundry(-2.296, 1.786));
  await look('glass', laundry(-2.296, 0), 0.056);
  await walk(laundry(-5.613, 1.928));
  await look('window', laundry(-2.334, 0), 0.122);
  await walk(laundry(-7.769, 2.11));
  await look('walk', laundry(-0.887, 0), 0.167);
  await walk(laundry(-3.321, 1.981));
  const h = await page.evaluate(() => (window.scene.getObjectByName('EcoWash') ??
    window.scene.getObjectByName('Groenstraat · Mr Ecowash')).position.y);
  console.log('Laundry height', h);
  if (!baseline) {
    await walk(laundry(ecoWash.door, 0.828));
    await threshold(laundry(ecoWash.door, 0), 'threshold');
  }
  await overhead(laundry(1.81, -2.52), h + 26, -ecoWash.yaw);
});
