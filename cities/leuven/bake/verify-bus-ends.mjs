import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

await streetWalk('bus-ends', async ({ page, arrive, shot, position }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const panel = page.locator('.bus-planner');
  const status = page.locator('.street-head');
  const ready = () => !document.querySelector('.bus-planner').hidden;
  await arrive({ x: 1013, z: -142 }, { x: 1000, z: -130 }, ready, true);
  await page.keyboard.press('h');
  for (const [sign, from, last] of [
    ['Pellenberg Kliniek', 'Kessel-Lo Boven-Lo', 'Pellenberg Lange Lostraat'],
    ['Bierbeek De Borre', 'Haasrode UCLL', 'Haasrode De Wip'],
    ['Wijgmaal Wijveld', 'Wilsele Pleinstraat', 'Wilsele L.Woutersstraat'],
  ]) {
    await page.locator('.explore').click();
    if (!(await panel.evaluate((el) => el.open))) await panel.locator('summary').click();
    const line = panel.getByLabel('Line and direction');
    const end = panel.locator('.bus-end');
    const option = await line.locator('option').filter({ hasText: sign }).textContent();
    await line.selectOption({ label: option.replace(/ +/g, ' ') });
    await panel.getByLabel('Boarding stop').selectOption({ label: from });
    await end.waitFor();
    assert.ok((await end.innerText()).includes(last));
    assert.ok((await end.innerText()).includes(sign));
    await panel.evaluate((p) => p.scrollIntoView({ block: 'center' }));
    await shot('plan-' + sign);
    await panel.getByRole('button', { name: 'Board at this stop' }).click();
    await status.filter({ hasText: from }).waitFor();
    await page.keyboard.press('z');
    await status.filter({ hasText: 'Terminus ' + last }).waitFor();
    await page.waitForFunction(() => window.lb.e.city.pending === 0);
    await shot('end-' + sign);
    const inside = await position();
    await page.keyboard.press('e');
    await status.filter({ hasText: 'Free roam' }).waitFor();
    const out = await position();
    const gap = Math.hypot(inside.x - out.x, inside.z - out.z);
    assert.ok(gap > 1.8 && gap < 10, 'Walk-off distance ' + gap);
    console.log(sign, last, gap);
    await shot('exit-' + sign);
  }
  await page.locator('.explore').click();
  if (!(await panel.evaluate((el) => el.open))) await panel.locator('summary').click();
  await panel.getByLabel('Line and direction').selectOption({ index: 0 });
  assert.ok(await panel.locator('.bus-end').isHidden());
});
