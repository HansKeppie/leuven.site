import { lightingWalk } from './lightingWalk.mjs';
import assert from 'node:assert/strict';
import { garages, garageVisit } from '../../../web/src/game/motorcycles.ts';

function observe() {
  const root = document.querySelector('.street-ui');
  const same = {},
    fresh = {},
    gaps = [],
    notices = [];
  const describe = (node) =>
    (node.className || node.tagName) + ' ' + (node.ariaLabel || node.textContent || '').trim().slice(0, 32);
  const observer = new MutationObserver((records) => {
    // Walk backward in case a control has changed twice in the frame.
    const values = new Map();
    for (let i = records.length - 1; i >= 0; i--) {
      const { target, attributeName: key, oldValue, type } = records[i];
      if (type === 'childList') {
        if (target.classList.contains('street-parking')) notices.push(target.textContent);
        continue;
      }
      const flags = values.get(target) ?? {};
      const current = key in flags ? flags[key] : target.getAttribute(key);
      const group = current === oldValue ? same : fresh;
      const name = key + ' ' + describe(target);
      group[name] = (group[name] ?? 0) + 1;
      flags[key] = oldValue;
      values.set(target, flags);
    }
  });
  observer.observe(root, {
    subtree: true,
    attributes: true,
    attributeOldValue: true,
    attributeFilter: ['hidden', 'disabled'],
    childList: true,
  });
  let last = 0,
    id;
  function tick(now) {
    if (last) gaps.push(now - last);
    last = now;
    id = requestAnimationFrame(tick);
  }
  id = requestAnimationFrame(tick);
  window.controls = () => {
    observer.disconnect();
    cancelAnimationFrame(id);
    return { same, fresh, gaps, notices };
  };
}
await lightingWalk('Street control changes', async ({ page, arrive, phone, select, shot }) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  const get = async () =>
    Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
  const button = (name) => page.getByRole('button', { name, exact: true });
  async function trace(mode, key, ms) {
    await page.evaluate(observe);
    const start = await get();
    if (key) await page.keyboard.down(key);
    try {
      await page.waitForTimeout(ms);
    } finally {
      if (key) await page.keyboard.up(key);
    }
    const { same, fresh, gaps, notices } = await page.evaluate(() => window.controls());
    const end = await get();
    const delta = (key) => end[key] - start[key];
    const count = (x) => Object.values(x).reduce((a, b) => a + b, 0);
    const n = gaps.length;
    gaps.sort((a, b) => a - b);
    console.log(
      mode,
      JSON.stringify({
        n,
        writes: count(same) / n,
        changes: count(fresh),
        layout: (1000 * (delta('LayoutDuration') + delta('RecalcStyleDuration'))) / n,
        script: (1000 * delta('ScriptDuration')) / n,
        p95: gaps[Math.floor(n * 0.95)],
        max: gaps.at(-1),
        notices: notices.length,
        first: notices[0],
        last: notices.at(-1),
      }),
    );
    if (process.argv.includes('--detail')) console.log('repeated', JSON.stringify(same));
    assert.ok(n > 12);
    if (!process.argv.includes('--baseline')) assert.ok(count(same) / n < 0.1, JSON.stringify(same));
    if (mode.endsWith('-ride')) {
      assert.ok(notices.length > 1);
      assert.match(notices[0], /^(Gates|Poortjes) 0\/3/);
      assert.match(notices.at(-1), /^(Gates|Poortjes) [1-3]\/3/);
    }
  }
  const i = garages.findIndex((b) => b.square === 'Grote Markt');
  for (const mini of [false, true]) {
    const tag = mini ? 'mini' : 'desktop';
    const load = async (p, q) => {
      if (mini) await phone(p, q);
      else {
        await arrive(p, q);
        await page.keyboard.press('h');
        await select('Street lighting', 'day');
        await select('Weather', 'clear');
      }
    };
    await load({ x: -1972.61316, z: 344.61557 }, { x: -1981.63, z: 340.27 });
    await page.waitForTimeout(1400);
    await trace(tag + '-still', null, 1550);
    await trace(tag + '-turn', 'ArrowRight', 1850);
    await shot(tag + '-turn');
    await load(garageVisit(i), garages[i]);
    if (mini) await select('Language / Taal', 'nl');
    const ride = page
      .locator('.roam-interact button:visible')
      .filter({ hasText: mini ? /motor/i : /Ride motorcycle/ })
      .first();
    await ride.waitFor({ timeout: 7000 });
    await ride.focus();
    await page.waitForTimeout(140);
    assert.ok(await ride.evaluate((el) => document.activeElement === el));
    await page.keyboard.press('Enter');
    const chalk = button(mini ? 'Krijtproef (G)' : 'Chalk run (G)');
    await chalk.waitFor({ timeout: 18000 });
    await chalk.focus();
    await page.waitForTimeout(140);
    assert.ok(await chalk.evaluate((el) => document.activeElement === el));
    await page.keyboard.press('Enter');
    await page
      .getByRole('status')
      .filter({ hasText: mini ? /Poortjes 0\/3/ : /Gates 0\/3/ })
      .first()
      .waitFor({ timeout: 11000 });
    await trace(tag + '-ride', 'w', 2500);
    await shot(tag + '-ride');
  }
});
