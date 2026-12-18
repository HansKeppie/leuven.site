import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';

const yaw = Math.atan2(120.3125, -93);
const at = (u, d) => ({
  x: -1987 + Math.cos(yaw) * u + Math.sin(yaw) * d,
  z: 345.625 - Math.sin(yaw) * u + Math.cos(yaw) * d,
});
const ready = () => window.scene.getObjectByName('K1_Glass')?.visible;
await lightingWalk('Kritieke diensten', async ({ page, arrive, walk, position, select, look, overhead, phone }) => {
  async function visit(point, focus) {
    await arrive(point, focus, ready);
    await select('Street lighting', 'day');
    await select('Weather', 'clear');
    const p = await position();
    assert.ok(Math.hypot(p.x - point.x, p.z - point.z) < 0.2, JSON.stringify(p));
    assert.equal(await page.evaluate(() => window.scene.getObjectByName('Kritieke diensten 1').visible), true);
  }
  await visit(at(-8, 12), at(16, 0));
  await look('corner', at(16, 0), 0.38);
  await select('Weather', 'rain');
  await look('showers', at(16, 0), 0.38);
  await select('Weather', 'clear');
  await walk(at(6, 10));
  await look('bays', at(22, 0), 0.37);
  await select('Street lighting', 'night');
  await look('night', at(22, 0), 0.37);
  await visit(at(62, -35), at(62, -14));
  await look('court', at(62, -14), 0.28);
  await visit(at(-24, -12), at(16, -11));
  await look('approach', at(16, -11), 0.17);
  await visit({ x: -1933.6, z: 323.2 }, at(10, -2));
  await look('ring', at(10, -2), 0.12);
  await visit({ x: -1693.84653, z: 51.69835 }, at(76, -12));
  await look('bus', at(76, -12), 0.03);
  await visit(at(152, 12), at(121, 0));
  await look('north', at(121, 0), 0.25);
  await overhead(at(76, -12), 168, -yaw);
  await phone(at(-8, 12), at(16, 0));
  await page.waitForFunction(ready);
});
