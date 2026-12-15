import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { footway, northReady } from './philipsRoute.mjs';

await streetWalk('philips-walk', async ({ page, arrive, walk, shot }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await arrive(footway[0], footway[1], northReady);
  await page.keyboard.press('h');
  await page.waitForFunction(() => document.querySelector('.street-head strong')?.textContent === 'Tiensesteenweg');
  await shot('start');
  await page.evaluate(() => {
    const label = document.querySelector('.street-head strong');
    window.names = [label.textContent];
    new MutationObserver(() => {
      const name = label.textContent;
      if (name !== window.names.at(-1)) window.names.push(name);
    }).observe(label, { childList: true });
  });
  for (const [i, target] of footway.entries()) {
    if (!i) continue;
    await walk(target);
    if ([7, 20, 37, 48, 57].includes(i)) await shot('walking-' + i);
  }
  await page.waitForTimeout(800);
  await shot('finish');
  const names = await page.evaluate(() => window.names);
  console.log('Street names seen', names);
  assert.deepEqual(names, ['Tiensesteenweg', 'Philipslaan', 'Oudebaan', 'Philipslaan', 'Hoegaardsestraat']);
});
