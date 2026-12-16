import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { demoSpel, frontPoint } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(demoSpel, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
const old = ['Sint-Hubertusstraat · Demo-Spel', 'Sint-Hubertusstraat · au flan breton'];
await streetWalk('w251', async ({ page, arrive, walk, look }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Sint-Hubertusstraat · Demo-Spel')
    : () => window.scene?.getObjectByName('DemoSpel_Sign') && window.scene?.getObjectByName('AuFlan_Sign');
  await arrive(front(-8.118, 3.331), front(-1.133, -0.624), ready, small);
  await look('east', front(-1.033, -0.628), 0.163);
  await walk(front(-5.663, 2.271));
  await look('blade', front(-2.772, 0.533), 0.792);
  await walk(front(-3.338, 2.032));
  await look('left', front(-2.175, -0.213), 0.067);
  await walk(front(-1.536, 1.761));
  await look('coffee', front(-0.967, -0.622), -0.093);
  await walk(front(0.527, 1.924));
  await look('boxes', front(0.283, -0.451), -0.187);
  await look('cellar', front(0.034, -0.067), -0.559);
  await walk(front(2.664, 1.951));
  await look('right', front(2.099, -0.127), 0.095);
  await walk(front(5.413, 2.543));
  await look('five', front(5.418, -0.396), 0.184);
  await look('wood', front(0.557, -0.603), 0.267);
  await walk(front(9.905, 2.107));
  await look('seven', front(10.633, -0.269), 0.243);
  await walk(front(14.634, 2.317));
  await look('nine', front(16.746, -0.118), 0.112);
  await walk(front(16.412, 2.087));
  await look('pump', front(18.9, 1.813), 0.076);
  await walk(front(17.611, 3.778));
  await look('bakery', front(26.472, -0.566), 0.152);
  await walk(front(21.782, 3.496));
  await look('shrine', front(18.928, 1.912), 0.117);
  await walk(front(23.195, 1.781));
  await look('eleven', front(21.476, -0.741), 0.063);
  await walk(front(25.085, 1.581));
  await look('bread', front(25.619, -0.778), 0.062);
  await walk(front(26.091, 1.185));
  await walk(front(28.121, 1.177));
  await look('lettering', front(26.751, -0.599), 0.826);
  await look('arch', front(28.356, -1.233), 0.092);
  if (!baseline) {
    await walk(front(28.314, -0.62));
    await look('door', front(28.127, -1.457), -0.105);
    await walk(front(28.121, 1.177));
  }
  await walk(front(29.964, 0.729));
  await look('pier', front(29.224, -0.621), 0.682);
  await walk(front(31.479, -1.731));
  await look('sidearch', front(28.949, -1.777), 0.176);
  await walk(front(31.326, -4.08));
  await look('stained', front(29.134, -3.369), 0.023);
  await walk(front(30.974, -8.134));
  await look('south', front(29.031, -3.128), 0.179);
  await walk(front(34.388, -8.334));
  await walk(front(36.163, -4.917));
  await look('side', front(29.294, -5.313), 0.261);
  await look('dormer', front(29.228, -5.841), 0.841);
  await walk(front(34.394, 0.254));
  await walk(front(32.841, 4.798));
  await look('corner', front(28.026, -1.649), 0.22);
  await walk(front(30.318, 7.706));
  await look('west', front(24.077, -0.479), 0.223);
  await walk(front(24.972, 8.056));
  await look('shop', front(25.416, -0.513), 0.118);
  await look('roof', front(24.66, -1.477), 0.75);
  await walk(front(19.721, 7.643));
  await look('pair', front(18.524, -0.172), 0.239);
  await walk(front(13.779, 7.783));
  await look('middle', front(11.434, -0.176), 0.298);
  await look('apex', front(10.974, -0.429), 0.899);
  await walk(front(6.414, 7.799));
  await look('cafe', front(0.139, -0.434), 0.172);
  await walk(front(0.642, 7.581));
  await look('display', front(0.055, -0.083), 0.161);
  await look('tiles', front(0.191, -0.117), 0.866);
  await walk(front(-5.215, 8.019));
  await look('return', front(2.879, -0.444), 0.221);
  if (!baseline) {
    for (const id of ['DemoSpel_Sign', 'DemoSpel_Doors', 'DemoSpel_Games', 'AuFlan_Sign', 'AuFlan_Doors', 'AuFlan_Pump'])
      assert.equal(await page.evaluate((id) => window.scene.getObjectsByProperty('name', id).length, id), 1);
    for (const id of old) assert.equal(await page.evaluate((id) => window.scene.getObjectsByProperty('name', id).length, id), 0);
  }
});
