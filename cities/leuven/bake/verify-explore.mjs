import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const [origin = 'http://localhost:8787', output = '/tmp/leuven-explore'] = process.argv.slice(2);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const issues = [];
const button = (p, name) => p.getByRole('button', { name, exact: true });
async function open(touch) {
  const p = await browser.newPage({
    viewport: touch ? { width: 360, height: 780 } : { width: 1400, height: 875 },
    isMobile: touch,
    hasTouch: touch,
  });
  p.setDefaultTimeout(45000);
  p.on('pageerror', (e) => issues.push(e.message));
  p.on('response', (r) => {
    if (r.status() >= 400 && new URL(r.url()).pathname.startsWith('/game/')) issues.push(r.url());
  });
  await p.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', '"medium"');
  });
  await p.goto(origin + '/?roam=464.086,178.637,-2.286', { waitUntil: 'domcontentloaded' });
  await button(p, 'Explore').click();
  await p.locator('.roam-guide[open]').waitFor();
  const size = await p
    .locator('.roam-flights button')
    .first()
    .evaluate(async (el) => {
      const url = getComputedStyle(el, '::before').backgroundImage;
      const image = new Image();
      image.src = url.slice(5, -2);
      await image.decode();
      return [image.naturalWidth, image.naturalHeight];
    });
  assert.deepEqual(size, [1680, 1120]);
  return p;
}
async function shot(p, n) {
  await p.waitForTimeout(300);
  const clipped = await p
    .locator('.roam-guide[open],.guide-results,.guide-search,.guide-tabs,.roam-guide button:visible')
    .evaluateAll((nodes) =>
      nodes
        .filter((n) => {
          if (!n.matches('.roam-flights button')) return n.scrollWidth > n.clientWidth + 1;
          // The photos bleed under the rounded edges. Test the actual label.
          const text = document.createRange();
          text.selectNodeContents(n);
          const box = n.getBoundingClientRect(),
            label = text.getBoundingClientRect();
          return label.left < box.left || label.right > box.right || label.top < box.top || label.bottom > box.bottom;
        })
        .map((n) => n.className + ' ' + n.textContent.slice(0, 32)),
    );
  assert.deepEqual(clipped, []);
  await p.screenshot({ path: join(output, n + '.jpg'), quality: 92 });
}
const find = (p) => p.getByRole('searchbox', { name: 'Search Leuven' });
const matches = (p) =>
  p.locator(
    '.guide-activities > button:visible,.roam-flights button:visible,.roam-places button:visible,.roam-shops button:visible',
  );
try {
  const p = await open(false);
  await shot(p, 'explore');
  await p.keyboard.type('cafe');
  await button(p, 'Sit on the Oude Markt terrace').waitFor();
  await p.keyboard.press('Escape');
  assert.equal(await find(p).inputValue(), '');
  await find(p).fill('VÍSMARKT delivery');
  await button(p, 'Bakery delivery · Vismarkt').waitFor();
  await find(p).fill('SINT-michiel');
  await shot(p, 'two-results');
  assert.equal(await matches(p).count(), 2);
  await button(p, 'Places').click();
  assert.equal(await matches(p).count(), 1);
  await p.getByLabel('How to explore').selectOption('mark');
  const before = await p.evaluate(() => window.lb.U.uTorch.value.toArray().slice(0, 3));
  await find(p).press('Enter');
  await p.locator('.roam-marker').filter({ hasText: 'Sint-Michielskerk' }).waitFor();
  assert.deepEqual(await p.evaluate(() => window.lb.U.uTorch.value.toArray().slice(0, 3)), before);
  await button(p, 'Explore').click();
  await button(p, 'Clear marker · Sint-Michielskerk').click();
  await find(p).fill('BRUSSELSESTRAAT panos');
  await button(p, 'Panos').waitFor();
  assert.equal(await matches(p).count(), 1);
  await find(p).fill('orgel');
  await find(p).press('Enter');
  await button(p, 'Leave organ').waitFor();
  await p.close();
  console.log('Keyboard, accents, category, marker, shop and organ passed');

  const m = await open(true);
  await shot(m, 'mobile');
  const total = await matches(m).count();
  assert.equal(await m.locator('.roam-places button:visible').count(), 27);
  for (const [query, result] of [
    ['orgel', 'Play organ · Sint-Michielskerk'],
    ['Sint Michiel', 'Sint-Michielskerk'],
    ['ZIP-line', 'Zipline'],
    ['fiets', 'Ride a bike here'],
  ]) {
    await find(m).fill(query);
    await button(m, result).waitFor();
    await shot(m, query.replaceAll(' ', '-'));
    await button(m, 'Clear search').tap();
    assert.equal(await matches(m).count(), total);
  }
  await find(m).fill('zzzzzz');
  await m.locator('.guide-empty').waitFor();
  assert.equal(await matches(m).count(), 0);
  await button(m, 'Clear search').tap();
  await button(m, 'Shops').tap();
  assert.equal(await m.locator('.roam-shops button:visible').count(), 7);
  await m.setViewportSize({ width: 320, height: 568 });
  await shot(m, 'shops');
  await button(m, 'Places').tap();
  await shot(m, 'places');
  await m.setViewportSize({ width: 780, height: 360 });
  await button(m, 'All').tap();
  await shot(m, 'landscape');
  await find(m).fill('zipline');
  await button(m, 'Zipline').tap();
  await m
    .locator('.street-head span')
    .filter({ hasText: /zipline/i })
    .waitFor();
  await m.close();
  assert.deepEqual(issues, []);
  console.log('Mobile results, reset, no matches, 27 places, 7 shops and zipline passed');
} finally {
  await browser.close();
}
