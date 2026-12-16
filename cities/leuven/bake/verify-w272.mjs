import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { brouwers, frontPoint } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(brouwers, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
await streetWalk('w272', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Brouwersstraat · Body Centrum Leuven')
    : () => window.scene?.getObjectByName('Brouwers_Letters');
  await arrive(front(-21.464, 2.137), front(-2.024, -0.247), ready, small);
  await look('east', front(-5.238, 0.156), 0.101);
  await walk(front(-16.813, 2.179));
  await look('stone', front(-10.114, 0.012), 0.093);
  await walk(front(-14.297, 1.887));
  await look('portal', front(-10.721, 0.094), 0.228);
  await walk(front(-11.096, 2.142));
  await look('gate', front(-10.594, 0.04), -0.086);
  await look('lintel', front(-10.581, 0.047), 0.716);
  await walk(front(-8.888, 1.886));
  await look('jamb', front(-9.221, 0.094), -0.236);
  if (!baseline) {
    await walk(front(-9.752, 0.946));
    await look('call', front(-8.545, 0.073), -0.077);
    await walk(front(-9.807, -0.865));
    await look('bikes', front(-10.396, -3.251), -0.344);
    await walk(front(-9.961, -1.705));
    await look('panels', front(-10.886, -0.243), 0.112);
    await walk(front(-9.765, 1.895));
    await walk(front(-7.496, 1.26));
    await look('post', front(-7.493, 0.122), -0.396);
  }
  await walk(front(-6.832, 2.125));
  await look('glass', front(-6.999, 0.053), 0.117);
  await look('sills', front(-2.106, -0.053), -0.141);
  await walk(front(-3.693, 1.941));
  await look('transom', front(-4.748, 0.026), 0.572);
  await walk(front(-0.641, 1.933));
  await look('right', front(-7.317, 0.044), 0.143);
  await look('meeting', front(0.691, -0.055), 0.073);
  await walk(front(1.882, 1.766));
  await look('base', front(2.136, -0.078), -0.211);
  await walk(front(5.713, 1.981));
  await look('frame', front(4.305, -0.114), 0.125);
  await walk(front(8.674, 2.073));
  await look('next', front(12.991, -0.261), 0.073);
  await walk(front(12.512, 1.896));
  await look('second', front(12.851, -0.254), 0.093);
  await look('above', front(12.822, -0.241), 0.711);
  await walk(front(16.913, 1.926));
  await look('west', front(4.861, -0.101), 0.101);
  await walk(front(17.602, 6.283));
  await look('bays', front(9.348, -0.134), 0.307);
  await walk(front(12.075, 10.384));
  await look('upper', front(9.042, -0.176), 0.516);
  await walk(front(8.373, 11.087));
  await look('white', front(7.85, -0.146), 0.272);
  await walk(front(4.215, 8.326));
  await look('join', front(0.732, -0.05), 0.214);
  await walk(front(0.462, 10.772));
  await look('roofline', front(0.528, -0.05), 0.556);
  await walk(front(-2.415, 11.131));
  await look('return', front(-6.671, 0.037), 0.295);
  await walk(front(-5.892, 10.604));
  await look('house', front(-5.784, 0.03), 0.278);
  await look('hip', front(-6.054, -0.1), 0.658);
  await walk(front(-6.112, 6.421));
  await look('ground', front(-4.327, 0.002), 0.041);
  await walk(front(-10.212, 5.493));
  await look('carriage', front(-10.452, 0.079), 0.045);
  await walk(front(-12.356, 9.241));
  await look('lights', front(-9.223, 0.041), 0.367);
  await walk(front(-16.762, 10.968));
  await look('pair', front(-2.871, -0.085), 0.215);
  if (!baseline) {
    for (const n of ['Brouwers_Brick', 'Brouwers_Gates', 'Brouwers_Rails', 'Brouwers_Tile'])
      assert.equal(await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length, n), 1);
    assert.equal(
      await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length,
        'Brouwersstraat · Body Centrum Leuven'),
      0,
    );
  }
  await overhead(front(0, -4.662), 63.184, brouwers.yaw);
});
