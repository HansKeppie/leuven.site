import { streetWalk } from './streetWalk.mjs';
import assert from 'node:assert/strict';

// Check the actual free-roam heading at the neighbourhood bookmarks,
// including the namesake west of town. Use ordinary movement for turns.
await streetWalk('oudebaan-labels', async ({ page, arrive, walk, shot }) => {
  const heading = page.locator('.street-head strong');
  async function check(expected) {
    await page.waitForFunction(
      (name) => document.querySelector('.street-head strong')?.textContent === name,
      expected,
      { timeout: 5000 },
    );
    assert.equal(await heading.textContent(), expected);
    const { x, z } = await page.evaluate(() => window.lb.U.uTorch.value);
    console.log(expected, x.toFixed(2), z.toFixed(2));
  }
  for (const [x, z, name] of [
    [4255.99, 2016.72, 'Oudebaan'],
    [4200.1, 2019.38, 'Oudebaan'],
    [4350, 2006, 'Oudebaan'],
    [4367.68, 1944.04, 'Bierbeekstraat'],
    [4347, 2003, 'Oudebaan'],
    [4325, 2006, 'Oudebaan'],
    [4143.02, 2023.31, 'Oudebaan'],
    [3981.99, 2053.98, 'Oudebaan'],
    [4104.96, 2178.22, 'Vengerstraat'],
    [4319.72, 2349.2, 'Bierbeekstraat'],
    [4086.03, 1928.39, 'Rozenlaan'],
    [4035.9, 1856.6, 'Rozenlaan'],
    [3981.03, 1969.73, 'Rondelaan'],
    [3866.97, 2048, 'Vengerhof'],
    [3874.31, 1971.45, 'Vengerhof'],
    [3913.88, 1975.5, 'Vengerhof'],
    [4295.07, 1898.81, 'Tiensesteenweg'],
    [4437.87, 2055.75, 'Korbeekhof'],
    [-3162, 2238, 'Korbeekhof'],
  ]) {
    await arrive({ x, z }, { x: x + 2, z: z - 16 }, undefined, true);
    await check(name);
    if (name === 'Korbeekhof' || x === 4200.1) {
      await page.keyboard.press('h');
      await shot(x === 4200.1 ? 'oudebaan' : x < 0 ? 'west' : 'east');
    }
  }
  for (const [x, z, through, u, v, side] of [
    [3862.87, 2082.24, 'Oudebaan', 3864.19, 2069.24, 'Vengerhof'],
    [3895.23, 2101.62, 'Oudebaan', 3906, 2107, 'Vengerstraat'],
    [4011.89, 2039.73, 'Oudebaan', 4008.63, 2027.23, 'Rondelaan'],
    [4090.99, 2026.89, 'Oudebaan', 4090.21, 2014, 'Rozenlaan'],
    [4366, 2004.3, 'Bierbeekstraat', 4352, 2005.78, 'Oudebaan'],
    [4382.4, 2180, 'Bierbeekstraat', 4369, 2179.53, 'Vengerstraat'],
    [4511, 2170.7, 'Pastoriestraat', 4504.4, 2158.4, 'Korbeekhof'],
    [-3191.7, 2216.8, 'Toverberg', -3181.11, 2223.9, 'Korbeekhof'],

    [4366.7, 1925.65, 'Tiensesteenweg', 4367.68, 1944.04, 'Bierbeekstraat'],
    [4366.7, 1925.65, 'Tiensesteenweg', 4367.4, 1896, 'Koning Albertlaan'],
    [4386.5, 2212.6, 'Bierbeekstraat', 4402, 2211.4, 'Pastoriestraat'],
    [4004.9, 2149.9, 'Vengerstraat', 4005, 2164, 'Pimberg'],
  ]) {
    await arrive({ x, z }, { x: u, z: v }, undefined, true);
    await check(through);
    await walk({ x: u, z: v });
    await check(side);
    await walk({ x, z });
    await check(through);
  }
});
