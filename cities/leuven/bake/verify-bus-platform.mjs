import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

await streetWalk('bus-platform', async ({ page, arrive, walk, shot, position }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const panel = page.locator('.bus-planner');
  const marker = page.locator('.roam-marker');
  const cancel = page.getByRole('button', { name: 'Cancel walk' });
  for (const [number, direction, door, from] of [
    [4, 'Heverlee Toverberg', { x: 974.96, z: -238.17 }, { x: 982.69, z: -240.29 }],
    [9, 'Leuven Engels Plein', { x: 1018.95, z: -281.78 }, { x: 1016.71, z: -272.03 }],
  ]) {
    const platform = 'Station perron ' + number;
    await arrive(from, door, () => !document.querySelector('.bus-planner').hidden, number === 9);
    await page.keyboard.press('h');
    const start = await position();
    async function plan() {
      await page.locator('.explore').click();
      if (!(await panel.evaluate((el) => el.open))) await panel.locator('summary').click();
      const line = panel.getByLabel('Line and direction');
      const value = await line.locator('option').filter({ hasText: direction }).textContent();
      await line.selectOption({ label: value.trim().replace(/ +/g, ' ') });
      assert.equal(await panel.getByLabel('Boarding stop').inputValue(), platform);
      await panel.getByRole('button', { name: 'Walk to stop' }).click();
      await marker.filter({ hasText: platform }).waitFor();
      await cancel.waitFor();
      const here = await position();
      assert.ok(Math.hypot(here.x - start.x, here.z - start.z) < 0.05);
    }
    await plan();
    await shot('mark-' + number);
    await cancel.click();
    await marker.waitFor({ state: 'hidden' });
    await plan();
    await walk(door);
    await marker.waitFor({ state: 'hidden' });
    assert.ok(await cancel.isHidden());
    await shot('arrive-' + number);
    console.log(platform, 'cancelled, marked again and reached on foot');
  }
});
