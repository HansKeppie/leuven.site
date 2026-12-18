import { abbeyView } from '../../../shared/parkabdij.ts';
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
    localStorage.setItem('leuven.multiplayer', 'off');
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
async function checkDestination(p, touch, name, queries, x, z, yaw) {
  const choose = (label) => (touch ? button(p, label).tap() : button(p, label).click());
  const position = () => p.evaluate(() => window.lb.U.uTorch.value.toArray().slice(0, 3));
  const before = await position();
  for (const query of queries) {
    await find(p).fill(query);
    await button(p, name).waitFor();
    if (query === 'Arenberg') await button(p, 'Arenbergkasteel').waitFor();
  }
  const view = button(p, name).locator('img');
  await view.scrollIntoViewIfNeeded();
  assert.deepEqual(
    await view.evaluate(async (img) => {
      await img.decode();
      return [img.naturalWidth, img.naturalHeight];
    }),
    [384, 216],
  );
  await shot(p, name + (touch ? '-list-touch' : '-list-desktop'));
  await p.getByLabel('How to explore').selectOption('mark');
  await choose(name);
  await p.locator('.roam-marker').filter({ hasText: name }).waitFor();
  assert.deepEqual(await position(), before);
  await choose('Explore');
  await find(p).fill(name);
  // Both sports grounds also name a nearby activity. Enter should
  // still choose the exact destination before that related result.
  const related = { Sportkot: 'MX dirt bike', 'Gaston Roelants': 'Pole vault' }[name];
  assert.deepEqual(
    await matches(p).evaluateAll((buttons) => buttons.map((b) => b.getAttribute('aria-label'))),
    related ? [name, related] : [name],
  );
  if (touch) await choose(name);
  else await find(p).press('Enter');
  await p.locator('.street-head strong').filter({ hasText: name }).waitFor();
  await p.waitForFunction(() => window.lb.e.city.pending === 0);
  assert.equal(await p.locator('.roam-marker').isVisible(), false);
  const start = await position();
  assert.ok(Math.hypot(start[0] - x, start[2] - z) < 1);
  await shot(p, name + (touch ? '-touch' : '-desktop'));
  if (touch) {
    const pad = await p.locator('.street-pad').boundingBox();
    const finger = { x: pad.x + pad.width / 2, y: pad.y + pad.height / 2 };
    const cdp = await p.context().newCDPSession(p);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [finger] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...finger, y: finger.y - 36 }] });
    await p.waitForTimeout(1150);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await cdp.detach();
  } else {
    await p.keyboard.down('w');
    await p.waitForTimeout(1150);
    await p.keyboard.up('w');
  }
  const end = await position();
  assert.ok((start[0] - end[0]) * Math.sin(yaw) + (start[2] - end[2]) * Math.cos(yaw) > 1);
  await choose('Explore');
  assert.ok(await button(p, name).evaluate((b) => b.classList.contains('visited')));
  console.log(name, touch ? 'touch' : 'desktop', 'search, marker, arrival and first steps passed');
}
const abbey = (p, touch) =>
  checkDestination(
    p,
    touch,
    'Abdij van Park',
    ['Park Abbey', 'Parkabdij', 'Norbertijnerweg'],
    abbeyView.x,
    abbeyView.z,
    abbeyView.yaw,
  );
const sportkot = (p, touch) =>
  checkDestination(
    p,
    touch,
    'Sportkot',
    ['Sportkot', 'Arenberg', 'atletiekpiste', 'running track'],
    -702.5,
    1310.2,
    -1.32,
  );
const arena = (p, touch) =>
  checkDestination(
    p,
    touch,
    'Gaston Roelants',
    ['Gaston Roelants', 'DCLA', 'atletiek Kessel-Lo', 'atletiek kessello'],
    2206.6,
    -474.4,
    2.77,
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
  await abbey(p, false);
  await sportkot(p, false);
  await arena(p, false);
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
  await abbey(m, true);
  await sportkot(m, true);
  await arena(m, true);
  const total = await matches(m).count();
  const destinations = await m.locator('.roam-places button:visible').count();
  assert.ok(destinations >= 35);
  for (const [query, result] of [
    ['orgel', 'Play organ · Sint-Michielskerk'],
    ['Sint Michiel', 'Sint-Michielskerk'],
    ['ZIP-line', 'Zipline'],
    ['fiets', 'Ride a bike here'],
    ['speelfontein', 'Herbert Hooverplein'],
    ['hogeschool', 'Hogeschoolplein'],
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
  await find(m).fill('atletiekpiste');
  assert.equal(await matches(m).count(), 2);
  await shot(m, 'both-tracks');
  await button(m, 'Clear search').tap();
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
  console.log('Mobile results, reset, no matches,', destinations, 'places, 7 shops and zipline passed');
} finally {
  await browser.close();
}
