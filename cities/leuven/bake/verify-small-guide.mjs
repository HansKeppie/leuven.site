import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';

await lightingWalk('Guide controls', async ({ page, arrive, phone, select, shot }) => {
  const square = { x: 95, z: 73 },
    bike = { x: 94, z: 77.5 };
  await page.setViewportSize({ width: 1120, height: 710 });
  await arrive(square, bike);
  await page.keyboard.press('h');
  const dialog = page.locator('.roam-guide');
  const button = (name) => page.getByRole('button', { name, exact: true });
  await button('Explore').click();
  await page.getByRole('searchbox').fill('motorbike centrum');
  await dialog.locator('.places-heading select').selectOption('mark');
  await page.getByRole('searchbox').focus();
  await page.keyboard.press('Enter');
  await page.locator('.roam-marker').filter({ hasText: 'Grote Markt' }).waitFor();
  await shot('marker');
  await phone(square, bike);
  const cdp = await page.context().newCDPSession(page);
  async function tap(target) {
    await target.scrollIntoViewIfNeeded();
    const b = await target.boundingBox();
    assert.ok(
      b &&
        b.x >= 0 &&
        b.x + b.width <= page.viewportSize().width &&
        b.y >= 0 &&
        b.y + b.height <= page.viewportSize().height,
    );
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 }],
    });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  for (const lang of ['en', 'nl']) {
    const nl = lang === 'nl';
    await select('Language / Taal', lang);
    await tap(button(nl ? 'Verken' : 'Explore'));
    const search = page.getByRole('searchbox');
    await search.fill(nl ? 'motorfiets centrum' : 'motorbike centrum');
    for (const [width, height] of [
      [320, 680],
      [360, 740],
      [390, 844],
      [812, 375],
    ]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => document.fonts.ready);
      const issues = await dialog.evaluate((root) => {
        const bounds = root.getBoundingClientRect();
        const results = root.querySelector('.guide-results');
        const bad = [];
        for (const target of root.querySelectorAll(
          '.guide-tabs button,.places-heading select,.roam-places button:not([hidden])',
        )) {
          const box = target.getBoundingClientRect();
          if (box.left < bounds.left || box.right > bounds.right || target.scrollWidth > target.clientWidth + 1)
            bad.push(target.textContent);
        }
        if (results.scrollWidth > results.clientWidth + 1) bad.push('horizontal overflow');
        return bad;
      });
      console.log(lang, width, issues);
      await shot(lang + '-' + width);
      assert.deepEqual(issues, []);
    }
    await page.setViewportSize({ width: 320, height: 680 });
    await tap(button(nl ? 'Plekken' : 'Places'));
    const match = button(nl ? 'Vismarkt · MX-crossmotor' : 'Vismarkt · MX dirt bike');
    await tap(match);
    await button(nl ? 'Rijd op de crossmotor (E)' : 'Ride MX (E)').waitFor();
    await shot(lang + '-pickup');
    await phone(square, bike);
  }
});
